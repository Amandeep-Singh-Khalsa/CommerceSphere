#!/usr/bin/env bash
# Stops all locally started microservices (see run-local.sh).
set -uo pipefail

LOG=/tmp/ecom-logs
if [ ! -d "$LOG" ]; then
  echo "No running stack found ($LOG missing)."
  exit 0
fi

for pidfile in "$LOG"/*.pid; do
  [ -e "$pidfile" ] || continue
  name=$(basename "$pidfile" .pid)
  pid=$(cat "$pidfile")
  if kill -0 "$pid" 2>/dev/null; then
    echo ">> stopping $name (pid $pid)"
    kill "$pid" 2>/dev/null
  fi
  rm -f "$pidfile"
done
echo "Stopped."
