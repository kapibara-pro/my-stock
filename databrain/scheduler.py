from __future__ import annotations

import os
import threading
import time
from datetime import datetime, timedelta

from stock_data.tasks.base import TaskContext
from stock_data.tasks.stock_history_daily import StockHistoryDailyTask
from stock_data.tasks.stock_metadata import StockMetadataTask


def _should_start_scheduler() -> bool:
    if os.getenv("ENABLE_SCHEDULED_TASKS", "1") != "1":
        return False
    if os.getenv("FLASK_DEBUG", "0") == "1":
        return os.getenv("WERKZEUG_RUN_MAIN") == "true"
    return True


def _sleep_until(hour: int, minute: int) -> None:
    now = datetime.now()
    run_at = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if run_at <= now:
        run_at += timedelta(days=1)
    time.sleep((run_at - now).total_seconds())


def _run_daily_stock_metadata() -> None:
    task = StockMetadataTask()
    source = os.getenv("STOCK_DATA_PROVIDER", "akshare")
    limit_raw = os.getenv("STOCK_METADATA_LIMIT", "").strip()
    limit = int(limit_raw) if limit_raw.isdigit() else None
    context = TaskContext(source=source, limit=limit)

    while True:
        _sleep_until(hour=9, minute=0)
        _ = task.run(context)


def _run_daily_stock_history_daily() -> None:
    task = StockHistoryDailyTask()
    source = os.getenv("STOCK_DATA_PROVIDER", "akshare")
    limit_raw = os.getenv("STOCK_HISTORY_LIMIT", "").strip()
    limit = int(limit_raw) if limit_raw.isdigit() else None
    context = TaskContext(source=source, limit=limit)

    while True:
        _sleep_until(hour=16, minute=0)
        _ = task.run(context)


def start_scheduler() -> None:
    if not _should_start_scheduler():
        return

    t1 = threading.Thread(target=_run_daily_stock_metadata, daemon=True)
    t1.start()
    t2 = threading.Thread(target=_run_daily_stock_history_daily, daemon=True)
    t2.start()

