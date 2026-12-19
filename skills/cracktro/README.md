# Cracktro

Cracktro is an agent skill for creating and maintaining an interactive, browser-based talk deck. The starter deck demonstrates navigation, animated slides, sound, and presentation controls.

## Requirements

Start in the root of a Git repository. You need Git, Node.js, a GitHub CLI version with `gh skill` (currently in preview), and Python 3 for the local preview. Use a coding agent that supports repository skills; select Claude Opus 5.5 for deck work.

## Install

Install the skill into the repository where you want the deck, using the latest
release, without a skill-selection prompt. Keep it out of Git.

```bash
gh skill install githubnext/cracktro skills/cracktro --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
```

This installs the skill in the agent-neutral `.agents/skills/cracktro/`.
`node .agents/skills/cracktro/scaffold.mjs --version` prints the installed
release; [githubnext/cracktro](https://github.com/githubnext/cracktro) is the
canonical source, and other copies may lag behind it.

For a faster pinned install, use the
[release tarball script](setup.md#fast-install-from-a-release-tarball): it
checks for `git`, `curl`, `tar` and `awk`, then unpacks the release commit's
tarball without `gh` API calls.

If `gh skill install` gets HTTP 403 because your enterprise SAML token cannot
read the public repository, use the
[anonymous `curl` fallback](setup.md#when-saml-blocks-github-cli).

The installed skill is local tooling: do not commit or vendor it. Rerun the
same command (`--force` makes it idempotent) after a fresh clone, in a new
worktree or in CI. Commit the generated deck and `.github/cracktro.md`; see
[setup.md](setup.md) for the layout and
[CI recipes](setup.md#build-integration). The optional `cracktro-setup` skill
can reinstall it on demand; see [installation](setup.md#install). The scaffold
also leaves a `README.md` in the deck folder that bootstraps [updates](update.md).

## Get started

1. Open the repository in your coding agent and ask it to discover the deck layout:

   ```text
   /cracktro Discover this repository's deck layout and create .github/cracktro.md.
   ```

   The skill examines the docs system and deployment, then asks you to confirm the proposed layout.
   Setup prefers GitHub Pages: it adds a read-only deck preparation job to an existing Pages publisher
   and merges the deck before upload, or creates a publishing workflow filtered to relevant files
   on the default branch when none exists. The preparation job installs a pinned skill with
   `gh skill install`. See [setup.md](setup.md) for the manual steps.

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

   Decks are scaffolded with `scheme: "auto"` (`--scheme auto`, the default):
   authored dark, they switch to a derived light mode while the viewer's system
   prefers light, and the slide map has a Light mode / Dark mode switch.
   `--scheme dark` keeps the deck dark for every viewer. For a light deck, choose
   `--scheme light`, which writes the same skeleton with `scheme: "light"`,
   light skins and a light first-paint loader; it stays light for every viewer.
   Pass the flag on the first run: reruns keep the existing deck files.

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

For a private sandbox port, use the exact HTTPS origin assigned by the host:
`node <skill-dir>/serve.mjs --dir demo --serve demo --port 4173 --forwarded-origin https://your-private-host.example`.
Keep the port private: the proxy controls access, not the Host header. Only
use a standalone deck directory containing files safe to share. This mode
excludes edit, room and live queries. Open the forwarded URL, not localhost.

For narrow preview panes, opt into `create({ forceDesktop: true })` or add
`?viewport=1920x1080` to a preview URL. This preserves the design canvas while
remapping supported CSS media dimensions; normal responsive behavior stays
unchanged by default.

The optional `node <skill-dir>/verify/shoot.mjs "<preview-url>"` command
captures each slide's initial frame and actual consumed steps at 1280×720.
It uses an existing Playwright/browser installation and installs nothing.
See [mechanics.md](mechanics.md#settled-state-and-screenshot-automation) for
options, prerequisites, settled-state APIs and chrome-free capture guidance.
Optionally, [readme-gallery.md](readme-gallery.md) refreshes a README gallery
of 5 slide screenshots uploaded as GitHub attachments.

To check the preview for issues such as low contrast or undersized controls, run
the [bundled accessibility scan and review checklist](a11y.md).

## PDF and LinkedIn carousels

Open Share with **S**, choose **PDF**, and select the slides to download. The
export contains one static image page per slide, not searchable or tagged text.
For selection, verification, accessible alternatives and LinkedIn document
posts, see [pdf.md](pdf.md).

## Host build integration

The deck itself is static; no bundler is required to preview it. For refreshed
captions, JSON-LD and the agent-guide slide index, wire one of these into the
consuming site's build:

- Astro: default import from `<skill-dir>/build/integration.js`.
- Vite: default plugin import from `<skill-dir>/build/vite.js`.
- Other generators: `createBuild` / `buildDeck` from
  `<skill-dir>/build/index.js`, or
  `node <skill-dir>/build/cli.mjs --root . --out-dir dist`.

`<skill-dir>` is your actual installed directory; reinstall it before the host
build. See [setup.md](setup.md#build-integration) for executable examples, CI
recipes, options and URL validation. Build output is enhanced without
rewriting source HTML.
For Vite `root`, `publicDir`, deployment `base` and host lint/test excludes,
follow [setup.md](setup.md). Browser tests, story dossiers and recorded voice
are optional host integrations, not assumed repository paths.

## Update

Ask `/cracktro Update this deck` and follow the [update playbook](update.md).
It covers reviewing and applying the latest release, deciding whether the talk
needs new or revised slides, refreshing data, and using Story Rank to fix weak
slides before regenerating the deck.

For slide design, themes, speaker notes, and verification, see [SKILL.md](SKILL.md).
