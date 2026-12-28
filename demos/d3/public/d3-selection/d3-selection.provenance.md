# d3-selection v3.0.1

Deck-local, dependency-free ESM. Import it as `import { select } from './d3-selection/d3-selection.js'`.
The only module export is `select`; selections retain upstream methods and behavior,
including `.selectAll()`, `.data()`, `.join()`, `.attr()` and event handlers, except
that `.html()` is absent. Use `.text()` or DOM node operations instead. This is not
a sanitizer: keep element, attribute and property names and URL values trusted.

- Source: [d3/d3-selection v3.0.1](https://github.com/d3/d3-selection/releases/tag/v3.0.1),
  commit [`ec6aa4a8eaa7d52eeb7a085190ebccdfc12a14b1`](https://github.com/d3/d3-selection/tree/ec6aa4a8eaa7d52eeb7a085190ebccdfc12a14b1).
- License: original ISC [LICENSE](LICENSE), byte-identical to both release sources.
- The configured npm mirror's tarball matches the release SHA-512 below. It
  ships `dist/`, not `src/`: the unmodified GitHub input rebuilt with the upstream
  Rollup pin produced `package/dist/d3-selection.mjs` byte-for-byte. The published
  bundle is only a comparison artifact, not an input to this build.
- Source changes: in `src/selection/index.js`, delete the line
  `import selection_html from "./html.js";` and the prototype entry
  `html: selection_html,`. Omit `src/selection/html.js`, which reads and writes
  `innerHTML`. In `src/index.js`, retain only `export {default as select} from "./select.js";`.
  No other source changes. Rollup removes unused modules and emits readable ESM.
- Output: 24,514 bytes, 5,821 bytes with `gzip -n -9`; SHA-256
  `7ca85d0d87f857da3198b2b9d3a6280bd69e58185a33eddf5d1d6a475df36a2b`.

## Reproduce and compare

Run from the repository root. This recipe uses Node.js 26.15.1, Python 3 and
Rollup 4.67.4 with its macOS arm64 binding. On other platforms use the matching
4.67.4 binding and integrity from the pinned source's `pnpm-lock.yaml`.
Review the source and verify hashes before running the build tool. No upstream
package scripts are run; the deck itself needs neither npm nor network access
for D3.

```sh
(
  set -eu
  umask 077
  work=artifacts/d3-selection-rebuild
  mkdir "$work"
  trap 'rm -rf "$work"' EXIT
  vendor=demos/d3/public/d3-selection
  commit=ec6aa4a8eaa7d52eeb7a085190ebccdfc12a14b1
  mirror=https://packagefeedproxy.microsoft.io/npm

  curl -fsSL "https://codeload.github.com/d3/d3-selection/tar.gz/$commit" -o "$work/source.tgz"
  curl -fsSL "$mirror/d3-selection/-/d3-selection-3.0.1.tgz" -o "$work/registry.tgz"
  curl -fsSL "$mirror/rollup/-/rollup-4.67.4.tgz" -o "$work/rollup.tgz"
  curl -fsSL "$mirror/@rollup/rollup-darwin-arm64/-/rollup-darwin-arm64-4.67.4.tgz" -o "$work/native.tgz"

  verify() {
    test "sha512-$(openssl dgst -sha512 -binary "$work/$1" | openssl base64 -A)" = "$2"
  }
  verify registry.tgz sha512-ODSf35vqCrlCfp7hrm0eZjvOosSXSYLjqvIlhMBV9q9VOx7EBJG6pc+uXBswEZNJgCGJ+qnKYcWutbZDIxe/Xg==
  verify rollup.tgz sha512-Lsv3oKcz5jgOQJej/p7nfwbVEdAbDT+z6OPf/SCdI+nF+q2ENp0pTKT35ZwXAmH8g45mfrIiJeEyAqKYSYoL9Q==
  verify native.tgz sha512-pnq6hssxTtwuRAl6Kdi/+IDY+b1IhkUetjhUkdLAAJCssjfqtL2Oqy/FXJVJFtAWOu1oRlArIvf0Yk1O92x2HQ==

  mkdir -p "$work/source" "$work/node_modules/rollup" "$work/node_modules/@rollup/rollup-darwin-arm64"
  tar -xzf "$work/source.tgz" --strip-components 1 -C "$work/source"
  tar -xzf "$work/rollup.tgz" --strip-components 1 -C "$work/node_modules/rollup"
  tar -xzf "$work/native.tgz" --strip-components 1 -C "$work/node_modules/@rollup/rollup-darwin-arm64"
  for file in LICENSE package.json; do
    tar -xOzf "$work/registry.tgz" "package/$file" | cmp "$work/source/$file" -
  done

  rollup="$work/node_modules/rollup/dist/bin/rollup"
  banner='// https://d3js.org/d3-selection/ v3.0.1 Copyright 2010-2026 Mike Bostock'
  node "$rollup" "$work/source/src/index.js" --format es --no-indent --banner "$banner" \
    --silent --file "$work/release.mjs"
  tar -xOzf "$work/registry.tgz" package/dist/d3-selection.mjs | cmp "$work/release.mjs" -

  python3 - "$work/source/src" <<'PY'
from pathlib import Path
import sys

src = Path(sys.argv[1])
selection = src / 'selection/index.js'
text = selection.read_bytes()
for line in (b'import selection_html from "./html.js";\n', b'  html: selection_html,\n'):
    assert text.count(line) == 1
    text = text.replace(line, b'')
selection.write_bytes(text)
(src / 'selection/html.js').unlink()
entry = src / 'index.js'
select = b'export {default as select} from "./select.js";\n'
assert entry.read_bytes().splitlines(keepends=True).count(select) == 1
entry.write_bytes(select)
PY

  banner=$(printf '%s\n%s' "$banner" '// Deck-scoped build: see LICENSE and d3-selection.provenance.md.')
  node "$rollup" "$work/source/src/index.js" --format es --no-indent --banner "$banner" \
    --silent --file "$work/d3-selection.js"
  cmp "$work/d3-selection.js" "$vendor/d3-selection.js"
  cmp "$work/source/LICENSE" "$vendor/LICENSE"
  node --input-type=module --check < "$vendor/d3-selection.js"
  wc -c < "$vendor/d3-selection.js"
  gzip -n -9 -c "$vendor/d3-selection.js" | wc -c
)
```
