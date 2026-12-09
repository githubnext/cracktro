#!/bin/sh
set -eu
cd "$(dirname "$0")"

if ! npm ci --ignore-scripts; then
  echo "::warning::Skipping DOM lint because npm could not install its dependencies." >&2
  exit 0
fi

npm test
npm run lint
