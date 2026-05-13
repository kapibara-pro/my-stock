from __future__ import annotations

import os
import time
from datetime import date, datetime, timedelta

from stock_data.data.base import DataSourceAuthError, DataSourceError
from stock_data.data.registry import get_data_source
from stock_data.persistence.stock_daily_price_repo import StockDailyPriceRepository
from stock_data.services.stock_service import list_basic
from stock_data.tasks.base import Task, TaskContext, TaskResult, now_ts


def _today_yyyymmdd() -> str:
    return date.today().strftime("%Y%m%d")


def _iso_to_yyyymmdd(value: str) -> str:
    # YYYY-MM-DD -> YYYYMMDD (fallback: return original)
    return value.replace("-", "")


def _next_day_yyyymmdd(iso_date: str) -> str:
    d = datetime.strptime(iso_date, "%Y-%m-%d").date()
    return (d + timedelta(days=1)).strftime("%Y%m%d")


class StockHistoryDailyTask(Task):
    """
    增强版：全量/增量更新所有股票的日线行情，并保存到 sqlite。

    主要逻辑：
    1) 首选查询 stock_daily_price 表获取该股票最近一次更新时间（MAX(updated_at)）
    2) 如果没有则全量更新；否则增量更新缺失数据（从 MAX(trade_date)+1 到 end_date）
    3) 设置 STOCK_HISTORY_FULL_REFRESH=1 可强制从 STOCK_HISTORY_START_DATE 开始拉取
    """

    name = "stock_history_daily"
    interval_seconds = int(os.getenv("STOCK_HISTORY_INTERVAL_SECONDS", "86400"))

    def run(self, context: TaskContext) -> TaskResult:
        started_at = now_ts()

        start_date = os.getenv("STOCK_HISTORY_START_DATE", "19900101").strip() or "19900101"
        end_date = os.getenv("STOCK_HISTORY_END_DATE", _today_yyyymmdd()).strip() or _today_yyyymmdd()
        full_refresh = os.getenv("STOCK_HISTORY_FULL_REFRESH", "0").strip() == "1"
        sleep_seconds = float(os.getenv("STOCK_HISTORY_SLEEP_SECONDS", "0").strip() or "0")

        try:
            stocks = list_basic(context.source, limit=context.limit)
            data_source = get_data_source(context.source)
        except DataSourceAuthError as exc:
            return TaskResult(
                name=self.name,
                started_at=started_at,
                finished_at=now_ts(),
                status="error",
                message=str(exc),
                records=0,
            )
        except DataSourceError as exc:
            return TaskResult(
                name=self.name,
                started_at=started_at,
                finished_at=now_ts(),
                status="error",
                message=str(exc),
                records=0,
            )

        repo = StockDailyPriceRepository()
        repo.ensure_schema()

        total_upserted = 0
        errors: list[str] = []

        for stock in stocks:
            symbol = stock.symbol

            fetch_start = start_date
            if not full_refresh:
                last_updated_at = repo.max_updated_at(context.source, symbol)
                if last_updated_at:
                    # 有过更新记录 -> 增量补齐（按交易日）
                    max_trade_date_iso = repo.max_trade_date(context.source, symbol)
                    if max_trade_date_iso:
                        try:
                            fetch_start = _next_day_yyyymmdd(max_trade_date_iso)
                        except Exception:
                            fetch_start = start_date

            # Nothing to do if start > end.
            if fetch_start > end_date:
                continue

            try:
                bars = list(data_source.stock_daily(symbol, fetch_start, end_date))
            except DataSourceError as exc:
                if len(errors) < 5:
                    errors.append(f"{symbol}: {exc}")
                continue

            total_upserted += repo.upsert_many(bars)

            if sleep_seconds > 0:
                time.sleep(sleep_seconds)

        status = "ok" if not errors else "partial"
        message = f"upserted {total_upserted} daily rows into stock_daily_price"
        if errors:
            message += f"; errors({len(errors)}): " + "; ".join(errors)

        return TaskResult(
            name=self.name,
            started_at=started_at,
            finished_at=now_ts(),
            status=status,
            message=message,
            records=total_upserted,
        )

