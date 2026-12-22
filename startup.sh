#!/bin/sh
# Start the dev server in the background and wait until it answers.
# Safe to re-run: exits 0 at once when the app is already up.
set -eu
cd "$(dirname "$0")"
port="${PORT:-8080}"
url="http://127.0.0.1:$port/"
log=.cache/startup.log

is_up() { curl -sf --max-time 5 "$url" 2>/dev/null | grep -q "Agent Config Builders"; }

if is_up; then exit 0; fi
if [ ! -d node_modules ]; then
  echo "startup: node_modules is missing; run npm ci first" >&2
  exit 1
fi
mkdir -p .cache
nohup npm run dev -- --port "$port" >"$log" 2>&1 </dev/null &
pid=$!
tries=0
while [ "$tries" -lt 60 ]; do
  if is_up; then exit 0; fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  tries=$((tries + 1))
  sleep 1
done
kill "$pid" 2>/dev/null || true
echo "startup: dev server did not come up on $url; last lines of $log:" >&2
tail -n 20 "$log" >&2
exit 1
