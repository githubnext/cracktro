# Cracktro slide list

The format reference for a deck's slide list: the layout's `slides` file (see [setup.md](setup.md)), not this file. That file is the single ordered list of slides, in reading order. Slides are linked by their stable Id (`#<id>`), never by position: the deck is a grid of bands and columns, so numbers shift whenever a slide is added or moved. Never write slide numbers anywhere; refer to a slide by its Id or heading (and CSS prefix). Legacy `#N` links still open the Nth slide and are rewritten to its `#<id>`.

## One file per slide

Run `node <skill-dir>/split-slides.mjs` from the consuming repository (or pass
`--slides path/to/talk.md`). The configured file keeps its preamble and becomes
an ordered Markdown index. Each link points to one file beside the index, in
`slides/`, named after the stable Id, including generated band headers:

```markdown
<!-- cracktro:slides -->
- [title](slides/title.md)
- [your-story](slides/your-story.md)
- [first-idea](slides/first-idea.md)
```

Start each file with its matching `###` heading and use the fields below.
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

- **Heading** (title before `{#`): the slide's first heading text, exactly as rendered.
  Lead with the takeaway, not the band's display title. In **Build**, avoid both
  **Build: faster releases** and **Build faster releases**. **Builders ship faster**
  and **Faster releases start with Build** are fine. The build warns and `story/check.mjs`
  rejects a whole-title prefix regardless of case or spacing. Band headers are exempt.
- **Id** (`{#<id>}`): the slide's permanent link anchor (`#<id>`), lowercase kebab-case. The runtime slugs the heading (lines joined by spaces) unless the slide object sets `id`. Never change a published Id: when you reword a heading, set `id` on the slide object (in its `deck/<id>.js` file or `deck.js`) to keep the old one; never rename the slide file. Pick the Id when adding a slide.
- **Notes** (optional): `illustrative` only when notes disclose synthetic data shown in a visualization; those notes must include `synthetic` or `simulated`. Omit the field for conceptual slides and other slides without synthetic data. The marker is metadata, not visible slide copy.
- **Summary**: one public sentence with the slide's executive takeaway. Start band headers with `Band header (<band>):`. Describe the durable point, not measured counts or dates that age. No URLs, handles or slide numbers.
- **Keywords**: comma-separated public search terms a viewer might type for this slide: synonyms, acronyms, feature and option names, pattern names. Prefer terms absent from the Heading and Summary; each must be accurate for the slide. No URLs, handles or slide numbers.
- **Captions**: the kiosk closed captions (C), also spoken by the voice (V): a short conversation between the two hosts in `tts/personas.md` (a GitHub developer-relations show: Host, then Builder) that talks through the Summary's takeaway: the Host asks or frames, the Builder answers, each turn responding to the last. Never read the Heading, Summary, notes or on-slide text aloud (`voice.md` "Write the voice script first"). One `- ` list item per turn, at least two turns, alternating speakers (each turn a sentence or two). Public, plain text: no URLs, handles, slide numbers, real people or mascot names.
- **Steps** (optional, public; between Captions and Reading): one `- ` item per in-slide step, in order, describing what that step meaningfully changes ("The firewall blocks the request."). The runtime's step announcer speaks item *k* through a polite live region once step *k* settles, instead of deriving a summary from newly visible text; a slide's own `describe(step, total, direction)` takes precedence. Write it for steps whose change is visual (motion, highlighting, an arrow, text that shows only mid-animation) and so not conveyed by the settled text. It is not voiced or captioned. `verify/diagnose.mjs describe` reports step changes still lacking a textual equivalent (`a11y.md` "Time-aware step descriptions").
  Write `none` on its own line (no bullet) to explicitly declare zero presenter steps, for example when the author wants the full sequence to play automatically. This is a lint assertion, not a playback switch: omit presenter navigation hooks in the implementation, and give meaningful motion a readable equivalent.
- **Reading** (optional, public; between Steps and Visualization): what a reader needs beyond the summary. Give the relationships in a diagram, the result of each meaningful demo step, essential code, or the takeaway and underlying values of a chart. Use `deck` when the slide supplies `reading.blocks` from its source data. Otherwise use a JSON array of text, code, or table blocks (only public content; never speaker-only notes). For example:

  ```json
  [
    {"type":"text","text":"The longest run took six minutes more than the guide."},
    {"type":"table","caption":"Run times","columns":["Run","Minutes"],"rows":[["Shortest",3],["Longest",14]]},
    {"type":"code","text":"npm run build\nnpm test"}
  ]
  ```

  The build flags classified data, diagram, code, and non-decorative animated slides without a declared equivalent. It cannot tell whether the equivalent is complete, or whether an unclassified slide needs one. Review the rendered reading view alongside the stage.
- **Learning** (optional, public; between Reading and Visualization): describe a tutorial activity with any of these keys. Omit the field for an ordinary presentation. Values are lowercase:
  - `kind`: `information`, `demonstration`, `quiz`, `exercise`, `simulation`, `discussion`, `classroom-activity`, or `reflection`.
  - `requirement`: `optional`, `recommended`, or `required`.
  - `completion`: `viewed`, `acknowledged`, `attempted`, `passed`, or `facilitator-approved`.
  - `teaches`, `assesses`, `requires`: indented `- ` lists of lowercase kebab-case competency IDs. Each prerequisite must be named in at least one slide's `teaches` or `assesses`; multiple slides may name the same competency. List only genuine prerequisites, not a fixed sequence of slide IDs.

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

  An optional exercise may use `kind: exercise`, `requirement: optional`, and `completion: attempted`; a facilitated activity may use `kind: classroom-activity` and `completion: facilitator-approved`. Metadata is descriptive: it does not enforce requirements or assess answers. Write the interaction and its accessible feedback in the slide; scaffold practice and let learners test ideas without unnecessary distractions ([research](https://github.com/githubnext/cracktro/blob/main/docs/references.md#simulation-and-reader-interaction)).

  The build includes Learning in the generated reading metadata for integrated and static decks. Once regenerated, `CracktroDeck.deck().learning` provides:
  - `state()`: copies of `visited` slide IDs, `completed` slide IDs, and demonstrated `competencies`. A real stage or reading visit records visitation, not completion or competence; locked placeholders and exports do not count.
  - `complete(slideId, outcome)`: explicitly records an activity after its interaction or facilitator reports the exact declared `completion` value. No completion or competency is inferred from visiting.
  - `demonstrate(competencyId)`: explicitly records demonstrated competence after an appropriate assessment or facilitator decision; completing an activity alone does not award it.
  - `activities(competencyId)`: all slides teaching or assessing that competency, in deck order, with `learning` metadata, `missing` prerequisite IDs and `ready`. Omit the argument to list all activities (for example, to find `learning.requirement === "required"`). Use their existing slide IDs with `deck.go(id)` to offer nonlinear choices; missing prerequisites do not block navigation.

  Progress is local to this browser and page path, stored in localStorage when available (otherwise in memory), not a secure assessment record or shared learner profile. The host decides when outcomes are trustworthy and how to present required activities; users can clear browser storage. No learning metadata means no visit tracking.
- **Visualization** (optional, agent-only, never published): the implemented visualization as `key: value` lines with canonical ids from the skill's `visual-language.md`: `slide-type` (one), then comma lists, primary first: `analytical-intent`, `narrative-pattern`, `techniques`, `composition`, `animation`, `devices`; bespoke `techniques`, `composition` or `animation` values are `custom:<kebab-name>`; `continuity: <reason>` marks a deliberate repeat of the previous slide's technique. An indented line continues the previous key. Partial fields are allowed; a slide without the field is unclassified (unknown, not "no visualization"). The agent-guide slide index shows it as a `[viz: …]` tag, and `story/check.mjs --visuals` builds the visualization inventory from it.
  `slide-type` accepts `data`, `diagram`, `concept`, `guide`, `code`, `header`, `title`, `definition`
  (a dictionary entry from `definition(cfg)`, exempt from Story Rank; see [mechanics-slides.md](mechanics-slides.md#definition-slides)); other enums
  use [visual-language.md](visual-language.md). Invalid enum errors list allowed values and offer
  a nearest-spelling hint when sufficiently close; synonyms are not accepted automatically.

- **Bibliography** (optional, public; after Visualization, before Evidence): cite works in `references/` beside the configured slide list. Link each visible credit with `hbib(ref, label)` using its cited ID. The runtime appends a bibliography after the last authored slide unless a custom slide uses `index` alone. See [bibliography.md](bibliography.md) for roles, targets and examples.
- **Evidence** (optional, agent-only, never published; before Rank): the slide's evidence manifest for staleness (`staleness.md`): an optional `verified: <full commit sha> <YYYY-MM-DD>` baseline, optional bibliography fingerprint, then `<code|docs|config|data>: <repository-relative path> [weight=N]` lines naming the files or directories its factual claims rest on. `staleness/staleness.mjs verify` writes the baseline after the claims are confirmed; `manifest` infers dependencies. Independent of Rank: neither reads the other, and the Rank fingerprint ignores Evidence.
- **Rank** (optional, agent-only, never published): the slide's stored story rank (`story-rank-procedure.md` "Stored ranks"): `total`, `scores` (every rubric criterion 0–3, `-` for a null `evidence`), `fingerprint` (12 hex characters over the slide's `deck.js` or `deck/<id>.js` block and its fields above), `rubric` (the rubric version judged under), `ranked` (YYYY-MM-DD), optional `why` and `fix`. Only `story/rank.mjs store` writes it; a fingerprint that no longer matches, or an older rubric, marks the rank stale, so the next ranking judges that slide again.

A field's lines join with spaces, so long text may wrap. The skill's `build/slides.js` parses this file and fails, with the line number, on a malformed slide title, an invalid Id, an unknown, repeated, missing or out-of-order field, an empty Heading, Summary, keyword or caption turn, fewer than two caption turns, an unknown Notes value, Visualization key or id, Evidence key, path, option or `verified` value, Rank key or criterion, an out-of-range Rank score, or a duplicate. The docs build injects every slide into the talk page's JSON-LD (`hasPart`: position, name, description, keywords, `#<id>` URL); the deck's fuzzy search (`/`) reads keywords from there, and `docs/tests/talk.spec.ts` checks the deck's ids, headings and that metadata against this list. The build and dev server also generate served/emitted `cracktro/captions.js` (`window.CracktroCaptions`) from the Captions fields; they do not refresh the source-side script used by a plain static server. Without generated metadata, kiosk CC uses the slide heading and available summary or notes.

After editing this list, regenerate static-preview metadata from the consuming repository root with
`node <skill-dir>/scaffold.mjs --reading` (add `--dir <deck>` for an explicit scaffold directory).
It rewrites source-side `captions.js`, or `reading.js` for older pages loading that script, without
replacing authored slides or HTML. Ordinary scaffold reruns only seed missing captions.
Add `--only <id>` to update one slide's captions, step descriptions and reading metadata while keeping
other entries as generated. The command validates the whole list (indexed or inline); it does not author
`#### Reading`. If the script is missing, `--only` creates it with just that slide and warns if other
slides are omitted. For a first full static preview, run `--reading` without `--only`; combine it with
`--sync-scripts` for new slide modules. Serialize writes and refresh fully after removals or reordering.
See [setup](setup-discover.md#4-check-integrations) for build versus static-preview wiring.
Build/source checks warn if source captions differ from the canonical list, or static `TOURS`/`BANDS`
references are unknown/uncheckable; these diagnostics do not rewrite source or fail an otherwise valid build
([build diagnostics](setup-build.md#other-static-builds-cli-or-javascript-api)).

The reading view receives structured metadata through `captions.js` on both static and integrated sites, or through `reading.js` on static decks that already load it (see [setup.md](setup.md)). It shows each slide's authored Captions as a static transcript, one paragraph per turn, alongside the summary and any reading blocks. The transcript does not depend on kiosk CC or voice settings, and does not fall back to speaker notes. Captions supplement rather than replace a complete Reading equivalent for visual content. Without generated metadata, the view can still show a slide's directly supplied `reading` content.

Editing: add, remove or move one slide section in the same change as its `deck/<id>.js` file (and its `<script>` tag in `index.html`, in slide-list order) or `deck.js`, and update the Summary, Keywords, Captions and any Reading equivalent whenever the slide's message changes. Keep the Id; never renumber anything.

## Editing

To organize without an agent, start `node <skill-dir>/serve.mjs --edit`, open the slide map (`G`), and choose **Organize slides**. Drop a tile at a `+` marker to reorder it within or across bands, on a main-line slide to make it an example, or at **+ New band** to make a band at that position. You can also select a tile and click or activate its destination with the keyboard. A column head carries its examples and cannot itself become an example. Generated band headers aren't editable tiles.

Drops only change the draft. **Save** reorders the whole `###` sections and the `./deck/<id>.js` script tags, stores band and column overrides in the `cracktro-slide-placement` metadata in `index.html`, and reloads the preview. **Discard changes** resets the draft. Closing the map keeps the draft until you reload or leave the page. Chapters keep their positions where they fit; authored chapter labels and slide scripts are not rewritten. If you later edit an organized slide's `group` or `under` by hand, update or remove its saved placement override too. Save needs the current runtime, split slide files, and a same-origin request to the loopback preview server.

For scripts and agents, use `node <skill-dir>/edit/cli.mjs --list` to inspect the
current layout. Batch moves as JSON, preview with `--dry-run`, then omit
`--dry-run` to save:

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

