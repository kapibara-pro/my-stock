from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Iterable, Protocol


@dataclass(frozen=True)
class TaskResult:
    name: str
    started_at: float
    finished_at: float
    status: str
    message: str
    records: int = 0


@dataclass(frozen=True)
class TaskContext:
    source: str
    limit: int | None


class Task(Protocol):
    name: str
    interval_seconds: int

    def run(self, context: TaskContext) -> TaskResult:
        ...


def now_ts() -> float:
    return time.time()
