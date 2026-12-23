# Localization: resources, picker and corrected layouts

Keep stable message keys in flat UTF-8 JSON files, not translated copies of slide
code. Localization is opt-in and by default does not change unmarked slides. Resources
contain plain text only: never HTML, executable expressions or script URLs.
Translate text-only leaves with `data-i18n`. Translate accessible names with
`data-i18n-aria-label`, image descriptions with `data-i18n-alt`, and tooltips or
input hints with `data-i18n-title` and `data-i18n-placeholder`.

## Resource files

Put `localization.json` beside the deck's `index.html`:

```json
{
  "version": 1,
  "defaultLocale": "en",
  "locales": {
    "en": { "label": "English", "file": "locales/en.json" },
    "de": { "label": "Deutsch", "file": "locales/de.json" }
  },
  "layouts": {
    "opening": {
      "width": 800,
      "height": 600,
      "gap": 16,
      "boxes": [
        { "id": "title", "key": "opening.title", "x": 40, "y": 40,
          "width": 600, "height": 64, "fontSize": 48 },
        { "id": "body", "key": "opening.body", "x": 40, "y": 120,
          "width": 600, "height": 64, "fontSize": 32 }
      ]
    }
  }
}
```

`locales/en.json`:

```json
{ "opening.title": "Welcome", "opening.body": "Build an interactive deck." }
```

`locales/de.json`:

```json
{
  "opening.title": "Willkommen zu unserer interaktiven Praesentation",
  "opening.body": "Eine interaktive Praesentation erstellen."
}
```

Use canonical BCP 47 tags (`pt-BR`, not `pt_br`). For a right-to-left locale, add
`"dir": "rtl"` to its locale specification. Missing translations warn and fall
back to the source language; unknown keys fail validation to catch agent typos.
Empty strings intentionally render empty text. Resource paths must be relative
JSON paths without traversal and resolve inside the deck. All listed resources
are public deck assets; do not put secrets or private source material in them.

## Slide authoring

In the slide's source file, use the existing DOM builder:

```js
const content = h("div", { "data-i18n-layout": "opening" },
  h("h1", { "data-i18n": "opening.title", "data-i18n-box": "title" }, "Welcome"),
  h("p", { "data-i18n": "opening.body", "data-i18n-box": "body" },
    "Build an interactive deck."),
);
```

Layout IDs are independent of slide IDs. Box IDs must be unique within a layout.
Each declared box must be a **direct child** of its layout group and its
`data-i18n` key must match the manifest. Each localized leaf must contain text
only; do not mark a container holding icons, links, code highlighting or other
child elements. Put translated leaves inside those structures instead.
Unmanaged text can use `data-i18n` without any layout declaration, retaining
normal CSS flow. Use normal flex/grid layout for naturally flowing prose.

### Migrating an existing deck

Prefer explicit keys for new slides. For an existing deck, `"sourceMatching": true`
in the manifest additionally matches source-language resource values against
slide text nodes and `aria-label`, `title`, `alt`, `placeholder` and
`aria-valuetext`. Matching is exact and case-sensitive, ignoring outer whitespace.
Mixed content retains its child elements; animated `.line`/`.ch` headings are
rebuilt with the engine's own letter renderer. Dynamic text is translated when
it changes. Language switches restore the original source, not a translation of
the previous translation. Mark code, identifiers and other exclusions with
`data-i18n-ignore`; explicit `data-i18n` leaves take precedence. Avoid ambiguous
source values that need different translations in different contexts.

Named placeholders interpolate **data only**, never JavaScript. For example,
`"play": "Play {call}"` and `"call.march": "March"` can match `Play March`.
The French resources can provide `"play": "Jouer {call}"` and
`"call.march": "Marche"`. Translations must preserve the same placeholder names,
but may reorder them. Unmatched captured values, such as numbers, remain intact.
Matching is anchored to the whole message and nesting is bounded. Prefer
complete, specific phrases over broad placeholder-only patterns.

Caption script lines also use source-resource matching, independently of
`sourceMatching`; switching languages rebuilds caption timings. Provide resources
for their complete source lines as well as slide text. Recorded voice is not
translated. Source matching does not invent a translation for unmatched text;
review dynamic states and accessible descriptions in every language.

### Freshness checks in scaffold

Every scaffold mode, including `--validate-sources`, `--runtime-only` and staging,
checks that localized decks have complete resources and a current
`localization.lock.json`. Nonlocalized decks need no lock. Source and translation
changes fail explicitly before scaffolding; resources are never silently rewritten.

The review fingerprint covers source-language messages, `deck.js` and every file in
`deck/` (including newly added or removed slides). Add other authored sources in
the manifest, for example `"sources": ["stage.js", "slides.md"]`. Paths are
deck-relative files or directories, without traversal. Do not list generated
runtime files or the locale resource directory. Text line endings and resource
key ordering do not affect review fingerprints.

After updating and reviewing the translations, acknowledge each reviewed locale:

```sh
node <skill-dir>/scaffold.mjs --root <layout-root> --accept-localization en --accept-localization fr
node <skill-dir>/scaffold.mjs --root <layout-root> --validate-sources
```

Acceptance writes review evidence only; it does not translate, fill missing
messages, or approve any other locale. Commit the lock alongside the resources.
This intentionally conservative check also flags source-only refactors: an
unchanged key set cannot prove that new dynamic prose has been translated.
Acceptance records human/agent review, not an automatic translation-quality
certificate; inspect new text and dynamic states before acknowledging it.

Managed groups own their relative positioning, width and height in stage CSS
pixels. Managed boxes own their absolute position, width, minimum height,
font size, line height, wrapping and margins. `lineHeight` defaults to `1.2`.
Do not animate those properties, transform managed boxes, or use these HTML text
boxes for SVG labels. Move or animate an outer wrapper instead. Other slide
objects remain untouched; include every potential text obstacle in the same
managed group or keep it outside that group's bounds.

## Compile and preview

The standard build API/CLI, Vite and Astro adapters, staging, and `serve.mjs`
discover `localization.json` automatically. They validate resources and embed
complete messages and **per-language position plans** into inert page metadata,
without changing source HTML. The standalone build package includes the compiler.
Vite reloads on manifest/resource edits. Removing the manifest removes stale
compiled metadata.

For a plain HTTP preview without those adapters, enable resource loading in the
deck's existing `CracktroDeck.create` call:

```js
localization: true
// or: localization: { manifest: "./localization.json", picker: false }
```

Compiled metadata takes precedence over runtime fetching. `localization: false`
disables both. Refresh existing deck runtimes with
`node <skill-dir>/update.mjs <deck-dir>` so `localization.js` is present beside
`runtime.js`. Shared-runtime decks load the module beside their shared runtime.
Localization uses a fixed engine ES module and therefore requires HTTP(S), not
opening `index.html` via `file://`. Compiled playback does not fetch resource
files and can run on a local/offline HTTP server.

The accessible native language picker uses locale labels from the manifest.
For decks with more than one locale, a globe button in the **Deck tools**
toolbar cycles in manifest order and wraps to the first language. Its accessible
name identifies the current locale; its tooltip names the next one. It works
with pointer, Enter or Space, without advancing slides, and persists the same
deck-scoped preference as the picker. `picker: false` hides both controls.

Initial selection prefers `?lang=`, then the language preference saved for this
deck, then browser languages, then `defaultLocale`. Set
`"detectBrowserLanguage": false` to start new viewers in the authored default
regardless of their browser; explicit URL and saved choices still win.
`sourceLocale` defaults to `defaultLocale`; set it separately when the initial
language differs from the language in authored slide code (for example
`"defaultLocale": "fr", "sourceLocale": "en"`). Keys, fallback messages and
source matching use `sourceLocale`. Exact locale matches precede
base-language matches. Switching updates `<html lang>` and `dir`. Picker keys
do not navigate slides. Embeds and private presenter windows omit the picker.

## Correction and diagnostics

The compiler estimates translated line heights using text length, font size,
line height and box width, including explicit newlines and wide CJK characters.
Its deterministic solver preserves authored order and columns while moving
colliding boxes down by the configured gap. These are estimates, not actual font
measurements.

Before a language change is reported, the browser applies its precomputed plan,
measures actual rendered text, and runs the **same solver** in local stage units.
It recomputes from authored geometry rather than accumulating offsets. Font
loads, viewport changes, managed-box size changes, slide activation and lazy DOM
additions trigger automatic relayout. `whenSettled()` waits for initial
localization and is invalidated when localized geometry changes.

Content that cannot fit is **not silently clipped, shrunk or dropped**. Compile
warnings identify estimated overflow. Runtime groups get `data-i18n-overflow`,
and layout reports name overflowing boxes. Shorten translations, increase the
group height, adjust widths or split the content; review each language at the
actual fonts and viewport before publishing.

Agent-friendly controller calls:

```js
const i18n = await CracktroDeck.deck().localization;
if (i18n) {
  i18n.languages();             // manifest language tags
  i18n.language("de");          // apply a language, or omit to read it
  i18n.cycle();                 // select and persist the next language
  const reports = i18n.relayout(); // [{ layout, boxes, overflow }]
  i18n.translateSource("Play March"); // reviewed source message, with data placeholders
}
```

Unknown languages and invalid resources fail explicitly. The readiness promise
rejects on initialization failure; the runtime also logs the error and emits
`cracktro:localization-error`. `cracktro:language` and
`cracktro:localization-layout` events carry `{ locale, layouts }`.
Programmatic selection applies to the current session; picker selection persists.
This contract translates slide DOM and supplied caption scripts, not engine
chrome, canonical slide Markdown, recorded voice or search metadata. DOM-based
captures retain the current language; independently generated text exports need
their own localization. Do not claim a fully translated deck
from visual text checks alone.

Run `node <skill-dir>/build/cli.mjs --check` and inspect every language in a real
browser. The focused implementation checks are
`node --test skills/cracktro/build/localization.test.mjs` and
`node --test skills/cracktro/engine/localization.browser.test.mjs`.
