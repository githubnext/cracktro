#!/bin/sh
set -eu

state=${CRACKTRO_A11Y_STATE:-/tmp/gh-aw/cracktro-a11y}
root=_site/a11y
base=http://127.0.0.1:4329
mkdir -p "$state"

case "${1:-}" in
  start)
    test -f "$root/before/index.html" || { echo "Scaffold $root/before first." >&2; exit 1; }
    test ! -e "$state/server.pid" || { echo "Stop the previous accessibility server first." >&2; exit 1; }
    python3 -m http.server 4329 --bind 127.0.0.1 --directory "$root" > "$state/server.log" 2>&1 &
    pid=$!
    if ! curl --fail --silent --show-error --connect-timeout 2 --max-time 5 \
        --retry 5 --retry-connrefused --retry-max-time 15 "$base/before/" > /dev/null ||
        ! kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      cat "$state/server.log" >&2
      exit 1
    fi
    printf '%s\n' "$pid" > "$state/server.pid"
    ;;
  scan)
    deck=${2:-}
    case "$deck" in ''|*[!a-z0-9-]*) echo "Specify a generated deck directory name." >&2; exit 2;; esac
    test -f "$root/$deck/index.html" || { echo "Scaffold $root/$deck first." >&2; exit 1; }
    playwright() {
      PLAYWRIGHT_MCP_OUTPUT_DIR="$state" playwright-cli -s=cracktro-a11y "$@"
    }
    trap 'playwright close >/dev/null' EXIT
    playwright open --browser=chromium "$base/$deck/"
    playwright --raw run-code --filename=.github/scripts/cracktro-a11y.js > "$state/$deck.json"
    jq -e '{axe, states: (.states | length), rules: ([.states[].violations[].id] | unique)} |
      select(.states > 0)' "$state/$deck.json"
    ;;
  stop)
    test -f "$state/server.pid" || exit 0
    pid=$(cat "$state/server.pid")
    case "$pid" in ''|0*|*[!0-9]*) echo "Invalid accessibility server PID." >&2; exit 1;; esac
    case "$(ps -p "$pid" -o args=)" in
      *" -m http.server 4329 --bind 127.0.0.1 --directory $root") kill "$pid";;
    esac
    rm "$state/server.pid"
    ;;
  *)
    echo "Usage: $0 start | scan DECK | stop" >&2
    exit 2
    ;;
esac
