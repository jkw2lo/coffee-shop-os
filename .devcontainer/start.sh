#!/usr/bin/env bash
# Starts Shop OS once; later calls see it running and leave it alone.
#   --serve   run the app in this process (used at codespace start, which
#             stops anything left in the background when its step ends)
#   --follow  start it in the background if needed, then show its log
cd "$(dirname "$0")/.." || exit 1
PORT="${PORT:-3000}"
LOG="/tmp/shop-os-$PORT.log"
PIDFILE="/tmp/shop-os-$PORT.pid"

running() { [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; }

prepare() {
  # Recover if setup was interrupted.
  [ -d node_modules ] || npm ci
  [ -f data/local.db ] || npm run db:reset
}

if [ "$1" = "--serve" ]; then
  running && exit 0
  prepare
  echo $$ > "$PIDFILE"
  echo "Starting Shop OS on port $PORT…" > "$LOG"
  exec npx next dev -H 0.0.0.0 -p "$PORT" >> "$LOG" 2>&1 < /dev/null
fi

if ! running; then
  prepare
  echo "Starting Shop OS on port $PORT…" > "$LOG"
  setsid nohup npx next dev -H 0.0.0.0 -p "$PORT" >> "$LOG" 2>&1 < /dev/null &
  echo $! > "$PIDFILE"
fi

if [ "$1" = "--follow" ]; then
  echo "Shop OS runs on port $PORT. Open it from the Ports tab (globe icon)."
  echo "Tap anyone to sign in (Casey is the owner). This terminal shows the app's log."
  echo
  tail -n +1 -f "$LOG"
fi
