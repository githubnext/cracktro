# Language servers for code analysis

Load when a story needs compiler-grade code structure: callers/callees, definitions and uses, implementations, or a
call/dependency graph for `graph.md`. Language servers follow imports, types and methods that text search (`grep`,
`qmd.md` when present) misses: find candidates with search, prove relationships here. For a fast whole-repo graph
without installing servers, or impact/affected-test queries, use `codegraph.md` and verify key edges here.

`lsp/lsp.mjs` is a dependency-free, read-only LSP client and CLI distilled from gh-aw's `tools.lsp`
(`actions/setup/js/lsp_client.cjs`, `lsp_mcp_*.cjs`): Content-Length framed JSON-RPC over stdio; never edits files or
sends `workspace/executeCommand`.

## Install a server (pinned, once)

Install outside the analyzed repository, never with its `node_modules` or scripts. Versions match gh-aw's pinned registry (`node lsp/lsp.mjs servers` prints them).

```sh
export CRACKTRO_LSP_TOOLS="$HOME/.cache/cracktro-lsp"
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts typescript@6.0.3 typescript-language-server@6.1.0  # TS/JS
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts pyright@1.1.399                                   # Python
GOBIN="$CRACKTRO_LSP_TOOLS/bin" go install golang.org/x/tools/gopls@v0.24.0                                   # Go
```

- Lookup order: `--tools <dir>`, `$CRACKTRO_LSP_TOOLS` (`node_modules/.bin`, `bin`), then `PATH`.
- Go also needs the `go` toolchain and a module cache already holding dependencies (`go mod download` once, with network).

## Start and query

Each command starts the server for `--lang` (inferred from extension) on `--root`, waits for readiness, runs one query, prints JSON, shuts down. Positions are 1-based `line:column`; `<at>` may be a symbol name in that file (`Stats.sum`, `(*Compiler).Compile`).

```sh
L="node skills/cracktro/lsp/lsp.mjs"
$L symbols src/stats.ts --root repo                    # outline (documentSymbol)
$L find Compile --kind function --root repo --lang go  # workspace/symbol search
$L def  pkg/cli/compile.go 42:17 --root repo           # definition
$L refs pkg/workflow/compiler.go Compile --root repo   # references, including the declaration
$L impl pkg/x/iface.go Runner --root repo              # implementations
$L hover app/stats.py 12:9 --root repo                 # signature and docs
$L calls cmd/gh-aw/main.go main --direction out --depth 3 --root repo   # call hierarchy tree
$L graph --root repo --lang go --no-tests --level file --max-files 100000 > graph.json
```

- Start small: `symbols`/`find` for entry points, `calls` for one story, `graph` only when the slide needs the whole network.
- `DEBUG=cracktro:lsp` shows JSON-RPC traffic.

## What happens inside (for other clients)

1. **Spawn** over stdio (`typescript-language-server --stdio`, `pyright-langserver --stdio`, `gopls serve`) with scratch `HOME`/`TMPDIR`, minimal `PATH`, no inherited secrets. gopls: `GOPROXY=off`, `GOTOOLCHAIN=local`, `GOWORK=off`, `GOPACKAGESDRIVER=off`, `CGO_ENABLED=0` (offline, no repo driver). Pyright: empty `PATH` (can't pick an interpreter).
2. **`initialize`** with `rootUri`, `positionEncoding` UTF-16 and only used capabilities (`documentSymbol`, `definition`, `references`, `implementation`, `hover`, `callHierarchy`, `workspace.symbol`); answer `workspace/configuration` with empty settings; send `initialized`.
3. **Open an anchor:** `didOpen` one file per project (nearest `tsconfig.json`, `pyproject.toml` or `go.mod`, up to 8).
4. **Wait** for the anchor's first `publishDiagnostics` or 20 s; indexing servers answer early queries empty.
5. **Query** `textDocument/*`, `didOpen` each file first. Call graphs: `prepareCallHierarchy`, then `callHierarchy/outgoingCalls` (or `incomingCalls`) per item.
6. **Confine** locations to the root; drop URIs outside it (stdlib, module cache).
7. **Shut down** with `shutdown`, `exit`; kill if it doesn't exit.

## Build a code graph

- `graph` walks sources (skips `node_modules`, `vendor`, `testdata`, build output, and tests with `--no-tests`), lists callable symbols per file and asks for their outgoing calls.
- Output `{ directed, nodes, edges, coverage, callSites }`: nodes grouped by directory, edges `[caller, callee]` id pairs; `--level symbol` = function nodes, `--level file` = file nodes.
- Feed it to `graph.md`: group by package or directory, lay out once with `graph/layout.mjs`, tour the result. Worked example `graph/gh-aw-go.mjs`: gh-aw Go at `--level file`, 1,994 files in ~2 minutes, 1,937 connected files, 11,120 edges.
- Plain boxes make a hairball; give nodes traits:
  - Color by architecture: `group` = package, module or layer (≤ 8 groups); never color nodes one by one.
  - `icon` from `CracktroDeck.aw.icons` by first-match rules on path or name, e.g. `github` entry points; `copilot`/`claude`/`codex` engine code; `shieldCheck` validation; `key` secrets/permissions; `lock` lock files; `tasklist` jobs; `branch`/`pr`/`issue` git and GitHub APIs; `globe` network; `file` parsers; `comment` logging. `ICONS` in `graph/gh-aw-go.mjs` is the worked rule set.
  - Leave ~half the nodes plain; explain colors and icons in the notes.
  - Decide traits before precomputing: `group`, `color`, `icon` are in the layout key (changes force a full relayout).
- Report `coverage` (files queried, failures, truncation) in notes; keep commit, date, server version and command with the snapshot.

## What the graph means, and what it misses

- Edges are static calls the compiler resolves; interfaces, function values, reflection, `eval`, dynamic imports and generated code are missing or point at the interface. Say "static call graph".
- TypeScript: passing a function (`xs.map(f)`) is a reference, not a call; use `refs`.
- Method names: Go `(T).M`/`(*T).M`; Python and TS `Class.method`.
- tsserver may return duplicate call ranges; the CLI de-duplicates.
- Build-tagged Go files (e.g. integration tests) fail to load unless excluded: `--no-tests` or `--include`.
- Pyright hangs if a client advertises `workspace.workspaceFolders`; `lsp.mjs` doesn't.

## Safety

- Analyze untrusted repositories only with the pinned servers above.
- Never run the repository's `node_modules/.bin` servers, package scripts or Go toolchain downloads; the TypeScript server uses the trusted `tsserver` beside it.
- Results show code shape, not runtime behaviour.

## Verify

- `node --test skills/cracktro/lsp/lsp.test.mjs`: client against a fake server.
- `CRACKTRO_LSP_TOOLS=... node skills/cracktro/lsp/eval.mjs`: every command against real TS, Python and Go servers on `lsp/fixtures`, scored against hand-checked ground truth (all 18 checks pass with the pinned versions); missing servers are reported as blocked.
