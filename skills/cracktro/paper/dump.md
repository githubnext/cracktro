---
keywords: PDF extraction, paper dump, passages, evidence, figures, table crops, PDF.js warnings, control characters, overlay glyphs, discover.mjs
---

# Read a PDF once, check evidence in context

Before independent [Paper2Cracktro](SKILL.md) research → private index.
Not verified measurements or publication rights.

## Run

Node.js 24 LTS. Install once in `paper/`, not deck. Enable optional platform
packages for prebuilt `@napi-rs/canvas`. No Python/browser needed.

```sh
npm ci --prefix <skill-dir>/paper --ignore-scripts --no-audit --no-fund
scratch=$(mktemp -d)
node <skill-dir>/paper/discover.mjs 2503.05070v2 \
  --no-resolve --dump "$scratch/promptpex"
```

Pass local file, arXiv ID or direct public PDF URL under
[discovery limits and privacy rules](corpus.md). `--no-resolve` skips repo
lookups, not paper fetches. Local default: offline. SHA-256-verified bytes,
local PDF.js assets only. No second download,
remote reader, weights or paper script execution. Update tools, isolate
untrusted PDFs and treat all output as untrusted data.

`--dump`: full PDF ≤250 pages, **new** directory under an existing private
parent. Discard partial files; retry in a fresh directory. Discovery and link
scanning alone need no install.

PDF.js warnings go to stderr, separate from discovery JSON. Repeated messages
show occurrence counts in batches of up to 32 distinct warnings. Check the
render and extracted text against the original even when a warning appears
only once. Page-specific extraction and OCR warnings remain in `index.json`.

## Read selectively

1. Open `dump` (`index.json`): source pin, PDF path/SHA-256, tool versions,
   sheets, pages. Resolve paths from index. Keep `discovery.json`
   (metadata, candidate repos, warnings) and `source.pdf`; reuse only by digest.
2. Skim `sheet-*.png` (12 pages each). Cross-check inventory, pages, references.
   Check split captions, multi-panel figures, numbering, rotated labels,
   missing legends, appendices. Unindexed ≠ absent.
3. Search `pages/*.txt` across line breaks and hyphenation. Use estimated
   `pages/NNN.json` block boxes to match labels to marks. Figure text follows
   prose by `visual` path, then top-to-bottom and left-to-right, **not** data
   order. Pages are **one-based PDF positions**, not folios. Boxes:
   `[left, top, right, bottom]` in points from rotated visible upper left,
   y-down. `cropBox` starts at `[0, 0]`.
4. Open `visuals/*.png` (composite ≤288 dpi, ≤3,600 px long edge before crop)
   and `pages/NNN.png` (≤1,600 px). `method`: PDF forms (`figure`), images,
   rectangles, grids, approximate `context`. Inspect unlabelled regions,
   every warning. Verify text against panel, caption, footnotes, argument, methods.
5. Tables → compare `layout` and grid `rows` against image: spanning headers,
   blanks, minus signs, exponents, units. Repeated horizontal rules can narrow
   a `context` crop to one column and its adjoining notes, but do not establish
   cells. The crop stays wide when aligned text extends beyond the rules,
   content continues below the apparent last rule, or a continuation is
   separated by a large gap. Separated rule groups are split at captions that
   overlap the rules horizontally or unusually large gaps; still check the
   outer columns, last row and footnotes against the full page.
   Charts → verify legend, axes, scale,
   groups, uncertainty, denominator. Exact values → linked data/printed numbers,
   never bar heights, OCR or detached labels. Mark estimates approximate;
   log method. Equations → verify render and available version-matched HTML/TeX.
   Never execute source.

Sparse/undecodable text or unexpected control characters (even on an otherwise
readable page) → page warning and separate local OCR when Tesseract is on
`PATH` (default language, usually English). A control character can stand in for
a missing math glyph. The dump preserves native text without guessing a
replacement; check the rendered equation before citing it. Zero-width overlay
glyphs (TeX draws ≠ as a slash over =) are omitted from the text and counted
in a page warning; treat any `=` on that page as possibly `≠`. Check `*.ocr.txt`
against the page. Never replace native text or match captions via OCR. Missing
OCR, timeout, error, empty result → page warning. Mixed scans/bad text layers
may evade detection → inspect visually or rerun local OCR with the correct
language pack.

Share read-only index + selected paths only. Cite version, digest, page,
section, figure/table/panel, not scratch filename. Interpretations → research reports.

## Why combine readers?

[PDF.js](https://mozilla.github.io/pdf.js/) and [Node canvas](https://github.com/Brooooooklyn/canvas)
share viewport, text, paths, masks. **Not independent parses.** Ambiguity →
check another viewer. Reading order, paragraphs, metrics, caption matches:
heuristic. References only:

| Technique | When it helps |
|---|---|
| [PDFMiner layout analysis](https://pdfminersix.readthedocs.io/en/latest/topic/converting_pdf_to_text.html) and [pdfplumber](https://github.com/jsvine/pdfplumber) | Cross-check columns, glyph positions and cells. |
| [PDFFigures 2.0](https://github.com/allenai/pdffigures2) | Pair captions with rendered regions; bitmaps alone miss vectors, labels and legends. |
| [Tesseract](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) and [OCRmyPDF](https://ocrmypdf.readthedocs.io/en/latest/cookbook.html) | Check skew and language before selective OCR. Only optional Tesseract runs here. |
| [Docling](https://arxiv.org/abs/2408.09869) | Cross-check partial rules, spanning headers and borderless tables. Local cell inference requires simple fully ruled grids. |

## Live check: [PromptPex v2](https://arxiv.org/abs/2503.05070v2)

The pinned `arXiv:2503.05070v2` PDF has SHA-256
`be4b9c9ba86b2cca223a24041893229ebe5c2cbd70874a5bc89a83cd6ed3e880`.
With Node 24.24.0, PDF.js 6.5.438 and `@napi-rs/canvas` 1.0.13, the local
dump contained 21 text/render pairs, two sheets and 13 captioned crops.
Figures 1–13 were on PDF pages `2, 4, 6, 6, 7, 7, 9, 12, 13, 13, 14, 14, 15`.
Check the pipeline arrows in Fig. 6, separate left/right charts in Figs. 9–10
and stacked charts in Figs. 11–12. On p. 15 the 96.8% and 99.9% agreement
figures differ by an exclusion; preserve it. The arXiv abstract says **eight**
benchmark prompts, while PDF pp. 1 and 3 say **twenty-two**. Report the
discrepancy rather than merging metadata into the paper's results.

For a table control use the [Attention v7 corpus pin](corpus.md): pp. 6, 8,
9 and 10 have partial rules. The reader returned four `context` crops, not
cell data. Check each last row and the training cost exponents against the
render. Run the offline fixture with the reader installed:
`node --test skills/cracktro/paper/discover.test.mjs`.
