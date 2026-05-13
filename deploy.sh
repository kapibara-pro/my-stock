#!/usr/bin/env bash
# deploy.sh — Build and run the my-stock Docker image
# Usage:
#   ./deploy.sh               # build + run (default port 80)
#   ./deploy.sh build         # build only
#   ./deploy.sh run           # run only (image must already exist)
#   ./deploy.sh stop          # stop and remove the running container
#   ./deploy.sh logs          # tail live logs
#   ./deploy.sh shell         # open a shell inside the running container
#   PORT=8888 ./deploy.sh     # map to a custom host port

set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────────────────
IMAGE_NAME="my-stock"
CONTAINER_NAME="my-stock"
HOST_PORT="${PORT:-80}"
DATA_DIR="$(pwd)/data"   # host directory mounted as /data inside container

# ── Helpers ───────────────────────────────────────────────────────────────────
log()  { echo "\033[1;34m[deploy]\033[0m $*"; }
warn() { echo "\033[1;33m[deploy]\033[0m $*"; }
err()  { echo "\033[1;31m[deploy]\033[0m $*" >&2; exit 1; }

is_running() {
    docker ps --filter "name=^/${CONTAINER_NAME}$" --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"
}

# ── Commands ──────────────────────────────────────────────────────────────────
cmd_build() {
    log "Building image: ${IMAGE_NAME}:latest"
    docker build \
        --progress=plain \
        -t "${IMAGE_NAME}:latest" \
        .
    log "Build complete."
}

cmd_run() {
    mkdir -p "$DATA_DIR"

    if is_running; then
        warn "Container '${CONTAINER_NAME}' is already running."
        warn "Run './deploy.sh stop' first, or use './deploy.sh logs' to inspect."
        exit 0
    fi

    # Remove stopped container with same name if it exists
    docker rm -f "${CONTAINER_NAME}" 2>/dev/null || true

    log "Starting container '${CONTAINER_NAME}' on port ${HOST_PORT}..."
    docker run -d \
        --name  "${CONTAINER_NAME}" \
        --restart unless-stopped \
        -p "${HOST_PORT}:80" \
        -v "${DATA_DIR}:/data" \
        -e TZ=Asia/Shanghai \
        "${IMAGE_NAME}:latest"

    log "Container started."
    log "  → Dashboard:  http://localhost:${HOST_PORT}"
    log "  → Health API: http://localhost:${HOST_PORT}/health"
    log "  → Data dir:   ${DATA_DIR}"
    log "  → Logs:       ./deploy.sh logs"
}

cmd_stop() {
    log "Stopping container '${CONTAINER_NAME}'..."
    docker stop "${CONTAINER_NAME}" 2>/dev/null || warn "Container not running."
    docker rm   "${CONTAINER_NAME}" 2>/dev/null || true
    log "Done."
}

cmd_logs() {
    log "Tailing logs for '${CONTAINER_NAME}'  (Ctrl-C to exit):"
    docker logs -f "${CONTAINER_NAME}"
}

cmd_shell() {
    log "Opening shell in '${CONTAINER_NAME}'..."
    docker exec -it "${CONTAINER_NAME}" /bin/bash || docker exec -it "${CONTAINER_NAME}" /bin/sh
}

cmd_build_and_run() {
    cmd_build
    cmd_run
}

# ── Dispatch ──────────────────────────────────────────────────────────────────
COMMAND="${1:-all}"

case "$COMMAND" in
    build)       cmd_build ;;        # build image only
    run)         cmd_run ;;          # start container (image must exist)
    stop)        cmd_stop ;;         # stop + remove container
    logs)        cmd_logs ;;         # tail container logs
    shell)       cmd_shell ;;        # open interactive shell
    all|deploy)  cmd_build_and_run ;; # build + run (default)
    *)
        err "Unknown command: '$COMMAND'
Usage: $0 [build|run|stop|logs|shell]"
        ;;
esac
