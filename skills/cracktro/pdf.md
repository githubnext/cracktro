---
keywords: PDF export, LinkedIn carousel, print, static document, JavaScript disabled, PixCut S1, transparent PNG, sticker sheet, BrenCut, spread export
---

# PDF exports and LinkedIn carousels

Resolve layout and preview per `SKILL.md`. Confirm audience, slide selection,
destination, format and accessibility requirements. Reuse suitable decks.

## What the exporter produces

- By default the Share dialog's PDF exporter makes one **static image page** per selected
  slide, in deck order: steps advanced, `still()` frame when supplied, one
  bookmark per page, PDF title from the HTML document title. Checkboxes and
  radio buttons show their state at capture time, not their initial defaults.
- The [bibliography](bibliography.md) is laid out like a paper's reference
  section: white pages, serif type, hanging reference numbers, and numbered
  continuation pages. Entries keep their deck citation numbers and flow across
  as many pages as needed at the deck's aspect ratio. The exporter includes
  citations from the selected slides, appending a reference section if no
  bibliography slide is selected. If none of the selected slides cites a work,
  a selected bibliography slide shows the full index. Check the resulting page
  count before publishing a carousel.
- The Ontology slide exports the first page of the unfiltered concept graph as
  a static overview. Filters, zoom, and concept inspection remain in the web deck.
- A [checkpoint](checkpoints.md) slide exports its round's questions and options as
  a worksheet; answering remains in the web deck.
- Default 1920 × 1080 stage → 16:9 JPEG pages at 960 × 540 pt; other stage
  sizes export at their aspect ratio. No page-layout or portrait control.
- Rasterized: no selectable/searchable text, live links, tags or reading
  order. No animation, audio, narration, notes or captions; video, iframes and
  interactive overlays are unreliable. Serve the local deck over HTTP so the
  exporter can embed [manifest images](image-assets.md); a failed fetch for
  `CracktroDeck.image` stops export. Inspect the crop and the “Made by AI”
  disclosure on every generated or AI-edited image. Other unfetchable images
  and custom fonts can silently fall back or vanish.
- Share and the CLI render with the deck's variable web fonts and embed the
  configured **Mona Sans** and **Monaspace Neon** fonts once per PDF as
  TrueType resources. Their static regular versions are named Cracktro Sans
  and Cracktro Mono to respect the reserved font names. Pages remain images;
  the resources do not add a text layer. Keep `fonts/*.pdf.json` beside the
  web fonts. If an asset is missing, refresh the deck with `scaffold.mjs`
  and serve it over HTTP before retrying. Maintainers can regenerate the
  resources with `python3 skills/cracktro/refresh/pdf-fonts.py` (fontTools
  and Brotli) after changing the bundled fonts.
- Provide an accessible HTML/text alternative (slide text, meaningful image
  descriptions, sources); it does not make the PDF accessible. If a tagged or
  searchable PDF is required and no verified accessible-PDF workflow exists,
  report it as blocked.
- Browser Print / Save as PDF (Ctrl/Cmd+P) prints only the **current slide**
  at its current step on one stage-sized page (1440 × 810 pt by default),
  vector text, no chrome, current scheme. Use the Share exporter for decks.
  Reading mode prints at the browser's paper size. macOS Preview may draw
  large blurred `box-shadow`s as hard boxes (Chrome's viewer doesn't).

## Viewing without JavaScript

No JS: title and reload instructions replace loader. Static slides require PDF.

### Optional PDF pre-generation

Run one of these commands from the consuming repository before publishing:

```sh
# Deck configured in .github/cracktro.md
node .agents/skills/cracktro/pdf.mjs

# Standalone deck
node .agents/skills/cracktro/pdf.mjs --dir path/to/deck

# Alternative exports from the same story
node .agents/skills/cracktro/pdf.mjs --format spreads
node .agents/skills/cracktro/pdf.mjs --format camera
node .agents/skills/cracktro/pdf.mjs --format reading
```

- Use actual skill path. Shared assets above parent? Add `--serve path/to/site-root`.
- CLI: temporary preview, Share **All slides** exporter. Requires Playwright and Chromium
  or `CHROME_PATH` pointing to Chrome. Replaces only the selected output beside
  `index.html` on success. Manual full-deck export also works.
- **View slides (PDF)** appears only with file present. Direct source hosting:
  rerun `scaffold.mjs` after adding/removing PDF. Updates original notice, preserves custom notices.
- Slide edits: re-export. Build never generates PDF.

## Export

1. Use download-capable browser/automation, not WebMCP. Pick theme (light for carousels).
   Verify slides and assets.
2. **S** (Share) → **PDF**. Upper **Slides**: **All slides**, **Tour** or active **This view**.
3. Lower picker: clear filters before **None**/**All** (matches only). Select slides
   or **Current**. Check count. Upper selector changes or reopening reset selection.
4. Choose **Format**, then **Download PDF** or **Download HTML**. Wait for confirmation and file. Closing cancels.
   Save at requested destination. Commit only if asked.

| Format | CLI output | Contents |
|---|---|---|
| Conventional slides (default) | `slides.pdf` | Final slide builds regardless of viewer layout. |
| Graphic novel spreads | `spreads.pdf` | One two-page [illustrated spread](mechanics-spatial.md#design-a-spread) per PDF page. Long bands split at the same scene boundaries as the viewer, without playing the slides. |
| Spatial camera views | `camera.pdf` | Authored build shots and each final view, with illustrated neighbors. |
| Static reading document | `reading.html` | Script-free headings, summaries, reading blocks, authored steps, captions and sources. Check for missing reading equivalents. |

- The picker never reorders. For a reusable subset: **G** → **Design a view**
  → select slides/bands → **Apply view** → export **This view**. An example in
  a custom view needs its parent pattern slide.
- Never reorder the source deck just for an export; explain the limitation or
  author a suitable deck if in scope.

## PixCut S1 sticker sheet

1. Open **S** (Share) → **Stickers** → **Download PNG**. The transparent
   1200 × 2100 image fits 4 × 7 inch paper at 300 pixels per inch. It already
   contains six copies of the [deck's artwork](default-deck-theme.md#logo-sticker).
2. Open [BrenCut](https://brencut.brennan.computer/) and drag the PNG onto
   the sheet. Press **1** for actual size. Don't duplicate or crop the sheet.
3. Enable **show cut line** and leave **also cut inner holes** off. Check
   that the transparent gaps produce six separate outlines before printing.

## LinkedIn document carousel

- Curate a self-contained story in deck order: clear topic/promise first, one
  point per page, useful takeaway last. ~6–12 pages is a starting point, not a
  rule; don't pad.
- Every final frame must stand alone: essential context, labelled charts and
  units, needed sources. No reliance on narration, reveals, tiny footnotes or
  slide links. Check contrast at phone width.
- Prefer light mode. The PDF captures the scheme on screen. `scheme: "auto"`:
  **G** → **Light mode** switch (automation: emulate
  `prefers-color-scheme: light`, e.g. Playwright `colorScheme: "light"`).
  `scheme: "light"`: already light. `scheme: "dark"`: choose a skin with
  `scheme: "light"` if offered, else export dark and tell the user. Check
  slides whose own colours lose contrast in derived light mode (`theme.md`).
- Output is landscape, not 4:5 portrait. Never relabel or stretch it; use a
  supported portrait workflow or report the limitation.
- [LinkedIn's document-post limits](https://www.linkedin.com/help/linkedin/answer/a523062/)
  (currently ≤300 pages, ≤100 MB, title required): recheck before delivery and
  stay well below. The exporter only warns after download.
- Posted documents are downloadable and uneditable: review for private content
  and get the user's approval before publishing. Manual post: **Start a post →
  More → Add a document**, add title and post text, review. Put the accessible
  alternative in the post text or an accessible link.

## Verify and deliver

- Check count, order, size. Inspect every page: final frame, legibility, assets,
  clipping, contrast, attribution. Carousel: phone size too. Print preview: orientation, fit.
- Check filename, PDF title and bookmarks for leaks.
- `pdfinfo`: pages and size only. Still inspect visually. Dependency-free size:

  ```bash
  node -p 'require("node:fs").statSync(process.argv[1]).size' "<file.pdf>"
  ```

- Incomplete frame: fix deterministic `still()` (`mechanics-lifecycle.md`), re-export, inspect.
- **The slide picture did not load**: retry **Download PDF** without reload.
  Repeated failure: isolate named slide via **Current**.
- Failure: report slide and error. Partial/unverified means incomplete.
  Give actual path, accessibility and format limits.
