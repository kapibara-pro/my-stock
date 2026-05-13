#!/bin/sh
# my-stock container entrypoint
# Prepares the runtime environment then hands off to supervisord
set -e

DATA_DIR="/data"
DATABRAIN_DIR="/app/databrain"

echo "[entrypoint] Starting my-stock..."
echo "[entrypoint] TZ=${TZ:-Asia/Shanghai}"

# ── 1. Ensure /data directory exists ────────────────────────────────────────
mkdir -p "$DATA_DIR"

# ── 2. Bootstrap .env if not present ────────────────────────────────────────
if [ ! -f "$DATA_DIR/.env" ]; then
    echo "[entrypoint] No .env found at $DATA_DIR/.env — creating defaults."
    cat > "$DATA_DIR/.env" << 'ENVEOF'
# my-stock runtime configuration
# Edit this file and restart the container to apply changes.

PORT=5000
FLASK_DEBUG=0

# Tushare API token (optional; leave blank to use akshare only)
TUSHARE_TOKEN=

# Data provider: akshare | tushare
STOCK_DATA_PROVIDER=akshare

# Enable background scheduler threads (stock metadata + history sync)
ENABLE_SCHEDULED_TASKS=1

# History task: set to 1 to force full re-download from STOCK_HISTORY_START_DATE
STOCK_HISTORY_FULL_REFRESH=0
STOCK_HISTORY_START_DATE=19900101
STOCK_HISTORY_END_DATE=
STOCK_HISTORY_SLEEP_SECONDS=0.1

# CORS: allow the Nginx-served frontend (same origin in production)
CORS_ALLOW_ORIGIN=*
ENVEOF
    echo "[entrypoint] Default .env written to $DATA_DIR/.env"
fi

# ── 3. Symlink /data/.env into databrain working directory ──────────────────
ln -sf "$DATA_DIR/.env" "$DATABRAIN_DIR/.env"

# ── 4. Symlink SQLite database from /data into databrain working directory ───
# The stock_metadata.sqlite3 can be pre-seeded by mounting /data from the host.
if [ ! -f "$DATA_DIR/stock_metadata.sqlite3" ]; then
    echo "[entrypoint] No SQLite DB found at $DATA_DIR/stock_metadata.sqlite3"
    echo "[entrypoint] Databrain will create it on first run."
fi
ln -sf "$DATA_DIR/stock_metadata.sqlite3" "$DATABRAIN_DIR/stock_metadata.sqlite3"

# ── 5. Fix Nginx runtime directories ────────────────────────────────────────
mkdir -p /var/cache/nginx /var/log/nginx /run
chown -R root:root /var/cache/nginx

echo "[entrypoint] All checks passed. Starting supervisord..."
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
