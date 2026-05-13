from __future__ import annotations

from typing import Iterable, Protocol, TypeVar

T = TypeVar("T")


class Repository(Protocol[T]):
    def ensure_schema(self) -> None:
        ...

    def upsert_many(self, records: Iterable[T]) -> int:
        ...

    def list_many(self, source: str, limit: int | None = None) -> list[T]:
        ...
