# Refresh paths and preview

Load the active skill's `SKILL.md` first. Run commands from the **host repository
root**, not the skill checkout. Set `SKILL_DIR` to the absolute directory containing
that loaded `SKILL.md`; do not infer it from `.github/skills`, `.agents/skills`,
or the current directory. `<skill-dir>` in other guides means this same directory.

Resolve host paths with the skill's layout reader, rather than copying a docs
framework's directory names:

```bash
export SKILL_DIR="/absolute/path/to/the/active/cracktro"
DECK_DIR="$(node --input-type=module -e '
  const { pathToFileURL } = await import("node:url");
  const { loadLayout } = await import(pathToFileURL(process.env.SKILL_DIR + "/build/layout.js"));
  console.log(loadLayout(process.cwd()).deck);
')" || exit 1
SLIDES_FILE="$(node --input-type=module -e '
  const { pathToFileURL } = await import("node:url");
  const { loadLayout } = await import(pathToFileURL(process.env.SKILL_DIR + "/build/layout.js"));
  console.log(loadLayout(process.cwd()).slides);
')" || exit 1
export DECK_DIR SLIDES_FILE
```

`.github/cracktro.md` is required; follow `../setup.md` if missing. The reader
handles quoted paths, spaces, and a `slides` file outside the published deck.
`deck.js` below means `"$DECK_DIR/deck.js"`; check `"$DECK_DIR/deck/<id>.js"` too
when the host splits slides into separate files. `slides.md` (or `<slides>`) means
`"$SLIDES_FILE"`, not a file inside the installed skill.

## Preview and validation

Use the shared preview server from the host root:

```bash
node "$SKILL_DIR/serve.mjs"
```

Open the **deck URL printed by the server**, then append the guide's slide
fragment (for example `#daily-improvers`). Do not assume a port, `/cracktro/`
route, or published site base for local preview. The server owns the configured
`serve`/`deck` mapping and cache behavior. Keep the process handle and stop your
server after verification. Follow the preview loop in `../SKILL.md`; preserve
each guide's step timing, screenshots and visual checks.

Run the host's configured tests from `.github/cracktro.md`, if present; never
assume a docs build, npm project or `docs/tests/talk.spec.ts`. Commands labelled
**gh-aw-only** are examples for that host, not prerequisites for a static host.
Report missing browser, dependencies or host tests separately from passed checks.
Do not install dependencies or generate a deck just to satisfy those examples.

## gh-aw example dossiers and data sources

The named slide refresh guides in this directory (other than the reusable
`evidence.md` guide) describe **gh-aw-specific example slides and historical
measurements**. Their workflow names, dates, source paths such as
`docs/astro.config.mjs`, content-rule exceptions, and baseline numbers are not
generic starter-deck requirements. `docs/README.md`, `scripts/` checks and the
Playwright talk spec refer to gh-aw when mentioned. Only update those host files
if they exist and apply; do not create them in another repository.

Changing authoring paths does not change the measured repository. Query helpers retain
their documented repository resolution (`REPO`, `GH_REPO`, `GITHUB_REPOSITORY`,
then checkout context). Confirm it before querying; use `REPO=github/gh-aw` to
reproduce those GitHub snapshots from a different host. Local `git`, workflow-file
and `gh aw` queries still require the appropriate source checkout and tooling;
an environment variable does not supply another repository's history or files.
Do not substitute host data for a historical cohort or treat missing data as zero.

`uas-recordings.md` acquires Unified Agent Session traces with
`gh aw logs --format jsonl` and writes sanitized copies plus a provenance
manifest for the UAS explorer (`../uas-explorer.md`). It needs `gh aw` and
access to the measured repository only at refresh time; playback reads the
published JSONL files with no authentication.

Two local-deck helpers are deliberately gh-aw-only, not reusable host commands:
`wizard.mjs` still writes `docs/public/cracktro/wizard-data.js` and always fetches
`githubnext/gh-aw-wizard`; `grade-the-session-not-just-the-answer.mjs` reads
gh-aw's local registries, specification and `docs/public/cracktro/deck.js`.
Use those recipes only in the matching gh-aw source layout. Their source and
destination behavior is unchanged; setting `DECK_DIR` does not redirect them.
