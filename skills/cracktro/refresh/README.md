# Refresh paths and preview

Load the active skill's `SKILL.md` first. Run commands from the **host repository root**. Set `SKILL_DIR` to the
absolute directory containing that loaded `SKILL.md` (`<skill-dir>` elsewhere); never infer it from `.github/skills`,
`.agents/skills` or the current directory. Resolve host paths with the skill's layout reader, not a docs framework's
directory names:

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

- `.github/cracktro.md` is required; follow `../setup.md` if missing. The reader handles quoted paths, spaces and a
  `slides` file outside the published deck.
- `deck.js` means `"$DECK_DIR/deck.js"`; also check `"$DECK_DIR/deck/<id>.js"` when slides are split. `slides.md` (or
  `<slides>`) means `"$SLIDES_FILE"`, never a file inside the installed skill.

## Preview and validation

```bash
node "$SKILL_DIR/serve.mjs"
```

- Open the **deck URL the server prints** plus the slide fragment (`#<id>`); never assume a port, `/cracktro/` route or
  site base. Stop your server after verification. Follow the preview loop in `../SKILL.md`, preserving each guide's
  step timing, screenshots and visual checks.
- Run the host's configured tests from `.github/cracktro.md`, if any; never assume a docs build, npm project or
  `docs/tests/talk.spec.ts`. **gh-aw-only** commands are host examples, not prerequisites.
- Report missing browser, dependencies or host tests separately from passed checks. Don't install dependencies or
  generate a deck to satisfy examples.

## Reusable helpers

This directory ships only reusable tooling: `evidence.md` (Show evidence excerpts and outcome mining),
`uas-recordings.md` (sanitized Unified Agent Session traces for `../uas-explorer.md`; needs `gh aw` and repository
access only at refresh time, playback needs no auth), `repo.mjs`/`repo.sh` (repository resolvers) and `brand.mjs`.

- Per-slide refresh recipes belong to the deck, in the `refresh/` folder beside the layout's `slides` file
  (`../data-refresh.md`), never in the installed skill. Worked examples:
  [github/gh-aw `docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh);
  their workflows, dates, paths and baselines are that deck's, not generic requirements.
- Authoring paths don't change the measured repository. Query helpers resolve `REPO`, `GH_REPO`, `GITHUB_REPOSITORY`,
  then checkout context; confirm it before querying. Local `git`, workflow-file and `gh aw` queries need the source
  checkout; an environment variable doesn't supply another repository's history.
- Never substitute host data for a historical cohort or treat missing data as zero.
