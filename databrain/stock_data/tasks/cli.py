from __future__ import annotations

import argparse
import os

from stock_data.tasks.base import TaskContext
from stock_data.tasks.registry import get_tasks


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run stock_data scheduled tasks.")
    parser.add_argument(
        "--source",
        default=os.getenv("STOCK_DATA_PROVIDER", "akshare"),
        help="data source: akshare|tushare (default: env STOCK_DATA_PROVIDER or akshare)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="limit number of symbols to process",
    )
    parser.add_argument(
        "--task",
        default="all",
        help="task name to run (default: all). e.g. stock_metadata, stock_history_daily",
    )
    args = parser.parse_args(argv)

    context = TaskContext(source=args.source, limit=args.limit)
    tasks = get_tasks()
    if args.task != "all":
        tasks = [t for t in tasks if t.name == args.task]
        if not tasks:
            raise SystemExit(f"unknown task: {args.task}")

    results = [t.run(context) for t in tasks]
    for r in results:
        print(f"[{r.status}] {r.name}: {r.message} ({r.records} records)")
    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())

