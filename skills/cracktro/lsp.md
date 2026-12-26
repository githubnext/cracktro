---
keywords: LSP, language servers, TypeScript, tsc, code analysis, symbols, references, call hierarchy
---

# Language servers for code analysis

Find candidates with `grep` or `qmd.md`; use `codegraph.md` for fast whole-repo graphs, impact or affected tests.
Verify calls, definitions, uses, implementations and `graph.md` edges here.

`lsp/lsp.mjs`: read-only, dependency-free gh-aw `tools.lsp` adaptation (`actions/setup/js/lsp_client.cjs`,
`lsp_mcp_*.cjs`). Content-Length JSON-RPC over stdio; no edits or `workspace/executeCommand`.

## Install a server (pinned, once)

Install outside the target repo; never use its `node_modules` or scripts. Run `node lsp/lsp.mjs servers` for the pinned install commands and resolved binaries.

```sh
export CRACKTRO_LSP_TOOLS="$HOME/.cache/cracktro-lsp"
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts typescript@7.1.2                                  # TS/JS
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts pyright@1.1.399                                   # Python
GOBIN="$CRACKTRO_LSP_TOOLS/bin" go install golang.org/x/tools/gopls@v0.24.0                                   # Go
```

- Lookup order: `--tools <dir>` or `$CRACKTRO_LSP_TOOLS` (`bin`, `node_modules/.bin`), then `PATH`. For JavaScript and TypeScript, use `tsc` from TypeScript 7.
- Go: require `go` and warm module cache (`go mod download` once online).

## Start and query

One server and JSON query per command on `--root`; `--lang` defaults by extension.
Use 1-based `line:column` or a local symbol (`Stats.sum`, `(*Compiler).Compile`) for `<at>`.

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

- Entry points → `symbols`/`find`; one story → `calls`; whole network only → `graph`.
- `DEBUG=cracktro:lsp` shows JSON-RPC traffic.

## What happens inside (for other clients)

1. **Spawn** over stdio (`tsc --lsp --stdio`, `pyright-langserver --stdio`, `gopls serve`) with scratch `HOME`/`TMPDIR`, minimal `PATH`, no inherited secrets. gopls: `GOPROXY=off`, `GOTOOLCHAIN=local`, `GOWORK=off`, `GOPACKAGESDRIVER=off`, `CGO_ENABLED=0` (offline, no repo driver). TypeScript and Pyright use an empty search path so they cannot find npm or a repository-selected interpreter.
2. **`initialize`** with `rootUri`, `positionEncoding` UTF-16 and only used capabilities (`documentSymbol`, `definition`, `references`, `implementation`, `hover`, `callHierarchy`, `workspace.symbol`); answer `workspace/configuration` with empty settings; send `initialized`.
3. `didOpen` one anchor per project (nearest `tsconfig.json`, `pyproject.toml` or `go.mod`, up to 8).
4. Pull `textDocument/diagnostic` for TypeScript anchors; wait for `publishDiagnostics` from other servers. The default readiness timeout is 20 s; early queries risk empty results.
5. `didOpen` before `textDocument/*`. Graphs: `prepareCallHierarchy` → `callHierarchy/outgoingCalls` (or `incomingCalls`) per item.
6. Drop outside-root URIs (stdlib, module cache).
7. `shutdown` → `exit`; hung → kill.

## Build a code graph

- `graph`: outgoing calls per callable. Excludes `node_modules`, `vendor`, `testdata`, build output; `--no-tests` excludes tests.
- `{ directed, nodes, edges, coverage, callSites }`: directory groups, `[caller, callee]` ids. Nodes: `--level symbol` functions; `--level file` files.
- `graph.md`: group by package/directory → `graph/layout.mjs` once → tour. `graph/gh-aw-go.mjs` (gh-aw Go, `--level file`): 1,994 files in ~2 minutes, 1,937 connected, 11,120 edges.
- Assign node traits:
  - Color by architecture: `group` = package, module or layer (≤ 8 groups); never color nodes one by one.
  - `icon` from `CracktroDeck.aw.icons` by first-match rules on path or name, e.g. `github` entry points; `copilot`/`claude`/`codex` engine code; `shieldCheck` validation; `key` secrets/permissions; `lock` lock files; `tasklist` jobs; `branch`/`pr`/`issue` git and GitHub APIs; `globe` network; `file` parsers; `comment` logging. `ICONS` in `graph/gh-aw-go.mjs` is the worked rule set.
  - Leave ~half plain. Explain colors/icons in notes.
  - Freeze `group`, `color`, `icon` before precompute; changes force relayout.
- Notes: `coverage` (files queried, failures, truncation). Snapshot: commit, date, server version, command.

## What the graph means, and what it misses

- Label "static call graph". Interfaces, function values, reflection, `eval`, dynamic imports, generated code → missing edges or interface targets.
- TypeScript: passing a function (`xs.map(f)`) is a reference, not a call; use `refs`.
- Method names: Go `(T).M`/`(*T).M`; Python and TS `Class.method`.
- The CLI de-duplicates call ranges returned by the server.
- Build-tagged Go files (e.g. integration tests) fail to load unless excluded: `--no-tests` or `--include`.
- Pyright hangs if a client advertises `workspace.workspaceFolders`; `lsp.mjs` doesn't.

## Safety

- Untrusted repo → pinned servers only. Never run repo `node_modules/.bin` servers, package scripts or Go toolchain downloads. TypeScript content mappers are disabled.
- Report structure, not runtime behaviour.

## Verify

- `node --test skills/cracktro/lsp/lsp.test.mjs`: client against a fake server.
- `CRACKTRO_LSP_TOOLS=... node skills/cracktro/lsp/eval.mjs`: all commands against pinned TS/Python/Go on hand-checked `lsp/fixtures` (18 passes). Missing server → blocked.
