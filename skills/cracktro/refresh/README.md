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
fragment (`#<id>`). Do not assume a port, `/cracktro/`
route, or published site base for local preview. The server owns the configured
`serve`/`deck` mapping and cache behavior. Keep the process handle and stop your
server after verification. Follow the preview loop in `../SKILL.md`; preserve
each guide's step timing, screenshots and visual checks.

Run the host's configured tests from `.github/cracktro.md`, if present; never
assume a docs build, npm project or `docs/tests/talk.spec.ts`. Commands labelled
**gh-aw-only** are examples for that host, not prerequisites for a static host.
Report missing browser, dependencies or host tests separately from passed checks.
Do not install dependencies or generate a deck just to satisfy those examples.

## Reusable helpers and per-slide recipes

This directory ships only reusable refresh tooling: `evidence.md` (Show
evidence excerpts and outcome mining), `uas-recordings.md`, the repository
resolvers `repo.mjs` and `repo.sh`, and `brand.mjs`. Per-slide refresh recipes
belong to the deck that owns the slide, in the `refresh/` folder beside the
layout's `slides` file (see `../data-refresh.md`), never in the installed skill. For worked
examples, see the gh-aw deck's recipes in
[github/gh-aw `docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh);
their workflow names, dates, source paths and baseline numbers belong to that
deck and are not generic requirements.

Changing authoring paths does not change the measured repository. Query helpers retain
their documented repository resolution (`REPO`, `GH_REPO`, `GITHUB_REPOSITORY`,
then checkout context). Confirm it before querying. Local `git`, workflow-file
and `gh aw` queries still require the appropriate source checkout and tooling;
an environment variable does not supply another repository's history or files.
Do not substitute host data for a historical cohort or treat missing data as zero.

`uas-recordings.md` acquires Unified Agent Session traces with
`gh aw logs --format jsonl` and writes sanitized copies plus a provenance
manifest for the UAS explorer (`../uas-explorer.md`). It needs `gh aw` and
access to the measured repository only at refresh time; playback reads the
published JSONL files with no authentication.
