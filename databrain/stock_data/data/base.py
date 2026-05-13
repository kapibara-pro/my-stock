from __future__ import annotations

from typing import Iterable, Protocol

from stock_data.models.stock import StockBasic
from stock_data.models.price import StockDailyBar


class DataSourceError(Exception):
    pass


class DataSourceAuthError(DataSourceError):
    pass


class DataSourceUnavailable(DataSourceError):
    pass


class DataSource(Protocol):
    name: str

    def stock_basic(self, limit: int | None = None) -> Iterable[StockBasic]:
        ...

    def stock_daily(
        self, symbol: str, start_date: str, end_date: str
    ) -> Iterable[StockDailyBar]:
        """Fetch daily bars for [start_date, end_date].

        Dates are in YYYYMMDD (provider-friendly) format.
        """
        ...
