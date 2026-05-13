from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from typing import Iterable

from stock_data.models.price import StockDailyBar
from stock_data.persistence.db import get_db_path


class StockDailyPriceRepository:
    def __init__(self, db_path: str | None = None) -> None:
        self._db_path = db_path or get_db_path()

    def ensure_schema(self) -> None:
        with sqlite3.connect(self._db_path) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS stock_daily_price (
                    source TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    trade_date TEXT NOT NULL, -- YYYY-MM-DD
                    open REAL NOT NULL,
                    high REAL NOT NULL,
                    low REAL NOT NULL,
                    close REAL NOT NULL,
                    volume REAL NOT NULL,
                    amount REAL NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (source, symbol, trade_date)
                )
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_stock_daily_price_source_symbol
                ON stock_daily_price (source, symbol)
                """
            )

    def max_trade_date(self, source: str, symbol: str) -> str | None:
        with sqlite3.connect(self._db_path) as conn:
            row = conn.execute(
                """
                SELECT MAX(trade_date)
                FROM stock_daily_price
                WHERE source = ? AND symbol = ?
                """,
                (source, symbol),
            ).fetchone()
        if not row:
            return None
        value = row[0]
        return str(value) if value else None

    def max_updated_at(self, source: str, symbol: str) -> str | None:
        with sqlite3.connect(self._db_path) as conn:
            row = conn.execute(
                """
                SELECT MAX(updated_at)
                FROM stock_daily_price
                WHERE source = ? AND symbol = ?
                """,
                (source, symbol),
            ).fetchone()
        if not row:
            return None
        value = row[0]
        return str(value) if value else None

    def upsert_many(self, records: Iterable[StockDailyBar]) -> int:
        values = list(records)
        if not values:
            return 0

        now_iso = datetime.now(timezone.utc).isoformat()
        payload = [
            (
                r.source,
                r.symbol,
                r.trade_date,
                float(r.open),
                float(r.high),
                float(r.low),
                float(r.close),
                float(r.volume),
                float(r.amount),
                now_iso,
            )
            for r in values
        ]

        with sqlite3.connect(self._db_path) as conn:
            conn.executemany(
                """
                INSERT INTO stock_daily_price
                    (source, symbol, trade_date, open, high, low, close, volume, amount, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(source, symbol, trade_date) DO UPDATE SET
                    open = excluded.open,
                    high = excluded.high,
                    low = excluded.low,
                    close = excluded.close,
                    volume = excluded.volume,
                    amount = excluded.amount,
                    updated_at = excluded.updated_at
                """,
                payload,
            )
        return len(payload)

