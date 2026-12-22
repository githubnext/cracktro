# PDF exports and LinkedIn carousels

Use for a PDF of a Cracktro deck or a LinkedIn document carousel. Resolve the
layout and preview the deck as in `SKILL.md`; establish audience, slides,
destination and required format/accessibility. Reuse an existing deck when
suitable; new slide content follows normal authoring and content rules.

## What the exporter produces

- The Share dialog's PDF exporter makes one **static image page** per selected
  slide, in deck order: steps advanced, `still()` frame when supplied, one
  bookmark per page, PDF title from the HTML document title.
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

With JavaScript disabled, the deck shows the talk title and instructions
to enable JavaScript and reload instead of a loading animation. Without a
PDF, this landing page is the only content available. With a PDF, viewers
can open the static slides without enabling JavaScript.

### Optional PDF pre-generation

Run one of these commands from the consuming repository before publishing:

```sh
# Deck configured in .github/cracktro.md
node .agents/skills/cracktro/pdf.mjs

# Standalone deck
node .agents/skills/cracktro/pdf.mjs --dir path/to/deck
```

Adjust `.agents/skills/cracktro` if you installed the skill elsewhere.
If a standalone deck uses shared assets above
its parent directory, add `--serve path/to/site-root`. The CLI starts a
temporary local preview and uses the same **All slides** exporter as Share.
It needs Playwright and Chromium (or `CHROME_PATH` pointing to Chrome).
It writes `slides.pdf` beside the deck's `index.html`, replacing any previous
PDF only after a successful export. It leaves the HTML untouched. You can
also save a full-deck export there manually.

The preview and build show **View slides (PDF)** on the no-JavaScript
landing page only when that file is present. For a directly hosted source
deck, rerun `scaffold.mjs` after adding or removing the PDF. This also
upgrades the original scaffold notice, leaving custom notices alone.
Refresh the export when the slides change; the build does not generate it.

## Export

1. Open the local or published deck in a browser UI or automation that can
   receive downloads (WebMCP has no PDF export). Pick the theme (light for
   carousels, below) and check slides and assets load.
2. Press **S** (Share) → **PDF**. Upper **Slides** selector: **All slides**, a
   **Tour**, or **This view** when a custom view is active.
3. Lower **Slides** picker narrows the selection. Clear any filter before
   **None**/**All** (they affect only matching slides otherwise); tick slides
   or use **Current**. Confirm the count. Changing the upper selector or
   reopening resets the selection.
4. **Download PDF**; wait for the completion message and the actual download
   (closing the dialog cancels). Save at the requested destination; don't
   commit it unless asked.

- The picker never reorders. For a reusable subset: **G** → **Design a view**
  → select slides/bands → **Apply view** → export **This view**. An example in
  a custom view needs its parent pattern slide.
- Never reorder the source deck just for an export; explain the limitation or
  author a suitable deck if in scope.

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

- Open the PDF: check page count, order and file size against the request;
  inspect every page for complete final frames, legibility, missing assets,
  clipping, contrast and attribution. Carousel: also at phone size. Print:
  orientation and fit in print preview.
- Filename, PDF title and bookmarks must not leak unintended information.
- `pdfinfo` (if installed) reports pages and size but never replaces visual
  inspection. File size without packages:

  ```bash
  node -p 'require("node:fs").statSync(process.argv[1]).size' "<file.pdf>"
  ```

- Incomplete frame: fix the slide's final state (deterministic `still()`,
  `mechanics-lifecycle.md`), re-export, re-inspect.
- If export reports **the slide picture did not load**, retry **Download PDF**
  without reloading the deck. If it repeats, use **Current** on the named slide
  to isolate the failure.
- On browser, download, asset or canvas failure, report the error and slide;
  never present a partial or unverified file as complete. Give the actual file
  location and any accessibility or format limitation.
