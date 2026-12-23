# Cracktro guide search experiment

Use [QMD over stdio](../skills/cracktro/qmd.md#cracktro-guide-index) for repeated
guide discovery, not as a mandatory preload. Use direct reads for known paths
and `rg` for a one-off literal. No vector models or inference were used.

Linux, Node 26.13.1, QMD 2.9.0, revision `b918401` before documentation edits.
Indexing 227 Markdown files took 0.57 s. MCP initialization through `tools/list`
took 0.26–0.30 s; its raw tool list cost 2,846 tokens if included in full.

| Method | Median / p95 ms | Mean result tokens | Guide found | Answer in matching excerpt |
|---|---:|---:|---:|---:|
| QMD CLI JSON, raw keywords, 3 | 135 / 148 | 433 | 4/6 | 4/6 |
| QMD MCP, raw keywords, 3 | 3.5 / 13.6 | 467 | 4/6 | 4/6 |
| QMD MCP, selective quotes, 1 | 2.3 / 4.4 | 190 | 4/6 | 3/6 |
| QMD MCP, selective quotes, 2 | 2.6 / 7.2 | 290 | 6/6 | 5/6 |
| QMD MCP, selective quotes, 3 | 2.5 / 7.5 | 343 | 6/6 | 5/6 |
| ripgrep, ordered terms on one line | 12.1 / 22.2 | 386 | 6/6 | 6/6 |

## Replay

Use the linked mask, CLI and MCP arguments, varying result limit and quoting.
Run each row sequentially five times through these eight queries. Keep one
stdio process open per MCP run; time request through parsed response. For CLI
and ripgrep include process startup. For `rg --sort path -in -C2`, restrict
to the same files and replace spaces with `.*`; retain all matches.

| Query (remove quotes for raw runs) | Expected guide | Required substring |
|---|---|---|
| `"wrong typed codes"` | room-security.md | 100 wrong |
| `stale missing orphan clips` | voice.md | exits 1 |
| `"viewing without JavaScript"` | pdf.md | Static slides require PDF |
| `"generative fill"` | image-assets.md | Made by AI |
| `SplineBundling` | msagl/references/edge-routing.md | merge parallel paths |
| `input coalesce triggers` | simulator-slides.md | never coalesced |
| `how do I stop people guessing the room password` | room-security.md | 100 wrong |
| `what if visitors disable scripts` | pdf.md | Static slides require PDF |

Latency includes all 40 calls per row. **Both paraphrases missed everywhere**;
quality and token columns cover the six targeted queries only. Count stdout
or the serialized MCP result (text and structured content) with `o200k_base`
using `js-tiktoken` 1.0.21. The six full reference guides averaged 1,597 tokens.
This measures retrieval payload, not billed usage, follow-up reads or agent
answer quality. With two results the image search found the file but showed
its introduction, not the disclosure rule. Quotes were tuned on this small
sample, not a held-out benchmark.
