from __future__ import annotations

from typing import Any

import akshare as ak
import requests

from stock_data.data.base import DataSourceUnavailable
from stock_data.data.registry import get_data_source
from stock_data.persistence.stock_metadata_repo import StockMetadataRepository


def list_basic(source: str, limit: int | None = None):
    repo = StockMetadataRepository()
    repo.ensure_schema()
    cached = repo.list_many(source, limit=limit)
    if cached:
        return cached

    data_source = get_data_source(source)
    records = list(data_source.stock_basic(limit=limit))
    if records:
        repo.upsert_many(records)
    return records


def _spot_df_to_dict(df) -> dict[str, Any]:
    """
    `ak.stock_individual_spot_xq` returns a DataFrame with rows like:
    - item/value (or 项目/值)
    Convert it into a plain dict for JSON output.
    """
    if df is None:
        return {}
    try:
        if getattr(df, "empty", False):
            return {}
    except Exception:
        pass

    items: dict[str, Any] = {}
    for _, row in df.iterrows():
        key = row.get("item") if hasattr(row, "get") else None
        if not key:
            key = row.get("项目") if hasattr(row, "get") else None
        if not key:
            try:
                key = row.iloc[0]
            except Exception:
                key = ""
        value = row.get("value") if hasattr(row, "get") else None
        if value is None:
            value = row.get("值") if hasattr(row, "get") else None
        if value is None:
            try:
                value = row.iloc[1]
            except Exception:
                value = None

        k = str(key).strip()
        if not k:
            continue
        items[k] = value
    return items


def _em_fetch_zh_main_indices(timeout_seconds: float = 4.0) -> list[dict[str, Any]]:
    """
    东方财富-行情中心-沪深重要指数（实时）。
    """
    url = "https://33.push2.eastmoney.com/api/qt/clist/get"
    params = {
        "pn": "1",
        "pz": "200",
        "po": "1",
        "np": "1",
        "ut": "bd1d9ddb04089700cf9c27f6f7426281",
        "fltt": "2",
        "invt": "2",
        "dect": "1",
        "wbp2u": "|0|0|0|web",
        "fid": "f3",
        "fs": "b:MK0010",
        "fields": "f2,f3,f4,f12,f14",
    }
    r = requests.get(url, params=params, timeout=timeout_seconds)
    data_json = r.json()
    return list((data_json.get("data") or {}).get("diff") or [])


def _em_fetch_hk_indices(timeout_seconds: float = 4.0) -> list[dict[str, Any]]:
    """
    东方财富-行情中心-港股-指数（实时）。
    """
    url = "https://15.push2.eastmoney.com/api/qt/clist/get"
    params = {
        "pn": "1",
        "pz": "200",
        "po": "1",
        "np": "1",
        "ut": "bd1d9ddb04089700cf9c27f6f7426281",
        "fltt": "2",
        "invt": "2",
        "wbp2u": "|0|0|0|web",
        "fid": "f3",
        "fs": "m:124,m:125,m:305",
        "fields": "f2,f3,f4,f12,f14",
    }
    r = requests.get(url, params=params, timeout=timeout_seconds)
    data_json = r.json()
    return list((data_json.get("data") or {}).get("diff") or [])


def _em_build_quote_maps(timeout_seconds: float = 4.0) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """
    将东财 diff 列表整理成两个 map：
    - by_code: 代码 -> quote
    - by_name: 名称 -> quote
    quote 的 key 使用中文（与前端 extractIndexMetrics 兼容）：最新/涨跌/涨跌幅
    """
    by_code: dict[str, dict[str, Any]] = {}
    by_name: dict[str, dict[str, Any]] = {}

    def upsert(diff_list: list[dict[str, Any]]):
        for d in diff_list:
            code = str(d.get("f12") or "").strip()
            name = str(d.get("f14") or "").strip()
            if not code and not name:
                continue
            quote = {
                "最新": d.get("f2"),
                "涨跌幅": d.get("f3"),
                "涨跌": d.get("f4"),
                "代码": code,
                "名称": name,
            }
            if code:
                by_code[code] = quote
            if name:
                by_name[name] = quote

    try:
        upsert(_em_fetch_zh_main_indices(timeout_seconds=timeout_seconds))
    except Exception:
        pass
    try:
        upsert(_em_fetch_hk_indices(timeout_seconds=timeout_seconds))
    except Exception:
        pass

    return by_code, by_name


def get_indices_realtime_spot_em() -> list[dict[str, Any]]:
    """
    获取实时指数行情（东方财富）。

    返回 list，每个元素包含：
    - name/symbol/used_symbol
    - quote: {"最新","涨跌","涨跌幅",...}
    - status/message: ok/error
    """
    indices: list[dict[str, Any]] = [
        {"name": "上证指数", "symbols": ["SH000001"]},
        {"name": "深圳指数", "symbols": ["SZ399001"]},
        {"name": "创业板指数", "symbols": ["SZ399006"]},
        {"name": "科创50", "symbols": ["SH000688"]},
        {"name": "上证50", "symbols": ["SH000016"]},
        {"name": "沪深300", "symbols": ["SH000300", "SZ399300"]},
        {"name": "中证500", "symbols": ["SH000905", "SZ399905"]},
        {"name": "中证1000", "symbols": ["SH000852"]},
        {"name": "中证2000", "symbols": ["SH932000", "CSI932000", "932000"]},
        {"name": "北证50", "symbols": ["BJ899050"]},
        {"name": "恒生指数", "symbols": ["HSI", "HKHSI"]},
        {"name": "恒生科技指数", "symbols": ["HSTECH", "HKHSTECH"]},
    ]

    by_code, by_name = _em_build_quote_maps(timeout_seconds=4.0)
    results: list[dict[str, Any]] = []

    for item in indices:
        name = str(item["name"])
        symbols = list(item["symbols"])

        used_symbol: str | None = None
        quote: dict[str, Any] = {}

        for sym in symbols:
            sym_u = sym.strip().upper()
            code = sym_u.replace("SH", "").replace("SZ", "").replace("BJ", "")
            if code and code in by_code:
                quote = by_code[code]
                used_symbol = f"{sym_u}#em"
                break
            if sym_u in by_code:
                quote = by_code[sym_u]
                used_symbol = f"{sym_u}#em"
                break

        if not quote and name in by_name:
            quote = by_name[name]
            used_symbol = f"{symbols[0]}#em"

        if quote and used_symbol:
            results.append(
                {
                    "name": name,
                    "symbol": symbols[0],
                    "used_symbol": used_symbol,
                    "status": "ok",
                    "message": "",
                    "quote": quote,
                }
            )
        else:
            results.append(
                {
                    "name": name,
                    "symbol": symbols[0],
                    "used_symbol": None,
                    "status": "error",
                    "message": "eastmoney quote not found",
                    "quote": {},
                }
            )

    return results


def get_indices_realtime_spot_xq() -> list[dict[str, Any]]:
    """
    获取实时指数行情（雪球），统一使用 `akshare.stock_individual_spot_xq`。

    返回 list，每个元素包含：
    - name: 指数名称
    - symbol: 期望的雪球代码（首选）
    - used_symbol: 实际成功请求的代码（可能为兜底候选）
    - quote: 解析后的键值对
    - status/message: ok/error
    """
    # 注意：部分指数在雪球/接口里可能存在多种代码表示，这里做候选兜底。
    indices: list[dict[str, Any]] = [
        {"name": "上证指数", "symbols": ["SH000001"]},
        {"name": "深圳指数", "symbols": ["SZ399001"]},
        {"name": "创业板指数", "symbols": ["SZ399006"]},
        {"name": "科创50", "symbols": ["SH000688"]},
        {"name": "上证50", "symbols": ["SH000016"]},
        {"name": "沪深300", "symbols": ["SH000300", "SZ399300"]},
        {"name": "中证500", "symbols": ["SH000905", "SZ399905"]},
        {"name": "中证1000", "symbols": ["SH000852"]},
        {"name": "中证2000", "symbols": ["SH932000", "CSI932000", "932000"]},
        {"name": "北证50", "symbols": ["BJ899050"]},
        {"name": "恒生指数", "symbols": ["HSI", "HKHSI"]},
        {"name": "恒生科技指数", "symbols": ["HSTECH", "HKHSTECH"]},
    ]

    results: list[dict[str, Any]] = []
    for item in indices:
        name = str(item["name"])
        symbols = list(item["symbols"])

        last_error: str | None = None
        used_symbol: str | None = None
        quote: dict[str, Any] = {}

        for sym in symbols:
            try:
                df = ak.stock_individual_spot_xq(symbol=sym)
                quote = _spot_df_to_dict(df)
                if quote:
                    used_symbol = sym
                    break
                last_error = "empty response"
            except Exception as exc:  # pragma: no cover - external dependency
                last_error = str(exc) or "request failed"

        if used_symbol:
            results.append(
                {
                    "name": name,
                    "symbol": symbols[0],
                    "used_symbol": used_symbol,
                    "status": "ok",
                    "message": "",
                    "quote": quote,
                }
            )
        else:
            # 统一抛成 DataSourceUnavailable 也可以，但这里直接返回 per-index 错误更友好
            results.append(
                {
                    "name": name,
                    "symbol": symbols[0],
                    "used_symbol": None,
                    "status": "error",
                    "message": last_error or "request failed",
                    "quote": {},
                }
            )

    # 如果全部失败，认为数据源不可用（给上层一个明确的错误）
    if results and all(r["status"] != "ok" for r in results):
        raise DataSourceUnavailable("akshare xq spot unavailable")

    return results
