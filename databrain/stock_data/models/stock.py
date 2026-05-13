from dataclasses import dataclass


@dataclass(frozen=True)
class StockBasic:
    symbol: str
    name: str
    exchange: str
    market: str
    source: str
