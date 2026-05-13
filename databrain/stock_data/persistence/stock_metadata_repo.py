from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from typing import Iterable

from stock_data.models.stock import StockBasic
from stock_data.persistence.base import Repository
from stock_data.persistence.db import get_db_path


class StockMetadataRepository(Repository[StockBasic]):
    def __init__(self, db_path: str | None = None) -> None:
        self._db_path = db_path or get_db_path()

    def ensure_schema(self) -> None:
        with sqlite3.connect(self._db_path) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS stock_metadata (
                    source TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    name TEXT NOT NULL,
                    exchange TEXT NOT NULL,
                    market TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (source, symbol)
                )
                """
            )

    def upsert_many(self, records: Iterable[StockBasic]) -> int:
        values = list(records)
        if not values:
            return 0

        now_iso = datetime.now(timezone.utc).isoformat()
        payload = [
            (
                record.source,
                record.symbol,
                record.name,
                record.exchange,
                record.market,
                now_iso,
            )
            for record in values
        ]

        with sqlite3.connect(self._db_path) as conn:
            conn.executemany(
                """
                INSERT INTO stock_metadata (source, symbol, name, exchange, market, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(source, symbol) DO UPDATE SET
                    name = excluded.name,
                    exchange = excluded.exchange,
                    market = excluded.market,
                    updated_at = excluded.updated_at
                """,
                payload,
            )
        return len(payload)

    def list_many(self, source: str, limit: int | None = None) -> list[StockBasic]:
        query = """
            SELECT source, symbol, name, exchange, market
            FROM stock_metadata
            WHERE source = ?
            ORDER BY symbol
        """
        params: list[object] = [source]
        if limit:
            query += " LIMIT ?"
            params.append(limit)

        with sqlite3.connect(self._db_path) as conn:
            rows = conn.execute(query, params).fetchall()

        return [
            StockBasic(
                source=row[0],
                symbol=row[1],
                name=row[2],
                exchange=row[3],
                market=row[4],
            )
            for row in rows
        ]
