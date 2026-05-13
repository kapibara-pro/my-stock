from __future__ import annotations

import os
from typing import Iterable

import tushare as ts

from stock_data.data.base import DataSource, DataSourceAuthError, DataSourceUnavailable
from stock_data.models.price import StockDailyBar
from stock_data.models.stock import StockBasic


class TushareDataSource(DataSource):
    name = "tushare"

    def __init__(self) -> None:
        token = os.getenv("TUSHARE_TOKEN", "").strip()
        if not token:
            raise DataSourceAuthError("TUSHARE_TOKEN not set")
        ts.set_token(token)
        self._pro = ts.pro_api()

    def stock_basic(self, limit: int | None = None) -> Iterable[StockBasic]:
        try:
            dataframe = self._pro.stock_basic(
                exchange="",
                list_status="L",
                fields="ts_code,symbol,name,exchange,market",
            )
        except Exception as exc:  # pragma: no cover - external dependency
            raise DataSourceUnavailable("tushare request failed") from exc

        records = []
        for _, row in dataframe.iterrows():
            symbol = str(row.get("ts_code") or row.get("symbol") or "").strip()
            name = str(row.get("name", "")).strip()
            if not symbol or not name:
                continue
            records.append(
                StockBasic(
                    symbol=symbol,
                    name=name,
                    exchange=str(row.get("exchange", "")).strip(),
                    market=str(row.get("market", "")).strip(),
                    source=self.name,
                )
            )
            if limit and len(records) >= limit:
                break
        return records

    def stock_daily(
        self, symbol: str, start_date: str, end_date: str
    ) -> Iterable[StockDailyBar]:
        try:
            dataframe = self._pro.daily(
                ts_code=symbol,
                start_date=start_date,
                end_date=end_date,
                fields="ts_code,trade_date,open,high,low,close,vol,amount",
            )
        except Exception as exc:  # pragma: no cover - external dependency
            raise DataSourceUnavailable("tushare request failed") from exc

        records: list[StockDailyBar] = []
        for _, row in dataframe.iterrows():
            trade_date_raw = str(row.get("trade_date", "")).strip()
            if not trade_date_raw:
                continue
            # TuShare daily returns YYYYMMDD.
            if len(trade_date_raw) == 8:
                trade_date = (
                    trade_date_raw[0:4]
                    + "-"
                    + trade_date_raw[4:6]
                    + "-"
                    + trade_date_raw[6:8]
                )
            else:
                trade_date = trade_date_raw

            def f(key: str) -> float:
                v = row.get(key)
                try:
                    return float(v) if v is not None and v != "" else 0.0
                except Exception:
                    return 0.0

            records.append(
                StockDailyBar(
                    source=self.name,
                    symbol=symbol,
                    trade_date=trade_date,
                    open=f("open"),
                    high=f("high"),
                    low=f("low"),
                    close=f("close"),
                    volume=f("vol"),
                    amount=f("amount"),
                )
            )

        records.sort(key=lambda r: r.trade_date)
        return records
