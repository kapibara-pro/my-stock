from __future__ import annotations

import os
import time
from dataclasses import dataclass
from typing import Iterable

from stock_data.tasks.base import Task, TaskContext, TaskResult


@dataclass
class ScheduledTask:
    task: Task
    next_run_at: float


class TaskRunner:
    def __init__(self, tasks: Iterable[Task], context: TaskContext):
        self._context = context
        self._scheduled = [
            ScheduledTask(task=task, next_run_at=time.time()) for task in tasks
        ]

    def run_once(self) -> list[TaskResult]:
        results: list[TaskResult] = []
        for scheduled in self._scheduled:
            results.append(scheduled.task.run(self._context))
        return results

    def run_forever(self) -> None:
        poll_interval = float(os.getenv("TASK_POLL_INTERVAL_SECONDS", "1"))
        while True:
            now = time.time()
            for scheduled in self._scheduled:
                if now < scheduled.next_run_at:
                    continue
                _ = scheduled.task.run(self._context)
                scheduled.next_run_at = now + scheduled.task.interval_seconds
            time.sleep(poll_interval)
