from __future__ import annotations

import os

from stock_data.data.base import DataSourceAuthError, DataSourceError
from stock_data.persistence.stock_metadata_repo import StockMetadataRepository
from stock_data.services.stock_service import list_basic
from stock_data.tasks.base import Task, TaskContext, TaskResult, now_ts


class StockMetadataTask(Task):
    name = "stock_metadata"
    interval_seconds = int(os.getenv("STOCK_METADATA_INTERVAL_SECONDS", "3600"))

    def run(self, context: TaskContext) -> TaskResult:
        started_at = now_ts()
        try:
            records = list_basic(context.source, limit=context.limit)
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

        repo = StockMetadataRepository()
        repo.ensure_schema()
        upserted = repo.upsert_many(records)

        return TaskResult(
            name=self.name,
            started_at=started_at,
            finished_at=now_ts(),
            status="ok",
            message=f"upserted {upserted} metadata rows",
            records=upserted,
        )
