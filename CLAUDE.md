# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**my-stock** is a personal Chinese A-share stock trading journal and market dashboard. It is a three-service monorepo without shared orchestration.

| Service | Language/Framework | Port | Role |
|---|---|---|---|
| `frontend` | React 18 + Vite | 5173 | SPA dashboard UI |
| `databrain` | Python + Flask 3 | 5000 | Data ingestion, APIs, scheduled tasks |
| `backend` | Go 1.23 + Gin | 8080 | Stub only (GET /health exists, nothing else) |

## Commands

### Frontend
```bash
cd frontend
npm run dev       # start dev server
npm run build     # production build
npm run lint      # eslint (max-warnings 0)
npm run preview   # preview production build
```

### Databrain (Python/Flask)
```bash
cd databrain
cp env.example .env   # first time setup; add TUSHARE_TOKEN if needed
python app.py         # start Flask server

# Run data ingestion tasks manually:
python -m stock_data.tasks --task stock_metadata --source akshare
python -m stock_data.tasks --task stock_history_daily --source akshare
```

Key env vars: `PORT`, `FLASK_DEBUG`, `TUSHARE_TOKEN`, `STOCK_DATA_PROVIDER` (default: `akshare`), `ENABLE_SCHEDULED_TASKS`, `STOCK_HISTORY_FULL_REFRESH`.

### Backend (Go)
```bash
cd backend
go run ./cmd/server
go build ./...
```

No test suite exists in any service.

## Architecture

### Data Flow

```
[Browser]
  ├── JSONP → Eastmoney push2.eastmoney.com (real-time quotes, direct)
  └── REST  → databrain Flask :5000
                ├── Cache-first: checks SQLite → falls back to AkShare/TuShare
                └── SQLite: stock_metadata.sqlite3 (~2.7 GB)
                      ├── stock_metadata table
                      └── stock_daily_price table

[backend Go :8080]  ← stub only, not wired to frontend
```

The Vite dev proxy forwards `/indices/*`, `/stocks/*`, `/health` to Flask. Everything else hitting Eastmoney uses a custom JSONP wrapper (`src/api/jsonp.js`) because Eastmoney doesn't support CORS.

### Frontend (`src/`)

- **No router library.** Navigation is a `useState` in `App.jsx` switching between `dashboard`, `review`, and `portfolio` page components.
- **All data fetching** lives in `src/hooks/useMarketData.js` using React Query v5. Page components (e.g. `Dashboard.jsx`) are pure layout/rendering.
- **Zustand** is declared as a dependency but not yet wired up.
- Polling intervals: 15s for indices, 30–60s for other data.

### Databrain (`stock_data/`)

```
stock_data/
  data/
    base.py          # DataSource Protocol + error types
    registry.py      # factory: "akshare" | "tushare" → DataSource
    providers/       # AkshareDataSource, TushareDataSource
  models/            # StockBasic, StockDailyBar dataclasses
  services/
    stock_service.py # cache-first facade
  persistence/
    db.py                      # SQLite path resolution
    stock_metadata_repo.py     # CRUD for stock_metadata
    stock_daily_price_repo.py  # CRUD for stock_daily_price (upsert with ON CONFLICT)
  tasks/
    stock_metadata.py          # StockMetadataTask (scheduled 09:00)
    stock_history_daily.py     # StockHistoryDailyTask (scheduled 16:00, supports incremental)
```

The scheduler runs as **two daemon threads** started at Flask startup—no Celery or external queue. `StockHistoryDailyTask` does incremental sync by checking `MAX(trade_date)` per stock; set `STOCK_HISTORY_FULL_REFRESH=1` to force a full re-download.

To add a new data source: implement the `DataSource` protocol in `data/providers/`, register it in `data/registry.py`.

### Design Conventions

- **A-share color convention is inverted from Western norms:** `success` = red (price up), `danger` = green (price down). This is defined in `tailwind.config.js` and must be preserved throughout the UI.
- **Dark-first design:** deep navy (`background: #0F172A`, `surface: #1E293B`), single blue accent (`primary: #3B82F6`). Design tokens are in `tailwind.config.js`.
- Use `clsx` + `tailwind-merge` for conditional class composition.
