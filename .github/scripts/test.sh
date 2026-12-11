#!/bin/sh
set -eu

if [ "$#" -gt 1 ]; then
  echo "Usage: sh .github/scripts/test.sh [fast|perf]" >&2
  exit 2
fi

suite=${1-fast}
case "$suite" in
  fast)
    set -- ! -name 'perf.test.mjs' ! -name '*.perf.test.mjs'
    ;;
  perf)
    node --input-type=module -e '
      import { findChrome } from "./skills/cracktro/perf/perf.mjs";
      if (!findChrome()) {
        console.error("Performance tests require Chrome or Chromium (set CHROME_PATH).");
        process.exit(1);
      }
    '
    set -- '(' -name 'perf.test.mjs' -o -name '*.perf.test.mjs' ')'
    ;;
  *)
    echo "Usage: sh .github/scripts/test.sh [fast|perf]" >&2
    exit 2
    ;;
esac

if [ -z "$(find skills .github/scripts -name '*.test.mjs' "$@" -print)" ]; then
  echo "No $suite test files found." >&2
  exit 1
fi

node skills/cracktro/scaffold.mjs

if [ "$suite" = fast ]; then
  # Keep real-browser tests and CPU benchmarks away from parallel load.
  find skills .github/scripts -name '*.test.mjs' "$@" ! -name '*.browser.test.mjs' ! -name 'bench.test.mjs' \
    -exec node --test {} +
  find skills .github/scripts -name '*.test.mjs' "$@" \( -name '*.browser.test.mjs' -o -name 'bench.test.mjs' \) \
    -exec node --test --test-concurrency=1 {} +
else
  find skills .github/scripts -name '*.test.mjs' "$@" -exec node --test {} +
fi
