from __future__ import annotations

from stock_data.data.base import DataSource, DataSourceError
from stock_data.data.providers.akshare import AkshareDataSource
from stock_data.data.providers.tushare import TushareDataSource


def get_data_source(source: str) -> DataSource:
    name = source.strip().lower()
    if name == "akshare":
        return AkshareDataSource()
    if name == "tushare":
        return TushareDataSource()
    raise DataSourceError(f"unsupported data source: {source}")
