---
keywords: qmd, hybrid search, codebase indexing, semantic search, LSP
---

# qmd: hybrid search over large codebases

Discover via local [qmd](https://github.com/tobi/qmd) (SQLite BM25 + vectors, GGUF reranking). Verify via LSP.

Tested 2.9.0. Other versions → `qmd --help` or `qmd skills get qmd --full`.

## Install

Require Node.js 22+ or Bun. macOS → `brew install sqlite`.

```bash
npm install -g @tobilu/qmd@2.9.0
qmd --version
```

First `embed`/`vsearch`/`query` → ~2.3 GB models in `~/.cache/qmd/models/`.
`search`/BM25 needs none. <3 GB free → stop and notify user:

```bash
mkdir -p ~/.cache/qmd && df -Pk ~/.cache/qmd | awk 'NR==2 { gb = $4 / 1048576; printf "%.1f GB free\n", gb; exit (gb < 3) }' \
  && qmd pull
```

## Index a codebase

Name each repo's `--index` outside the checkout (`~/.cache/qmd/`).
Union `--mask` globs with braces or commas. Hits include context.

```bash
cd "$REPO_DIR"
IDX="--index $(basename "$PWD")"
qmd $IDX collection add src  --name code --mask "**/*.{ts,tsx,js,mjs,py,go,rs}"
qmd $IDX collection add docs --name docs --mask "**/*.md"
qmd $IDX context add qmd://code "Server and CLI source"
qmd $IDX embed --chunk-strategy auto   # AST chunks for code files
qmd $IDX status                        # files, vectors, pending
```

Code changed → `qmd $IDX update && qmd $IDX embed`.

## Query

| Mode | Command | Use for |
|---|---|---|
| Keyword (BM25, no model) | `qmd $IDX search "retryPolicy" -c code` | Exact identifiers, error strings. Fast. |
| Vector | `qmd $IDX vsearch "back off after failed requests" -c code` | Concepts named differently in code. |
| Hybrid (recommended) | `qmd $IDX query "how are failed requests retried" -c code` | Expansion + BM25 + vector + rerank. |
| Hybrid, typed | ``qmd $IDX query $'lex: "new Worker"\nvec: run layout off the main thread'`` | Pin an exact term and a meaning together. |

Flags: `-n 10`, `--format files|json` (paths/scores), `--full-path`, `--line-numbers`,
`--min-score 0.4`, `--no-rerank` (faster CPU).
Read 40 lines from 120: `qmd $IDX get qmd://code/path/file.ts:120:40`.

## With LSP

1. `qmd query` for candidate files and lines.
2. Verify definitions, references and callers via `lsp.md`.
3. Cite source file:line, never snippet. Relevance ≠ evidence.

No server → `codegraph.md` for callers, impact, repo graph.
