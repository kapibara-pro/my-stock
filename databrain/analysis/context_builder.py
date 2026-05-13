"""Build the context string that gets injected into each strategy prompt."""
from __future__ import annotations

import json
import sqlite3

from stock_data.persistence.db import get_db_path


def _fetch_ohlcv(symbol: str, period_days: int, db_path: str) -> list[dict]:
    with sqlite3.connect(db_path) as conn:
        rows = conn.execute(
            """
            SELECT trade_date, open, high, low, close, volume, amount
            FROM stock_daily_price
            WHERE symbol = ?
            ORDER BY trade_date DESC
            LIMIT ?
            """,
            (symbol, period_days),
        ).fetchall()
    # Return chronological order
    return [
        {
            "date": r[0], "open": r[1], "high": r[2],
            "low": r[3], "close": r[4],
            "volume": r[5], "amount": r[6],
        }
        for r in reversed(rows)
    ]


def _fetch_metadata(symbol: str, db_path: str) -> dict | None:
    with sqlite3.connect(db_path) as conn:
        row = conn.execute(
            "SELECT symbol, name, exchange, market FROM stock_metadata WHERE symbol = ? LIMIT 1",
            (symbol,),
        ).fetchone()
    if not row:
        return None
    return {"symbol": row[0], "name": row[1], "exchange": row[2], "market": row[3]}


def _fetch_position(symbol: str, db_path: str) -> dict | None:
    """Return position info if the positions table exists and has a record."""
    try:
        with sqlite3.connect(db_path) as conn:
            row = conn.execute(
                """
                SELECT avg_cost, quantity, open_date, note
                FROM position
                WHERE symbol = ? AND status = 'holding'
                LIMIT 1
                """,
                (symbol,),
            ).fetchone()
        if not row:
            return None
        return {
            "avg_cost": row[0], "quantity": row[1],
            "open_date": row[2], "note": row[3],
        }
    except Exception:
        return None


def build_context(
    symbol: str,
    strategy_code: str,
    period_days: int,
    include_position: bool = True,
    extra_context: str = "",
    db_path: str | None = None,
) -> str:
    """Assemble the user-facing context block to append after the system prompt."""
    db = db_path or get_db_path()

    meta = _fetch_metadata(symbol, db)
    name = meta["name"] if meta else symbol
    exchange = meta["exchange"] if meta else ""

    ohlcv = _fetch_ohlcv(symbol, period_days, db)

    lines: list[str] = [
        f"# 分析目标",
        f"- 股票代码：{symbol}",
        f"- 股票名称：{name}",
        f"- 交易所：{exchange}",
        f"- 策略：{strategy_code}",
        "",
        f"# 日线行情数据（最近 {len(ohlcv)} 个交易日，格式：日期/开/高/低/收/量/额）",
    ]

    if ohlcv:
        header = "日期         开盘     最高     最低     收盘     成交量       成交额"
        lines.append(header)
        for r in ohlcv:
            lines.append(
                f"{r['date']}  {r['open']:7.2f}  {r['high']:7.2f}  "
                f"{r['low']:7.2f}  {r['close']:7.2f}  "
                f"{r['volume']:10.0f}  {r['amount']:14.0f}"
            )
    else:
        lines.append("（暂无本地行情数据，请先执行数据采集任务）")

    if include_position and strategy_code in ("S2", "S5"):
        pos = _fetch_position(symbol, db)
        lines.append("")
        lines.append("# 持仓信息")
        if pos:
            current_close = ohlcv[-1]["close"] if ohlcv else 0
            pnl_pct = (
                (current_close - pos["avg_cost"]) / pos["avg_cost"] * 100
                if pos["avg_cost"] else 0
            )
            lines.append(f"- 持仓成本价：{pos['avg_cost']:.2f}")
            lines.append(f"- 持仓数量：{pos['quantity']}")
            lines.append(f"- 开仓日期：{pos['open_date']}")
            lines.append(f"- 当前收盘价：{current_close:.2f}")
            lines.append(f"- 浮动盈亏：{pnl_pct:+.2f}%")
            if pos["note"]:
                lines.append(f"- 持仓备注：{pos['note']}")
        else:
            lines.append("（该标的当前无持仓记录）")

    if extra_context and extra_context.strip():
        lines.append("")
        lines.append("# 用户补充信息")
        lines.append(extra_context.strip())

    return "\n".join(lines)
