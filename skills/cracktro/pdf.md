# PDF exports and LinkedIn carousels

Use this guide when asked to create a PDF of a Cracktro deck or a LinkedIn
document carousel. First resolve the host layout and preview the deck as in
`SKILL.md`. Identify the audience, intended slides, destination and any
required page format or accessibility. Reuse an existing deck when suitable;
if new or changed slide content is needed, follow the normal deck-authoring
and content rules rather than inventing claims or changing unrelated slides.

## What the exporter produces

The Share dialog's PDF exporter makes one **static image page** per selected
slide, in deck order. It advances the slide's steps, uses its `still()` frame
when supplied, adds a bookmark for each slide, and takes the PDF title from
the deck's HTML document title. The default 1920 × 1080 stage produces 16:9
JPEG pages at 960 × 540 PDF points. A deck configured with different stage
dimensions exports at that stage's aspect ratio; there is no separate PDF
page-layout or portrait-carousel control.

The page content is rasterized: text is not selectable or searchable, links
are not interactive, and the PDF has no semantic text, tags or reading order.
Animation, audio, narration, speaker notes and captions are not included
automatically. Video, iframes and interactive overlays cannot be relied on in
the static page. Inspect the result even when the download succeeds: fonts or
images that cannot be fetched can fall back or disappear.

Provide an equivalent accessible HTML or text alternative containing the
slide text, meaningful image descriptions and sources, as appropriate for the
audience and destination. This companion does not make the PDF itself
accessible. If a tagged, searchable or otherwise accessible PDF is required,
use a separately supported and verified accessible-PDF workflow; if none is
available, report the requirement as blocked rather than claiming this export
meets it.

The browser's own Print / Save as PDF (Ctrl/Cmd+P) on the stage prints only
the **current slide** on one stage-sized page (1440 × 810 points for the
default stage), unscaled, without the deck chrome and in the scheme shown on
screen. That page keeps the browser's vector text, but the current step is
whatever is on screen and the other slides are not included; use the Share
exporter for a deck PDF. Reading mode prints with the browser's own paper
size. macOS Preview can draw large blurred `box-shadow`s in such a page as
hard boxes; Chrome's PDF viewer renders them as on screen.

## Export

1. Open the host's local or published deck in a browser. Choose the desired
   theme (light mode for a LinkedIn carousel; see below) and check that its
   slides and assets load. Use a browser UI or
   browser automation that can receive downloads; WebMCP does not expose
   PDF export.
2. Press **S** or use the Share control, then choose **PDF**. In the upper
   **Slides** selector choose **All slides**, an available **Tour**, or
   **This view** when a custom view is active.
3. Expand the lower **Slides** picker to narrow the selection. Clear any
   filter before using **None** or **All** on the entire list; those buttons
   otherwise affect only matching slides. Tick individual slides or use
   **Current** to select only the current slide when it belongs to the chosen
   scope. Confirm the count. Changing the upper selector or reopening the
   dialog resets the selection.
4. Click **Download PDF** and wait for the completion message and the actual
   browser download. Closing the dialog cancels an in-progress export.
   Preserve the file at the requested destination; follow the host's rules
   for generated artifacts and do not commit it unless requested.

The picker does not reorder pages. For a reusable subset, open the slide map
with **G**, choose **Design a view**, select slides or bands and **Apply
view**, then export **This view**. An example in a custom view needs its
parent pattern slide. If the requested order differs from deck order, do not
silently reorder the source deck just to make the export; explain the
limitation or author a suitable deck when that is in scope.

## LinkedIn document carousel

- Curate a self-contained story in the existing deck order. Give the first
  page a clear topic or promise, develop one main point at a time, and end
  with a useful takeaway or next step. A focused selection of roughly 6–12
  pages is a starting point, not a platform requirement; do not pad it.
- Make every final frame understandable without a presenter: define essential
  context, label charts and units, and include necessary sources or
  attribution. Do not rely on narration, reveals, tiny footnotes or clickable
  slide links. Check text and visual contrast at phone-sized viewing width.
- Prefer light mode for carousel pages: they sit in a mostly light feed and
  stay legible on small screens. The PDF captures the scheme shown when you
  export. In a `scheme: "auto"` deck, open the slide map with **G** and use
  its **Light mode** switch (or, in browser automation, emulate
  `prefers-color-scheme: light`, e.g. Playwright `colorScheme: "light"`)
  before exporting. A `scheme: "light"` deck is already light. A
  `scheme: "dark"` deck has no light mode unless it offers a skin with
  `scheme: "light"`; choose that skin if present, otherwise export dark and
  tell the user. Inspect light pages for slides whose own colours lose
  contrast in derived light mode (`theme.md`).
- The default export is landscape, not a 4:5 portrait template. If a specific
  portrait layout is required, use a suitable separately supported authoring
  workflow or report the limitation; do not relabel or stretch the landscape
  pages as portrait.
- [LinkedIn's document-post instructions](https://www.linkedin.com/help/linkedin/answer/a523062/)
  currently specify at most 300 pages and 100 MB, and require a document
  title. Check the current limits before delivery and keep the file comfortably
  below them. The exporter warns after download if its own size or page limit
  is exceeded; it does not prevent the download.
- A document post is downloadable by its audience, and the document cannot
  be edited after posting. Review for private content and obtain the user's
  approval before publishing. To post manually, use **Start a post → More →
  Add a document**, choose the verified PDF, add a document title and post
  text, and review before posting. Include the complete accessible alternative
  in the accompanying text or through an appropriate accessible link.

## Verify and deliver

Open the downloaded PDF in a viewer. Check its actual page count, order and
file size against the request, then inspect every page for complete final
frames, legible text, missing assets, clipping, contrast and accurate
attribution. For a carousel, also inspect at phone size; for print, check
orientation and fit in print preview. Confirm the filename, PDF title and
bookmarks do not reveal unintended information. A PDF viewer or, when already
installed, `pdfinfo` can report page count and size; neither replaces visual
inspection. Node can report the file size in bytes without extra packages:

```bash
node -p 'require("node:fs").statSync(process.argv[1]).size' "<file.pdf>"
```

If a frame is incomplete, fix the slide's final state, including a
deterministic `still()` where needed (`mechanics.md`), then re-export and
inspect again. On a browser, download, asset or canvas failure, report the
error and affected slide instead of presenting a partial or unverified file
as complete. Give the user the actual file location and any relevant
accessibility or format limitation.
