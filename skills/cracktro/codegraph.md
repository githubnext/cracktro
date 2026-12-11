# CodeGraph: off-the-shelf code graph

Load when story needs repo code graph fast: no language server, many languages, or graph questions (who
calls X, what breaks if X changes, which tests diff hits, import cycles). [CodeGraph](https://github.com/colbymchenry/codegraph)
= tree-sitter parse (~35 languages) + resolved calls, imports, inheritance, stored in local SQLite.

| Tool | Answers | Trust |
|---|---|---|
| `qmd.md` | Where concept lives | Relevance, not evidence |
| CodeGraph | Whole graph in seconds: callers, callees, impact, affected tests, cycles | Parser-resolved, not compiler-exact |
| `lsp.md` | Exact definition, references, calls of one symbol | Compiler-resolved |

Flow: index with CodeGraph, verify edges a slide claims with LSP. Checked on 1.6.7; rest: `codegraph help <command>`.

## Install (pinned, no agent wiring)

Needs Node.js. Tools folder outside checkout:

```bash
export CODEGRAPH_TELEMETRY=0 CODEGRAPH_NO_DAEMON=1   # no telemetry, no background watcher
npm i --prefix "$TOOLS/codegraph" @colbymchenry/codegraph@1.6.7
export PATH="$TOOLS/codegraph/node_modules/.bin:$PATH"
codegraph --version
```

Never run `codegraph install`, bare `codegraph` or `npx @colbymchenry/codegraph`: they write MCP config and
sections into user's agent instruction files. Skip `curl ... | sh` installer: unpinned.

## Index

```bash
cd "$REPO_DIR"
codegraph init --yes --local-only   # builds .codegraph/, gitignores itself; checkout stays clean
codegraph status                    # files, nodes, edges by kind, languages
```

- Code changed: `codegraph sync`. CodeGraph upgraded: `codegraph index`.
- Skips `.gitignore`d, dependency and build folders. Committed bundles or vendored code leak into `explore`;
  exclude in repo-root `codegraph.json`: `{ "exclude": ["docs/public/**"] }`.
- Remove: `codegraph uninit --force`.
- Cost, github/gh-aw on M-series Mac: 7,819 files, 23 s, 109K nodes, 365K edges, 540 MB DB, ~4.4 GB peak
  RAM. Bigger repo: check free RAM and disk first.

## Query

| Question | Command |
|---|---|
| How feature works (source + call paths) | `codegraph explore "how does compile write the lock file"` |
| Find symbol | `codegraph query CompileWorkflows --kind function` |
| Callers / callees | `codegraph callers compileWorkflowFile`, `codegraph callees CompileWorkflowData` |
| Blast radius | `codegraph impact generateYAML --depth 2` |
| Implementations | `codegraph implementations CodingAgentEngine` |
| Tests a diff hits | `git diff --name-only main \| codegraph affected --stdin --quiet` |
| Import cycles | `codegraph cycles` (exit 1 when any) |
| One symbol: source + callers | `codegraph node compileWorkflowFile` |

`--json` for scripts, `--limit N` for long lists. Ambiguous name: all matches printed; pick by file and
line. `explore` = reading list; quote slide code from file itself.

## Graph for `graph.md`

`graph/codegraph-export.mjs` reads index read-only, writes same `{ directed, nodes, edges, callSites,
coverage }` as `lsp/lsp.mjs graph`. Then follow `lsp.md` §Build a code graph: groups, `icon`/`group`
traits, precomputed layout, tours.

```bash
node <skill-dir>/graph/codegraph-export.mjs "$REPO_DIR" --level file --include pkg/ --include cmd/ --no-tests --out graph.json
```

- `--level file|symbol`; `symbol` keeps callable-to-callable edges only.
- `--kinds calls,imports,extends,implements,instantiates,references`; default `calls`.
- `--include <prefix>` (repeat), `--no-tests`: scope to architecture shown.

gh-aw Go @ `99dfcb3`: 1,903 files, 11,226 edges, <1 s. Vs gopls graph behind `#feature-graph`: recall
98.8%, precision 97.9%. Keep CodeGraph version, commit, command with data; report `coverage`.

## Limits

- Edges from syntax and names, not types: dynamic dispatch, reflection, generated code, overloaded names
  → missing or extra edges. Say "static code graph"; verify slide-critical edges with `lsp.md`.
- Many incremental syncs drift from full rebuild. Run `codegraph index` before deck snapshot.
- Published speed and accuracy numbers: maintainer-reported, not independent. Measure target repo.
