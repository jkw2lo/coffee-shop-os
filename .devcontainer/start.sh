#!/usr/bin/env bash
# Starts Shop OS once in the background; later calls see it running and leave it.
# With --follow, shows the app's log in the terminal.
cd "$(dirname "$0")/.." || exit 1
PORT="${PORT:-3000}"
LOG="/tmp/shop-os-$PORT.log"
PIDFILE="/tmp/shop-os-$PORT.pid"

running() { [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; }

if ! running; then
  # Recover if setup was interrupted.
  [ -d node_modules ] || npm ci
  [ -f data/local.db ] || npm run db:reset
  echo "Starting Shop OS on port $PORT…" > "$LOG"
  setsid nohup npx next dev -H 0.0.0.0 -p "$PORT" >> "$LOG" 2>&1 < /dev/null &
  echo $! > "$PIDFILE"
fi

if [ "$1" = "--follow" ]; then
  echo "Shop OS runs on port $PORT. Open it from the Ports tab (globe icon)."
  echo "Sign in as Casey, PIN 1234. This terminal shows the app's log; closing it doesn't stop the app."
  echo
  tail -n +1 -f "$LOG"
fi
