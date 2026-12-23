---
keywords: refresh, paths, preview, SKILL_DIR, DECK_DIR, validation
---

# Refresh paths and preview

Load `SKILL.md` first. From the **host repository root**, set `SKILL_DIR` (`<skill-dir>`) to its absolute
parent, never guessed from `.github/skills`, `.agents/skills` or cwd. Resolve host paths via layout:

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

- Open the **printed deck URL** + `#<id>`; never assume port, `/cracktro/` or base. Follow `../SKILL.md`
  and guide-specific timing, screenshots and visual checks. Stop your server afterward.
- Run tests configured in `.github/cracktro.md`. Don't assume a docs build, npm, `docs/tests/talk.spec.ts`
  or **gh-aw-only** commands.
- Report missing browser, dependencies or host tests separately from passed checks. Don't install dependencies or
  generate a deck to satisfy examples.

## Reusable helpers

This directory ships only reusable tooling: `evidence.md` (Show evidence excerpts and outcome mining),
`uas-recordings.md` (sanitized Unified Agent Session traces for `../uas-explorer.md`; needs `gh aw` and repository
access only at refresh time, playback needs no auth), `repo.mjs`/`repo.sh` (repository resolvers) and `brand.mjs`.

- Keep per-slide recipes in `refresh/` beside `slides` (`../data-refresh.md`), never the skill.
  [github/gh-aw `docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh)
  gives deck-specific examples, not defaults.
- Confirm measured repo before querying (`REPO`, `GH_REPO`, `GITHUB_REPOSITORY`, then checkout).
  Local `git`, workflow files and `gh aw` require the source checkout regardless of environment overrides.
- Never substitute host data for a historical cohort or treat missing data as zero.
