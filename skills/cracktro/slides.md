---
keywords: slide list, slides.md, split-slides, captions, captions.json, stable ids, reading order, validate-sources, Preview field
---

# Cracktro slide list

Edit [layout `slides`](setup.md), not this guide. Reading order.
Use stable Id, heading or CSS prefix. Link `#<id>`, never number.
Legacy `#N` resolves by position, rewrites to `#<id>`.

## One file per slide

Host root: `node <skill-dir>/split-slides.mjs` (optional `--slides path/to/talk.md`).
Preserves preamble, creates ordered index. One sibling `slides/<id>.md` per slide,
including generated band headers:

```markdown
<!-- cracktro:slides -->
- [title](slides/title.md)
- [your-story](slides/your-story.md)
- [first-idea](slides/first-idea.md)
```

Start each file with its matching `###` heading and use the fields below.
Run `scaffold.mjs --validate-sources` after editing to check field syntax
before updating generated metadata. In particular, `#### Reading` accepts a
JSON array of blocks or `deck`, not plain Markdown.
Edit only that file for content changes. To reorder, move links, not files;
to add or remove, change both the link and its file. Only listed files load.
Keep the marker and exact link syntax. Don't mix links and inline sections.
Commit the index and files together; the layout's `slides` path stays the same.

The splitter validates the list before conversion, refuses to overwrite existing
slide files and can be rerun. Unsplit lists still work. Host integrations should
use `loadSlides(file)` rather than passing the index text to `parseSlides`.
For a combined Markdown string use `readSlidesMarkdown(file)` from `build/slides.js`.

## Format

Each slide is one `###` section titled `<Heading> {#<id>}`, followed by `####` fields in this order; nothing else follows the first slide:

```markdown
### Safety and control {#safety-and-control}

#### Notes

illustrative

#### Summary

One public sentence.

#### Keywords

sandbox, firewall, read-only token

#### Captions

- First speaker's turn.
- Second speaker's turn.

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: accumulation
techniques: unit-chart, small-multiples
composition: sequential
animation: progressive-reveal

#### Preview

{"motif":"split","headline":"Which requests get through?"}

#### Bibliography

- ref: safety-policy
  role: supporting
  locator: section 3

#### Evidence

verified: 0123456789abcdef0123456789abcdef01234567 2026-12-01
code: src/safety/
docs: docs/sandbox.md

#### Rank

total: 85.1
scores: thesis 3, arc 2, focus 2, encoding 3, evidence -, voice 2, memorability 2
fingerprint: 3f9c0a1b2d4e
rubric: 1
ranked: 2026-12-06
why: One-line reason for the weakest criterion.
fix: Recipe or technique to apply, plus a new action title.
```

- **Heading** (before `{#`): match first rendered heading exactly. Lead with takeaway.
  Whole band title prefix: build warns, `story/check.mjs` rejects regardless of case/spacing.
  Band headers exempt. In **Build**, avoid **Build: faster releases** and **Build faster releases**.
  Use **Builders ship faster** or **Faster releases start with Build**.
- **Id** (`{#<id>}`): choose permanent lowercase kebab-case anchor `#<id>` at creation.
  Default: heading slug (lines joined by spaces). Rewording? Pin old `id` in `deck/<id>.js`
  or `deck.js`. Never rename published Id or file.
- **Notes** (optional metadata): `illustrative` only for synthetic visuals. Require
  `synthetic` or `simulated` in speaker notes. Otherwise omit. Never display marker.
- **Summary**: one public takeaway sentence. No ageing counts/dates, URLs, handles or slide
  numbers. Band header prefix: `Band header (<band>):`.
- **Keywords**: accurate comma-separated public search terms. Prefer synonyms, acronyms,
  features, options and patterns absent from Heading/Summary. No URLs, handles or slide numbers.
- **Captions** (C, spoken by V): discuss takeaway, never recite heading, summary, notes
  or slide text (`voice.md` "Write the voice script first"). Alternate Host question/frame
  and Builder answer (`tts/personas.md`). Respond to prior turn. Minimum two turns;
  one `- ` item each, 1–2 sentences. Public plain text. No URLs, handles, slide numbers,
  real people or mascot names.
- **Steps** (optional, public): one ordered `- ` item per in-slide step. Describe change
  ("The firewall blocks the request."), especially motion, highlights, arrows or transient text.
  Settled step announcement priority: `describe(step, total, direction)`, matching item,
  derived text. Polite live region only, not captions/voice. Check missing equivalents:
  `verify/diagnose.mjs describe` (`a11y.md` "Time-aware step descriptions").
  Zero presenter steps: `none` alone, no bullet. Lint assertion, not autoplay switch.
  Omit presenter hooks; give meaningful motion a readable equivalent.
- **Reading** (optional, public): diagram relationships, demo outcomes, essential code,
  chart takeaway and values. Never speaker-only notes. Source supplies `reading.blocks`?
  Use `deck`. Otherwise JSON array of text, code or table blocks:

  ```json
  [
    {"type":"text","text":"The longest run took six minutes more than the guide."},
    {"type":"table","caption":"Run times","columns":["Run","Minutes"],"rows":[["Shortest",3],["Longest",14]]},
    {"type":"code","text":"npm run build\nnpm test"}
  ]
  ```

  Code blocks accept an optional [Monarch `language`](mechanics-styling.md#agentic-source-highlighting),
  e.g. `{"type":"code","language":"sql","text":"SELECT count(*) FROM runs"}`.
  Build flags missing equivalents for classified data, diagram, code and non-decorative
  animated slides. Check completeness and unclassified slides manually against rendered stage.
- **Learning** (optional, public): tutorials only. Lowercase values:
  - `kind`: `information`, `demonstration`, `quiz`, `exercise`, `simulation`, `discussion`, `classroom-activity`, or `reflection`.
  - `requirement`: `optional`, `recommended`, or `required`.
  - `completion`: `viewed`, `acknowledged`, `attempted`, `passed`, or `facilitator-approved`.
  - `teaches`, `assesses`, `requires`: indented `- ` lists of lowercase kebab-case competency IDs.
    Require competencies, not slide order. Each prerequisite needs at least one teaching or assessing slide.

  For example, an introductory slide can declare `teaches:`, followed by `  - workflow-basics`. A quiz elsewhere can then declare:

  ```text
  #### Learning

  kind: quiz
  requirement: required
  completion: passed
  assesses:
    - safe-outputs
  requires:
    - workflow-basics
  ```

  Optional exercise: `kind: exercise`, `requirement: optional`, `completion: attempted`.
  Facilitated: `kind: classroom-activity`, `completion: facilitator-approved`.
  Metadata neither enforces requirements nor grades answers. Implement interaction,
  guided practice and accessible feedback in slide ([research](https://github.com/githubnext/cracktro/blob/main/docs/references.md#simulation-and-reader-interaction)).

  Regenerate static/integrated reading metadata. `CracktroDeck.deck().learning`:
  - `state()`: copies of `visited`, `completed` slide IDs and demonstrated `competencies`.
    Stage/reading visits count as visits only. Exclude locked placeholders and exports.
  - `complete(slideId, outcome)`: call after interaction or facilitator reports exact `completion`.
  - `demonstrate(competencyId)`: assessment or facilitator decision required. Completion alone insufficient.
  - `activities(competencyId)`: teaching/assessment slides in deck order with `learning`,
    `missing` prerequisite IDs and `ready`. Omit argument for all. Navigate via `deck.go(id)`;
    unmet prerequisites don't block.

  Progress: per browser and page path, clearable localStorage or memory. Not secure or shared.
  Host decides trust and required-activity UI. No Learning metadata: no visit tracking.
- **Visualization** (optional, agent-only, never published): record implementation as
  `key: value` lines. One `slide-type`, then primary-first comma lists: `analytical-intent`,
  `narrative-pattern`, `techniques`, `composition`, `animation`, `devices`.
  Custom `techniques`, `composition`, `animation`: `custom:<kebab-name>`.
  Deliberate technique repeat: `continuity: <reason>`. Indent continuations.
  Partial allowed; absent = unclassified, not absent visual.
  Index: `[viz: …]`. Inventory: `story/check.mjs --visuals`.
  `slide-type` accepts `data`, `diagram`, `concept`, `guide`, `code`, `header`, `title`, `definition`
  (a dictionary entry from `definition(cfg)`, exempt from Story Rank; see [mechanics-slides.md](mechanics-slides.md#definition-slides)); other enums
  use [visual-language.md](visual-language.md). Invalid enum errors list allowed values and offer
  a nearest-spelling hint when sufficiently close; synonyms are not accepted automatically.

- **Preview** (optional, public): JSON object overriding the generated
  [panel composition hints and accessible label](mechanics-spatial.md#design-a-spread).
  No code, markup or extra story stops. Omit to derive it from the slide.
- **Bibliography** (optional, public): cite `references/` beside slide list.
  Visible credits: `hbib(ref, label)` with cited ID. Runtime appends a built-in
  [bibliography](bibliography.md#bibliography-index) unless custom slide uses `index` alone; don't author or restyle it.
- **Evidence** (optional, agent-only, never published): optional `verified: <full commit sha> <YYYY-MM-DD>`,
  optional bibliography fingerprint, then `<code|docs|config|data>: <repository-relative path> [weight=N]`
  per supporting file/directory. `manifest` infers dependencies. Confirm claims before
  `staleness/staleness.mjs verify` writes baseline (`staleness.md`). Independent of Rank;
  excluded from Rank fingerprint.
- **Rank** (optional, agent-only, never published): `story/rank.mjs store` only
  (`story-rank-procedure.md` "Stored ranks"). Fields: `total`, `scores` (each criterion
  0–3, `-` for null `evidence`), `fingerprint` (12 hex characters over `deck.js` or
  `deck/<id>.js` block and slide fields above except Evidence), `rubric` version,
  `ranked` (YYYY-MM-DD), optional `why` and `fix`. Changed fingerprint or old rubric:
  stale, rejudge.

Wrapped lines join with spaces. `build/slides.js` reports line numbers for malformed
headings or Ids, duplicate entries, invalid field order, keys or values, missing required
content and fewer than two caption turns.

- **Integrated:** JSON-LD `hasPart`: position, name, description, keywords, `#<id>` URL.
  Search (`/`) uses keywords. `docs/tests/talk.spec.ts` checks ids, headings, metadata.
  Build/dev generate `cracktro/captions.js` (`window.CracktroCaptions`) in output only.
- **Static:** After edits, run `node <skill-dir>/scaffold.mjs --reading` at host root
  (optional `--dir <deck>`). Validates whole list. Rewrites source `captions.json`, or a
  legacy `captions.js`/`reading.js` until [migrated](deck-files.md#migrate-generated-data-scripts),
  and refreshes generated preview routes in `index.html`, never
  slides or `#### Reading`. Ordinary scaffold seeds missing captions only.
  Serialize writes. New modules: add `--sync-scripts`.
- **One slide:** `--only <id>` refreshes captions, step descriptions and reading metadata.
  Missing data: creates single entry, warns on omissions. First preview, removal or reorder:
  omit `--only`.
- **[Build diagnostics](setup-build.md#other-static-builds-cli-or-javascript-api):**
  stale source captions and unknown or unverifiable `TOURS`/`BANDS` references warn
  without rewriting source or failing the build. Check [integration wiring](setup-discover.md#4-check-integrations).
- **Reading view:** Supply a full Reading equivalent for visuals. Captions appear
  alongside it as one paragraph per turn, independent of CC and voice, with no notes
  fallback. Without generated metadata, direct `reading` still displays; kiosk CC uses
  heading and available summary or notes.

## Editing

Keep Id. Sync slide section, `deck/<id>.js` and ordered `index.html` tag (or legacy `deck.js`).
Message changed? Update Summary, Keywords, Captions and Reading.

- **Slide map:** `node <skill-dir>/serve.mjs --edit` → `G` → **Organize slides**.
  Drag or select and activate a destination: `+` to reorder across or within bands,
  a main-line slide to attach an example, **+ New band** to insert a band. Column heads
  carry their examples and cannot become examples. Generated headers are locked.
- **Draft:** Closing the map preserves it; discard, reload or leave to reset it.
  **Save** requires the current runtime, split files and same-origin loopback. It reorders
  `###` sections and script tags, stores `cracktro-slide-placement` in `index.html` and
  reloads. Chapter positions persist where possible; labels and scripts stay intact.
  When editing `group` or `under` manually, update or remove the saved override.

Inspect: `node <skill-dir>/edit/cli.mjs --list`. Batch moves as JSON.
Preview with `--dry-run`; omit to save:

```sh
node <skill-dir>/edit/cli.mjs --moves - --dry-run <<'JSON'
[
  {"id":"overview","before":"demo"},
  {"id":"example","parent":"demo"},
  {"id":"appendix","newGroup":"reference","band":"finale"}
]
JSON
```

`--moves` also accepts a file path. `<skill-dir>/edit/cli.mjs --help` lists
the move forms, including moving to the end of a band. Use `--dir` for a deck
outside the configured layout. For decks whose grouping can't be read as
literal source metadata, use the slide map instead; the CLI doesn't execute
slide code.

