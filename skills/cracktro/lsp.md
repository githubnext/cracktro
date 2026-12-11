# Language servers for code analysis

Load this when a story needs facts about code structure: who calls what, where a symbol is defined or used,
what implements an interface, or a call/dependency graph of a repository for `graph.md`. A language server
answers these from the compiler's own view of the code, so results follow imports, types and methods that
text search (`grep`, or `qmd.md` when present) misses. Use text or semantic search to find candidates and
the language server to prove the relationships. For a fast whole-repository graph without installing language
servers, or impact and affected-test queries, use `codegraph.md` and check the key edges here.

`lsp/lsp.mjs` is a dependency-free, read-only LSP client and CLI distilled from gh-aw's `tools.lsp`
integration (`actions/setup/js/lsp_client.cjs`, `lsp_mcp_*.cjs`). It speaks Content-Length framed JSON-RPC
over stdio, never edits files and never sends `workspace/executeCommand`.

## Install a server (pinned, once)

Install into a tools directory outside the analyzed repository, never with the repository's own
`node_modules` or scripts. Versions match gh-aw's pinned registry; `node lsp/lsp.mjs servers` prints them.

```sh
export CRACKTRO_LSP_TOOLS="$HOME/.cache/cracktro-lsp"
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts typescript@6.0.3 typescript-language-server@6.1.0  # TS/JS
npm install --prefix "$CRACKTRO_LSP_TOOLS" --ignore-scripts pyright@1.1.399                                   # Python
GOBIN="$CRACKTRO_LSP_TOOLS/bin" go install golang.org/x/tools/gopls@v0.24.0                                   # Go
```

The CLI finds servers in `--tools <dir>`, `$CRACKTRO_LSP_TOOLS` (`node_modules/.bin` and `bin`), then `PATH`.
Go analysis also needs the `go` toolchain and a module cache that already holds the dependencies
(`go mod download` once, with network).

## Start and query

Every command starts the server for `--lang` (inferred from the file extension when omitted) on `--root`,
waits until it is ready, runs one query, prints JSON and shuts the server down. Positions are 1-based
`line:column`; `<at>` may also be a symbol name in that file, such as `Stats.sum` or `(*Compiler).Compile`.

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

Start small: `symbols` and `find` to locate entry points, `calls` to trace one story, `graph` only when the
slide needs the whole network. Run with `DEBUG=cracktro:lsp` to see the JSON-RPC traffic.

## What happens inside (for other clients)

1. **Spawn** the server over stdio (`typescript-language-server --stdio`, `pyright-langserver --stdio`,
   `gopls serve`) with a scratch `HOME`/`TMPDIR`, a minimal `PATH` and no inherited secrets. gopls runs
   with `GOPROXY=off`, `GOTOOLCHAIN=local`, `GOWORK=off`, `GOPACKAGESDRIVER=off` and `CGO_ENABLED=0`, so it
   stays offline and runs no repository driver; Pyright gets an empty `PATH` so it cannot pick an interpreter.
2. **`initialize`** with `rootUri`, `positionEncoding` UTF-16, and only the capabilities you use
   (`documentSymbol`, `definition`, `references`, `implementation`, `hover`, `callHierarchy`,
   `workspace.symbol`); answer `workspace/configuration` requests with empty settings. Then `initialized`.
3. **Open an anchor**: `textDocument/didOpen` one source file per project (nearest `tsconfig.json`,
   `pyproject.toml` or `go.mod`, up to 8) so the server loads the project.
4. **Wait for readiness**: the first `textDocument/publishDiagnostics` for the anchor, or a timeout (20 s),
   since servers answer early queries with empty results while indexing.
5. **Query** with `textDocument/*` requests, `didOpen` each file before asking about it. Call graphs use
   `textDocument/prepareCallHierarchy` then `callHierarchy/outgoingCalls` (or `incomingCalls`) per item.
6. **Confine** every returned location to the root: drop URIs outside it (standard library, module cache).
7. **Shut down** with `shutdown` then `exit`, and kill the process if it does not exit.

## Build a code graph

`graph` walks the sources (skipping `node_modules`, `vendor`, `testdata`, build output and, with
`--no-tests`, test files), lists callable symbols per file, and asks for outgoing calls of each. Output is
`{ directed, nodes, edges, coverage, callSites }`, with nodes grouped by directory and edges as
`[caller, callee]` id pairs: `--level symbol` gives function nodes; `--level file` folds them into file nodes. Feed it to `graph.md`: group nodes by package or directory, lay out once with
`graph/layout.mjs`, and tour the result. `graph/gh-aw-go.mjs` is the worked example: gh-aw's Go code at
`--level file`, 1,994 files queried in about 2 minutes, 1,937 connected files and 11,120 edges.

Give the nodes visual traits so the audience can read the graph before any caption: a code graph of plain
boxes is a hairball. Color by architecture: set `group` to the package, module or layer (8 or fewer groups,
so the palette stays distinguishable), and avoid coloring nodes one by one. Mark what a file or function does
with an `icon` from `CracktroDeck.aw.icons`, chosen by first-match rules on the path or name. Examples:
`github` for entry points; `copilot`, `claude` or `codex` for engine code; `shieldCheck` for validation;
`key` for secrets and permissions; `lock` for lock files; `tasklist` for jobs; `branch`, `pr` and `issue`
for git and GitHub APIs; `globe` for network code; `file` for parsers; `comment` for logging. Leave about half
the nodes plain so the marked roles stand out, and say what the colors and icons mean in the notes.
`ICONS` in `graph/gh-aw-go.mjs` is the worked rule set. Decide traits before the precomputed layout: `group`,
`color` and `icon` are part of the layout key, so changing them later means a full relayout.

Report `coverage` (files queried, failures, truncation) in the notes, and keep the snapshot's commit, date,
server version and command with the data so it can be refreshed.

## What the graph means, and what it misses

- An edge is a static call the compiler can resolve. Calls through interfaces, function values, reflection,
  `eval`, dynamic imports and generated code are missing or point at the interface. Say "static call graph".
- In TypeScript, passing a function (`xs.map(f)`) is a reference, not a call; use `refs` for that.
- Go methods are named `(T).M` or `(*T).M`; Python and TS methods are `Class.method`.
- tsserver may return duplicate call ranges; the CLI de-duplicates them.
- Build-tagged Go files (for example integration tests) fail to load unless excluded; use `--no-tests` or
  `--include` to scope the walk.
- Pyright hangs if a client advertises `workspace.workspaceFolders`; `lsp.mjs` does not.

## Safety

Analyze untrusted repositories only with the pinned servers above. Never run the repository's own
`node_modules/.bin` servers, package scripts or Go toolchain downloads; the TypeScript server is pointed at
the trusted `tsserver` next to it. Results are evidence about code shape, not about runtime behaviour.

## Verify

`node --test skills/cracktro/lsp/lsp.test.mjs` exercises the client against a fake server.
`CRACKTRO_LSP_TOOLS=... node skills/cracktro/lsp/eval.mjs` runs every command against the real TypeScript,
Python and Go servers on `lsp/fixtures` and scores them against hand-checked ground truth (all 18 checks
pass with the pinned versions); languages without an installed server are reported as blocked.
