# qmd: hybrid search over large codebases

[qmd](https://github.com/tobi/qmd) is a local search engine: SQLite BM25 full
text plus vector embeddings, fused and reranked by small local GGUF models. Use
it to *discover* where a concept lives in a codebase too large to read. It
complements a language server (`lsp.md`): qmd answers "where is retry handled?"
by meaning; LSP then gives exact definitions, references and call graphs for the
symbols qmd surfaced. Use both when analyzing a large codebase.

Recipes below were checked against qmd 2.9.0. For anything else, run
`qmd --help` or `qmd skills get qmd --full` (version-matched agent notes).

## Install

Needs Node.js 22+ (or Bun). On macOS also `brew install sqlite`.

```bash
npm install -g @tobilu/qmd@2.9.0
qmd --version
```

The first `embed`/`vsearch`/`query` downloads three models to
`~/.cache/qmd/models/`: embeddings about 330 MB, reranker about 640 MB, and query
expansion about 1.3 GB, for about 2.3 GB in total. Before downloading, check
for at least 3 GB free, and stop and tell the user if there is less:

```bash
mkdir -p ~/.cache/qmd && df -Pk ~/.cache/qmd | awk 'NR==2 { gb = $4 / 1048576; printf "%.1f GB free\n", gb; exit (gb < 3) }' \
  && qmd pull
```

`search` (BM25) needs no model.

## Index a codebase

Use a named index per repository (`--index`, stored in `~/.cache/qmd/`) so
nothing is written to the checkout. `--mask` takes globs; braces or commas form
a union. Add a context line: it is returned with every hit.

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

1. `qmd query` to find candidate files and lines for a behaviour.
2. LSP (`lsp.md`) on those symbols for definitions, references and callers.
3. Cite the file and line from source, not a search snippet; scores are
   relevance, not evidence.

For callers, impact or a whole-repository graph without language servers, see `codegraph.md`.
