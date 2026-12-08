# Cracktro

Cracktro is an agent skill for creating and maintaining an interactive, browser-based talk deck. The starter deck demonstrates navigation, animated slides, sound, and presentation controls.

## Requirements

Start in the root of a Git repository. You need Git, Node.js, a GitHub CLI version with `gh skill` (currently in preview), and Python 3 for the local preview. Use a coding agent that supports repository skills; select Claude Opus 5.5 for deck work.

## Install

Install the skill into the repository where you want the deck, pinned to a
[release](https://github.com/githubnext/cracktro/releases) (or `--pin <sha>`):

```bash
gh skills add githubnext/cracktro cracktro@<version> --agent github-copilot --scope project
```

This installs the skill for GitHub Copilot under `.agents/skills/cracktro/`. For another agent, see `gh skill install --help`.

### Keep the skill out of Git

The installed skill is local tooling, not part of your repository: do not
commit or vendor it. Ignore its install directory:

```bash
echo ".agents/skills/cracktro/" >> .gitignore
```

Commit the deck the scaffold generates (including its copied `runtime.js`,
`pdf.js` and `fonts/`, which the published page loads) and
`.github/cracktro.md`. Reinstall the skill on demand — after a fresh clone or
in a new worktree — with the same pin:

```bash
gh skills add githubnext/cracktro cracktro@<version> --agent github-copilot --scope project --force
```

Record that command in the Skill section of `.github/cracktro.md` (see
[setup.md](setup.md)) and keep CI on the same version
([CI recipes](setup.md#build-integration)). `--force` makes the command safe
to rerun. To keep the skill out of the repository entirely, install it with
`--scope user` instead and substitute that directory for
`.agents/skills/cracktro` below.

## Get started

1. Open the repository in your coding agent and ask it to discover the deck layout:

   ```text
   /cracktro Discover this repository's deck layout and create .github/cracktro.md.
   ```

   The skill examines the docs system and deployment, then asks you to confirm the proposed layout. See [setup.md](setup.md) for the manual steps.

2. From the repository root, create the starter deck:

   ```bash
   node .agents/skills/cracktro/scaffold.mjs
   ```

   The scaffold uses `.github/cracktro.md` to choose the deck and slide-list
   paths. It copies the engine and creates a tutorial deck without overwriting
   existing talk files. For an authoring skeleton instead, add `--minimal`:

   ```bash
   node .agents/skills/cracktro/scaffold.mjs --minimal
   ```

   The minimal deck has a title, one generated band header, one content slide
   and a finale. Both modes seed missing `captions.js` from the slide list.
   Reruns preserve existing deck, slide-list, HTML and captions content while
   refreshing engine assets; `--minimal` does not replace an existing tutorial.

3. Run the preview command printed by the scaffold and open its URL. Use the
   arrow keys for slide steps and Command or Alt with the arrow keys to move
   between slides. Static preview plays the seeded captions; it does not
   refresh them or inject the slide index/JSON-LD rows after edits.

4. Ask the skill to replace the tutorial with your own content, for example:

   ```text
   /cracktro Build a talk about this repository's agentic workflows.
   ```

Keep the slide list described in `.github/cracktro.md` in sync with the deck. When recorded voice is available, follow [voice.md](voice.md) when adding, removing, or renaming slides or changing captions. Follow the layout's integration and publishing instructions to verify and deploy the finished deck.

## Preview automation

For narrow preview panes, opt into `create({ forceDesktop: true })` or add
`?viewport=1920x1080` to a preview URL. This preserves the design canvas while
remapping supported CSS media dimensions; normal responsive behavior stays
unchanged by default.

The optional `node <skill-dir>/verify/shoot.mjs "<preview-url>"` command
captures each slide's initial frame and actual consumed steps at 1280×720.
It uses an existing Playwright/browser installation and installs nothing.
See [mechanics.md](mechanics.md#settled-state-and-screenshot-automation) for
options, prerequisites, settled-state APIs and chrome-free capture guidance.

To check the preview for issues such as low contrast or undersized controls, run
the [bundled accessibility scan and review checklist](a11y.md).

## Host build integration

The deck itself is static; no bundler is required to preview it. For refreshed
captions, JSON-LD and the agent-guide slide index, wire one of these into the
consuming site's build:

- Astro: default import from `<skill-dir>/build/integration.js`.
- Vite: default plugin import from `<skill-dir>/build/vite.js`.
- Other generators: `createBuild` / `buildDeck` from
  `<skill-dir>/build/index.js`, or
  `node <skill-dir>/build/cli.mjs --root . --out-dir dist`.

`<skill-dir>` is your actual installed directory. Because it is not committed,
reinstall the pinned skill (or fetch the CLI at the pinned commit) before the
host build, locally and in CI. See
[setup.md](setup.md#build-integration) for executable examples, CI recipes,
options and URL validation. Build output is enhanced without rewriting source HTML.
For Vite `root`, `publicDir`, deployment `base` and host lint/test excludes,
follow [setup.md](setup.md). Browser tests, story dossiers and recorded voice
are optional host integrations, not assumed repository paths.

## Update

Rerun the pinned install command with the new release tag, update that tag in
`.github/cracktro.md`, then rerun the scaffold and commit the refreshed deck
engine files. (An unpinned install can use `gh skill update cracktro` instead;
pinned installs are skipped by `gh skill update` unless unpinned.) Reinstalling
overwrites local edits to the installed skill; the scaffold replaces engine
files but preserves existing talk files.

For slide design, themes, speaker notes, and verification, see [SKILL.md](SKILL.md).
