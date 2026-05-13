from __future__ import annotations

from stock_data.tasks.stock_history_daily import StockHistoryDailyTask
from stock_data.tasks.stock_metadata import StockMetadataTask


def get_tasks():
    return [
        StockMetadataTask(),
        StockHistoryDailyTask(),
    ]
