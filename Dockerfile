# =============================================================================
# Stage 1: Build Frontend (React 18 + Vite)
# =============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /build/frontend

# Copy package files first for better layer caching
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --prefer-offline

# Copy source and build for production
COPY frontend/ ./
RUN npm run build
# Result: /build/frontend/dist/


# =============================================================================
# Stage 2: Build Backend (Go 1.23 + Gin)
# =============================================================================
FROM golang:1.23-alpine AS backend-builder

WORKDIR /build/backend

RUN apk add --no-cache git ca-certificates tzdata

# Download dependencies first (layer cache)
COPY backend/go.mod backend/go.sum ./
RUN go mod download

# Copy all backend source code
COPY backend/ ./

# Build a fully-static binary
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build \
    -ldflags='-w -s -extldflags "-static"' \
    -o /usr/local/bin/stock-backend \
    ./cmd/server


# =============================================================================
# Stage 3: Final runtime image
#   Base: python:3.12-slim  (provides Python for databrain + pip)
#   Adds: nginx, supervisor, Go binary, built frontend static files
# =============================================================================
FROM python:3.12-slim AS final

LABEL org.opencontainers.image.title="my-stock" \
      org.opencontainers.image.description="A-share stock trading journal — frontend + databrain + go backend" \
      org.opencontainers.image.version="1.0.0"

# ── System packages ──────────────────────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
        nginx \
        supervisor \
        curl \
        tzdata \
    && rm -rf /var/lib/apt/lists/*

# Set timezone to Asia/Shanghai (A-share market timezone)
ENV TZ=Asia/Shanghai
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

# ── Python / Databrain ────────────────────────────────────────────────────────
WORKDIR /app/databrain

COPY databrain/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy all databrain source (exclude venv, __pycache__, .idea, sqlite db)
COPY databrain/app.py \
     databrain/routes.py \
     databrain/scheduler.py \
     ./
COPY databrain/stock_data/ ./stock_data/
COPY databrain/analysis/   ./analysis/

# ── Go backend binary ─────────────────────────────────────────────────────────
COPY --from=backend-builder /usr/local/bin/stock-backend /usr/local/bin/stock-backend

# ── Frontend static files ─────────────────────────────────────────────────────
COPY --from=frontend-builder /build/frontend/dist /usr/share/nginx/html

# ── Nginx configuration ───────────────────────────────────────────────────────
COPY docker/nginx.conf /etc/nginx/nginx.conf

# ── Supervisor configuration ──────────────────────────────────────────────────
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# ── Entrypoint script ─────────────────────────────────────────────────────────
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# ── Persistent data volume for SQLite (~2.7 GB) ───────────────────────────────
# Mount a host volume here to persist stock_metadata.sqlite3 across container restarts
RUN mkdir -p /data && chmod 755 /data

# ── Log directories ───────────────────────────────────────────────────────────
RUN mkdir -p /var/log/supervisor /var/log/nginx /var/log/databrain /var/log/backend

# ── Exposed ports ─────────────────────────────────────────────────────────────
# 80   → Nginx (serves frontend SPA + reverse-proxies API to Flask)
# (5000 and 8080 are internal; not published unless you need direct access)
EXPOSE 80

VOLUME ["/data"]

ENTRYPOINT ["/entrypoint.sh"]
