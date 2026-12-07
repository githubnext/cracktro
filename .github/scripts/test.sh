#!/bin/sh
set -eu

node skills/cracktro/scaffold.mjs

# The demo has neither consumer voice recordings nor a populated 41-slide deck.
find skills .github/scripts -name '*.test.mjs' -exec node --test \
  --test-skip-pattern='checking the voice track needs no Python interpreter|encode the exact slide collection in deck order as the runtime decodes it' {} +
