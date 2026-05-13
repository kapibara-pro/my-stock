from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class StockDailyBar:
    source: str
    symbol: str
    trade_date: str  # ISO date: YYYY-MM-DD
    open: float
    high: float
    low: float
    close: float
    volume: float
    amount: float

