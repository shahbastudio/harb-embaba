#!/usr/bin/env bash
# Serve the game and open it in the browser.
cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
echo "لعبة حرب امبابة  ->  http://localhost:$PORT"
( sleep 1; command -v open >/dev/null && open "http://localhost:$PORT" ) &
exec python3 -m http.server "$PORT"
