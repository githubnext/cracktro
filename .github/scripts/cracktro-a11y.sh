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
    node skills/cracktro/serve.mjs --dir "$root/before" --port 4329 > "$state/server.log" 2>&1 &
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
    skill="$PWD/skills/cracktro"
    state=$(cd "$state" && pwd)
    if test -f "$skill/node_modules/axe-core/axe.min.js"; then
      (
        cd "$skill"
        playwright() {
          PLAYWRIGHT_MCP_OUTPUT_DIR="$state" node_modules/.bin/playwright-cli -s=cracktro-a11y "$@"
        }
        trap 'playwright close >/dev/null' EXIT
        playwright open --browser=chromium "$base/$deck/"
        playwright --raw run-code --filename=a11y/scan.js > "$state/$deck.json"
      )
    else
      status=0
      node "$skill/a11y/lint-contrast.mjs" "$base/$deck/" --json > "$state/$deck-contrast.json" || status=$?
      case "$status" in 0|1) ;; *) exit "$status";; esac
      jq 'def rules($findings):
        if ($findings | length) == 0 then [] else [{
          id: "color-contrast", criteria: ["wcag143"], nodes: ($findings | length),
          examples: ($findings[:2] | map(. + {failureSummary: .reason}))
        }] end;
        {axe: null, scanner, states: [.scans[] | .scheme as $scheme | .slides[]? |
          {state: "slide:\(.id):\($scheme)", violations: rules(.violations), incomplete: rules(.incomplete)}]}' \
        "$state/$deck-contrast.json" > "$state/$deck.json"
    fi
    jq -e '{axe, scanner: (.scanner // "axe-core"), states: (.states | length), rules: ([.states[].violations[].id] | unique)} |
      select(.states > 0)' "$state/$deck.json"
    ;;
  stop)
    test -f "$state/server.pid" || exit 0
    pid=$(cat "$state/server.pid")
    case "$pid" in ''|0*|*[!0-9]*) echo "Invalid accessibility server PID." >&2; exit 1;; esac
    case "$(ps -p "$pid" -o args=)" in
      *" skills/cracktro/serve.mjs --dir $root/before --port 4329") kill "$pid";;
    esac
    rm "$state/server.pid"
    ;;
  *)
    echo "Usage: $0 start | scan DECK | stop" >&2
    exit 2
    ;;
esac
