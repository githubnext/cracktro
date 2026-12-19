# qmd: hybrid search over large codebases

[qmd](https://github.com/tobi/qmd) is local search (SQLite BM25 + vector
embeddings, reranked by small local GGUF models). Use it to *discover* where a
concept lives in a codebase too large to read, then LSP (`lsp.md`) for exact
definitions, references and callers of what it surfaced.

Recipes are checked against qmd 2.9.0; otherwise see `qmd --help` or
`qmd skills get qmd --full`.

## Install

Needs Node.js 22+ (or Bun). On macOS also `brew install sqlite`.

```bash
npm install -g @tobilu/qmd@2.9.0
qmd --version
```

The first `embed`/`vsearch`/`query` downloads ~2.3 GB of models to
`~/.cache/qmd/models/` (`search`/BM25 needs none). Require ≥3 GB free; if
less, stop and tell the user:

```bash
mkdir -p ~/.cache/qmd && df -Pk ~/.cache/qmd | awk 'NR==2 { gb = $4 / 1048576; printf "%.1f GB free\n", gb; exit (gb < 3) }' \
  && qmd pull
```

## Index a codebase

Use a named `--index` per repository (in `~/.cache/qmd/`) so nothing is
written to the checkout. `--mask` globs; braces or commas form a union. A
context line is returned with every hit.

```bash
cd "$REPO_DIR"
IDX="--index $(basename "$PWD")"
qmd $IDX collection add src  --name code --mask "**/*.{ts,tsx,js,mjs,py,go,rs}"
qmd $IDX collection add docs --name docs --mask "**/*.md"
qmd $IDX context add qmd://code "Server and CLI source"
qmd $IDX embed --chunk-strategy auto   # AST chunks for code files
qmd $IDX status                        # files, vectors, pending
```

After code changes, refresh with `qmd $IDX update && qmd $IDX embed`.

## Query

| Mode | Command | Use for |
|---|---|---|
| Keyword (BM25, no model) | `qmd $IDX search "retryPolicy" -c code` | Exact identifiers, error strings. Fast. |
| Vector | `qmd $IDX vsearch "back off after failed requests" -c code` | Concepts named differently in code. |
| Hybrid (recommended) | `qmd $IDX query "how are failed requests retried" -c code` | Expansion + BM25 + vector + rerank. |
| Hybrid, typed | ``qmd $IDX query $'lex: "new Worker"\nvec: run layout off the main thread'`` | Pin an exact term and a meaning together. |

Useful flags: `-n 10`, `--format files|json` (paths and scores for scripts),
`--full-path`, `--line-numbers`, `--min-score 0.4`, and `--no-rerank` for a much
faster CPU run. Open a hit with `qmd $IDX get qmd://code/path/file.ts:120:40`
(from line 120, 40 lines).

## With LSP

1. `qmd query` for candidate files and lines.
2. LSP (`lsp.md`) on those symbols.
3. Cite file and line from source, not a snippet; scores are relevance, not
   evidence.

For callers, impact or a whole-repository graph without language servers, see `codegraph.md`.
