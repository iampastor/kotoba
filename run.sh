#!/usr/bin/env bash
#
# run.sh — start/stop the Kotoba server.
#
# Usage:
#   ./run.sh start      start the server in the background
#   ./run.sh stop       stop the server
#   ./run.sh restart    restart the server
#   ./run.sh status     show whether the server is running

set -euo pipefail
cd "$(dirname "$0")"

PORT=3000
URL="http://localhost:$PORT"
LOG_FILE=".kotoba-server.log"
PID_FILE=".kotoba-server.pid"

# PID of the process listening on $PORT (the server), if any.
listening_pid() {
  lsof -ti "tcp:$PORT" -sTCP:LISTEN 2>/dev/null || true
}

is_running() {
  [[ -n "$(listening_pid)" ]]
}

start() {
  if is_running; then
    echo "Kotoba is already running → $URL"
    return 0
  fi
  echo "Starting Kotoba…"
  nohup npm run dev >"$LOG_FILE" 2>&1 &
  echo $! >"$PID_FILE"
  for _ in {1..30}; do
    if curl -s -o /dev/null "$URL" 2>/dev/null; then
      echo "Kotoba is running → $URL"
      return 0
    fi
    sleep 1
  done
  echo "Kotoba did not respond within 30s — check $LOG_FILE"
  return 1
}

stop() {
  if ! is_running && [[ ! -f "$PID_FILE" ]]; then
    echo "Kotoba is not running."
    return 0
  fi
  echo "Stopping Kotoba…"
  if [[ -f "$PID_FILE" ]]; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
    rm -f "$PID_FILE"
  fi
  local pid
  pid="$(listening_pid)"
  if [[ -n "$pid" ]]; then
    kill $pid 2>/dev/null || true
  fi
  echo "Kotoba stopped."
}

status() {
  if is_running; then
    echo "Kotoba is running → $URL"
  else
    echo "Kotoba is not running."
  fi
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  restart)
    stop
    sleep 1
    start
    ;;
  status) status ;;
  *)
    echo "Usage: $0 {start|stop|restart|status}"
    exit 1
    ;;
esac
