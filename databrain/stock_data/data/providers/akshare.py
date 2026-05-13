from __future__ import annotations

from datetime import date, datetime
from typing import Iterable

import akshare as ak

from stock_data.data.base import DataSource, DataSourceUnavailable
from stock_data.models.price import StockDailyBar
from stock_data.models.stock import StockBasic


class AkshareDataSource(DataSource):
    name = "akshare"

    def stock_basic(self, limit: int | None = None) -> Iterable[StockBasic]:
        try:
            dataframe = ak.stock_info_a_code_name()
        except Exception as exc:  # pragma: no cover - external dependency
            raise DataSourceUnavailable("akshare request failed") from exc

        records = []
        for _, row in dataframe.iterrows():
            symbol = str(row.get("code", "")).strip()
            name = str(row.get("name", "")).strip()
            if not symbol or not name:
                continue
            records.append(
                StockBasic(
                    symbol=symbol,
                    name=name,
                    exchange="",
                    market="A",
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
            dataframe = ak.stock_zh_a_hist(
                symbol=symbol,
                period="daily",
                start_date=start_date,
                end_date=end_date,
                adjust="",
            )
        except Exception as exc:  # pragma: no cover - external dependency
            raise DataSourceUnavailable("akshare request failed") from exc

        records: list[StockDailyBar] = []
        for _, row in dataframe.iterrows():
            d = str(row.get("日期", "")).strip()
            if not d:
                continue

            # AkShare usually returns YYYY-MM-DD; normalize defensively.
            trade_date: str
            try:
                if "-" in d:
                    trade_date = datetime.strptime(d, "%Y-%m-%d").date().isoformat()
                else:
                    trade_date = datetime.strptime(d, "%Y%m%d").date().isoformat()
            except Exception:
                continue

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
                    open=f("开盘"),
                    high=f("最高"),
                    low=f("最低"),
                    close=f("收盘"),
                    volume=f("成交量"),
                    amount=f("成交额"),
                )
            )

        # Ensure ascending dates for downstream logic.
        records.sort(key=lambda r: r.trade_date)
        return records
