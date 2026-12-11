# CodeGraph: an off-the-shelf code graph

Load this when a story needs a repository's code graph quickly and no language server is installed, for
many languages at once, or to answer graph questions directly: who calls a function, what breaks if it
changes, which tests a diff affects, or whether imports form cycles. [CodeGraph](https://github.com/colbymchenry/codegraph)
parses the code with tree-sitter (about 35 languages), resolves calls, imports and inheritance, and stores
the graph in a local SQLite database. Use it alongside the other code tools:

| Tool | Answers | Trust |
|---|---|---|
| `qmd.md` | Where does a concept live? | Relevance scores, not evidence |
| CodeGraph (this file) | The whole graph, in seconds: callers, callees, impact, affected tests, cycles | Parser-resolved: good, not compiler-exact |
| `lsp.md` | The exact definition, references and calls of a symbol | Compiler-resolved |

Index with CodeGraph first, then check the edges that carry a slide's claim with LSP. Recipes below
were checked against CodeGraph 1.6.7. For anything else, run `codegraph help <command>`.

## Install (pinned, no agent wiring)

CodeGraph needs Node.js. Install the pinned npm package into a tools folder outside the checkout:

```bash
export CODEGRAPH_TELEMETRY=0 CODEGRAPH_NO_DAEMON=1   # opt out of telemetry; no background watcher
npm i --prefix "$TOOLS/codegraph" @colbymchenry/codegraph@1.6.7
export PATH="$TOOLS/codegraph/node_modules/.bin:$PATH"
codegraph --version
```

Do not run `codegraph install`, the bare `codegraph` command or `npx @colbymchenry/codegraph`. They
configure MCP servers and write sections into the user's agent instruction files. Skip the
`curl ... | sh` installer too, because it installs an unpinned version.

## Index a repository

```bash
cd "$REPO_DIR"
codegraph init --yes --local-only   # builds .codegraph/; --local-only gitignores it, so the checkout stays clean
codegraph status                    # files, nodes, edges by kind, languages
```

Run `codegraph sync` after code changes, and `codegraph index` after upgrading CodeGraph. Files listed
in `.gitignore`, dependency folders and build folders are skipped. To keep committed vendored or bundled
files out, add `"exclude": ["docs/public/**"]` to `codegraph.json`. Otherwise their names leak into
`explore` results. Remove the index with `codegraph uninit --force`.

Index time on github/gh-aw (M-series Mac): 7,819 files took 23 s and produced 109K nodes and 365K edges.
The database was 540 MB and peak memory was about 4.4 GB. Before indexing a much larger repository,
check that there is enough free memory and disk space.

## Query

| Question | Command |
|---|---|
| How does a feature work? Source plus call paths in one answer | `codegraph explore "how does compile write the lock file"` |
| Find a symbol | `codegraph query CompileWorkflows --kind function` |
| Who calls it? What does it call? | `codegraph callers compileWorkflowFile`, `codegraph callees CompileWorkflowData` |
| Blast radius of a change | `codegraph impact generateYAML --depth 2` |
| Implementations of an interface or base class | `codegraph implementations CodingAgentEngine` |
| Tests a diff affects | `git diff --name-only main \| codegraph affected --stdin --quiet` |
| Import cycles | `codegraph cycles` (exits 1 when any exist) |
| One symbol's source and callers | `codegraph node compileWorkflowFile` |

Add `--json` for scripts and `--limit N` to cap long lists. When a name is ambiguous, CodeGraph prints
every match: pick the one at the file and line you meant. Treat `explore` output as a reading list. Quote
the code in a slide from the file itself.

## Build a code graph for `graph.md`

`graph/codegraph-export.mjs` reads the index read-only. It writes the same `{ directed, nodes, edges,
callSites, coverage }` shape as `lsp/lsp.mjs graph`, so the rest of `lsp.md` §Build a code graph applies
unchanged: grouping, `icon` and `group` visual traits, precomputed layout and tours.

```bash
node <skill-dir>/graph/codegraph-export.mjs "$REPO_DIR" --level file --include pkg/ --include cmd/ --no-tests --out graph.json
```

- `--level file|symbol`: `symbol` keeps only edges between callables.
- `--kinds calls,imports,extends,implements,instantiates,references`: the default is `calls`.
- `--include <prefix>` (repeatable) and `--no-tests`: limit the graph to the architecture you're presenting.

For gh-aw's Go code at commit `99dfcb3`, this export gave 1,903 files and 11,226 edges in under a second.
Compared with the gopls graph behind `#feature-graph`, it found 98.8% of the gopls edges (recall), and 97.9%
of its own edges also appear in the gopls graph (precision). Record the CodeGraph version, the commit and
the command alongside the data, and report `coverage`.

## What the graph means, and what it misses

- Edges are resolved from syntax and names, not types. Dynamic dispatch, reflection, generated code and
  overloaded names can produce missing or extra edges. Call it a "static code graph", and check the edges
  a slide depends on with `lsp.md`.
- After many incremental syncs, the index can drift slightly from a full rebuild. Run `codegraph index`
  before taking a snapshot for a deck.
- Speed and accuracy figures published for CodeGraph and similar tools come from their maintainers or from
  competing vendors. None has been benchmarked independently. Measure the repository you're presenting, as
  the comparison above does.

## Other engines

The off-the-shelf engines also include [codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp)
(a single C binary, fastest on very large repositories), [Gortex](https://github.com/zzet/gortex)
(a Go binary that can add LSP-resolved edges) and [cymbal](https://github.com/1broseidon/cymbal) (a light
Go CLI). [GitNexus](https://github.com/abhigyanpatwari/GitNexus) has a noncommercial license, so don't use
it for work decks. CodeGraph is the default here because it is MIT-licensed, installs as a pinned npm
package, and has an open SQLite schema that the exporter reads. Before switching engines, measure index
time, update time, peak memory and edge agreement with LSP on the target repository.

## Safety

Indexing only parses files: it never runs the repository's code, scripts or toolchains. Some repositories
include a `codegraph.json`, and its `include` list can pull ignored paths into the index. Review that file
before indexing an untrusted repository.
