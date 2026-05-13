"""SQLite persistence for analysis logs."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any

from stock_data.persistence.db import get_db_path


def _conn(db_path: str | None = None):
    return sqlite3.connect(db_path or get_db_path())


def ensure_schema(db_path: str | None = None) -> None:
    with _conn(db_path) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS ai_analysis_log (
                id TEXT PRIMARY KEY,
                symbol TEXT NOT NULL,
                name TEXT NOT NULL DEFAULT '',
                strategy_code TEXT NOT NULL,
                params_snapshot TEXT NOT NULL DEFAULT '{}',
                output_content TEXT NOT NULL DEFAULT '',
                signal_label TEXT NOT NULL DEFAULT '',
                is_applied INTEGER NOT NULL DEFAULT 0,
                is_pinned INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_analysis_log_symbol
            ON ai_analysis_log (symbol)
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_analysis_log_created
            ON ai_analysis_log (created_at DESC)
        """)


def insert_log(
    symbol: str,
    name: str,
    strategy_code: str,
    params_snapshot: str,
    output_content: str,
    signal_label: str,
    db_path: str | None = None,
) -> str:
    log_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with _conn(db_path) as conn:
        conn.execute(
            """
            INSERT INTO ai_analysis_log
                (id, symbol, name, strategy_code, params_snapshot,
                 output_content, signal_label, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (log_id, symbol, name, strategy_code, params_snapshot,
             output_content, signal_label, now),
        )
    return log_id


def list_logs(
    symbol: str | None = None,
    strategy_code: str | None = None,
    limit: int = 50,
    db_path: str | None = None,
) -> list[dict[str, Any]]:
    where_clauses = []
    params: list[Any] = []
    if symbol:
        where_clauses.append("symbol = ?")
        params.append(symbol)
    if strategy_code:
        where_clauses.append("strategy_code = ?")
        params.append(strategy_code)
    where = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    params.append(limit)
    with _conn(db_path) as conn:
        rows = conn.execute(
            f"""
            SELECT id, symbol, name, strategy_code, signal_label, is_pinned, created_at
            FROM ai_analysis_log
            {where}
            ORDER BY is_pinned DESC, created_at DESC
            LIMIT ?
            """,
            params,
        ).fetchall()
    return [
        {
            "id": r[0], "symbol": r[1], "name": r[2],
            "strategy_code": r[3], "signal_label": r[4],
            "is_pinned": bool(r[5]), "created_at": r[6],
        }
        for r in rows
    ]


def get_log(log_id: str, db_path: str | None = None) -> dict[str, Any] | None:
    with _conn(db_path) as conn:
        row = conn.execute(
            """
            SELECT id, symbol, name, strategy_code, params_snapshot,
                   output_content, signal_label, is_applied, is_pinned, created_at
            FROM ai_analysis_log WHERE id = ?
            """,
            (log_id,),
        ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "symbol": row[1], "name": row[2],
        "strategy_code": row[3], "params_snapshot": row[4],
        "output_content": row[5], "signal_label": row[6],
        "is_applied": bool(row[7]), "is_pinned": bool(row[8]),
        "created_at": row[9],
    }


def delete_log(log_id: str, db_path: str | None = None) -> bool:
    with _conn(db_path) as conn:
        cur = conn.execute("DELETE FROM ai_analysis_log WHERE id = ?", (log_id,))
    return cur.rowcount > 0
