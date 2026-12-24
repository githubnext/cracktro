---
keywords: CodeGraph, indexing, code search, symbols, dependencies, call graph
---

# CodeGraph: off-the-shelf code graph

[CodeGraph](https://github.com/colbymchenry/codegraph): tree-sitter → local SQLite (~35 languages; calls, imports, inheritance).

| Tool | Answers | Trust |
|---|---|---|
| `qmd.md` | Where concept lives | Relevance, not evidence |
| CodeGraph | Whole graph in seconds: callers, callees, impact, affected tests, cycles | Parser-resolved, not compiler-exact |
| `lsp.md` | Exact definition, references, calls of one symbol | Compiler-resolved |

Verify slide claims with LSP. Checked on 1.6.7; see `codegraph help <command>`.

## Install (attested release, 3-day cooldown, no agent wiring)

Newest release at least 3 days old; standalone tarball (bundles Node). Tools folder outside checkout:

```bash
export CODEGRAPH_TELEMETRY=0 CODEGRAPH_NO_DAEMON=1   # no telemetry, no background watcher
REPO=colbymchenry/codegraph
CUTOFF=$(date -u -v-3d +%FT%TZ 2>/dev/null || date -u -d '3 days ago' +%FT%TZ)
TAG=$(gh release list -R $REPO --exclude-drafts --exclude-pre-releases --limit 20 --json tagName,publishedAt \
  --jq "[.[] | select(.publishedAt < \"$CUTOFF\")][0].tagName")
OS=$(uname -s | tr A-Z a-z); ARCH=$(uname -m | sed 's/x86_64/x64/;s/aarch64/arm64/')
ASSET=codegraph-$OS-$ARCH.tar.gz
mkdir -p "$TOOLS/codegraph" && cd "$TOOLS/codegraph"
gh release download "$TAG" -R $REPO -p "$ASSET" --clobber
gh attestation verify "$ASSET" -R $REPO   # fails: stop, do not extract
tar xzf "$ASSET" && export PATH="$PWD/codegraph-$OS-$ARCH/bin:$PATH"
codegraph --version
```

- Attestation signer: `colbymchenry/codegraph/.github/workflows/release.yml`. Other signer: stop.
- Windows: `codegraph-win32-<arch>.zip`, same verify.
- Never run `codegraph install`, bare `codegraph`, `npx @colbymchenry/codegraph` or `curl ... | sh`:
  MCP/agent file writes or unverified installs.

## Index

```bash
cd "$REPO_DIR"
codegraph init --yes --local-only   # builds .codegraph/, gitignores itself; checkout stays clean
codegraph status                    # files, nodes, edges by kind, languages
```

- Code changed: `codegraph sync`. CodeGraph upgraded: `codegraph index`.
- Ignores `.gitignore`d paths, dependencies, builds. Exclude tracked bundles/vendors from `explore`
  via root `codegraph.json`: `{ "exclude": ["docs/public/**"] }`.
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

Scripts → `--json`; long lists → `--limit N`. Disambiguate by file:line.
Quote source, never `explore` snippets.

## Graph for `graph.md`

Read-only `graph/codegraph-export.mjs` → `lsp/lsp.mjs graph` shape `{ directed, nodes, edges, callSites,
coverage }`. Follow [lsp.md](lsp.md#build-a-code-graph): `icon`/`group`, precompute layout, tour.

```bash
node <skill-dir>/graph/codegraph-export.mjs "$REPO_DIR" --level file --include pkg/ --include cmd/ --no-tests --out graph.json
```

- `--level file|symbol`; `symbol` keeps callable-to-callable edges only.
- `--kinds calls,imports,extends,implements,instantiates,references`; default `calls`.
- `--include <prefix>` (repeat), `--no-tests`: scope to architecture shown.

gh-aw Go @ `99dfcb3`: 1,903 files, 11,226 edges, <1 s. Vs gopls graph behind `#feature-graph`: recall
98.8%, precision 97.9%. Keep CodeGraph version, commit, command with data; report `coverage`.

## Limits

- Label "static code graph". Dynamic dispatch, reflection, generated code, overloads → missing/extra
  syntax-based edges. Verify critical edges via `lsp.md`.
- Prevent sync drift: `codegraph index` before snapshot.
- Measure target repo; published speed/accuracy maintainer-reported only.
