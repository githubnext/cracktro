#!/bin/sh
set -eu

usage() {
  echo "Usage: sh .github/scripts/test.sh [loop|fast|full|perf]" >&2
  exit 2
}

if [ "$#" -gt 1 ]; then
  usage
fi

suite=${1-fast}
case "$suite" in
  loop)
    exec node --test --test-reporter=dot \
      skills/cracktro/build/build.test.mjs \
      skills/cracktro/engine/runtime.test.mjs \
      skills/cracktro/engine/lazy-engine.test.mjs
    ;;
  fast)
    set -- ! -name 'perf.test.mjs' ! -name '*.perf.test.mjs'
    ;;
  full)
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
    usage
    ;;
esac

if [ "$suite" = fast ]; then
  test_files=$(find .github/scripts skills/cracktro/build skills/cracktro/engine -name '*.test.mjs' "$@" -print)
else
  test_files=$(find skills .github/scripts -name '*.test.mjs' "$@" -print)
fi

if [ -z "$test_files" ]; then
  echo "No $suite test files found." >&2
  exit 1
fi

node skills/cracktro/scaffold.mjs
refresh_gallery() {
  set -- --root .
  for layout in demos/*/.github/cracktro.md; do
    [ -f "$layout" ] || continue
    set -- "$@" --root "${layout%/.github/cracktro.md}"
  done
  if [ "$#" -gt 2 ]; then
    node skills/cracktro/scaffold.mjs --runtime-only "$@"
  fi
}
refresh_gallery

if [ "$suite" = fast ]; then
  # Keep the quick suite focused on core tooling, excluding browser and slow checks.
  find .github/scripts skills/cracktro/build skills/cracktro/engine skills/cracktro/workspace.test.mjs -name '*.test.mjs' "$@" ! -name '*.browser.test.mjs' ! -name 'bench.test.mjs' \
    -exec node --test --test-concurrency=4 --test-skip-pattern='@browser|@slow' {} +
elif [ "$suite" = full ]; then
  # Keep browser tests and CPU benchmarks away from parallel load.
  find skills .github/scripts -name '*.test.mjs' "$@" ! -name '*.browser.test.mjs' ! -name 'bench.test.mjs' \
    -exec node --test {} +
  find skills .github/scripts -name '*.test.mjs' "$@" \( -name '*.browser.test.mjs' -o -name 'bench.test.mjs' \) \
    -exec node --test --test-concurrency=1 {} +
else
  find skills .github/scripts -name '*.test.mjs' "$@" -exec node --test {} +
fi
