---
keywords: installation, quickstart, prerequisites, Rig, preview, automation, PDF export
---

# Cracktro

Create and maintain interactive browser talks. Explore navigation, animation, sound
and presenter controls in the starter deck.

Try “Turn arXiv:1706.03762 into an interactive talk for programmers”
([Paper2Cracktro](paper/SKILL.md)), “playtest this deck without reading its source”
([playtesting](playtest/SKILL.md)), or “improve the weakest transition in two rounds”
([optimization](optimize/SKILL.md)).

Try “Art-direct the opening, then let the audience test the bottleneck.”
See [image direction](images.md) and the [Night shift example](images/examples/README.md).
Skip slide art generation: `imageGeneration: off`. [Social/loading thumbnails](setup-layout.md#favicon-and-social-card):
independent `thumbnailGeneration: on` by default, `off` to skip. Playback needs neither.
Self-test slides: `checkpoints: on` (with `ontology: on`) closes each band with a
[checkpoint](checkpoints.md) quiz on the ontology's relationships; `off` by default.

[Addons](addons.md): put Markdown recipes in host repo or separate skill.
No runtime plugin or Cracktro install changes.

[Workspaces](workspaces.md): host multiple independent talks with one release,
runtime, shared library, gallery and Pages workflow.

## Requirements

A Git repository root, Git, Node.js, a GitHub CLI with `gh skill` (preview), and a coding agent
that supports repository skills.

Reserve Opus or Astra with high reasoning for story planning. Use cheaper models for other work.
See the [coordinator's model mapping](child-sessions-coordinate.md#model-and-reasoning).

## Install

For local generation, install Rig first in the coordinator checkout. Assume a
clean machine: the Copilot CLI does not supply Rig's npm dependencies. With
Node.js 24+ and npm, [provision the SDK](setup-install.md#rig-for-child-sessions)
inside Rig, not the deck project. Keep both skills out of Git:

```bash
if [ ! -f .agents/skills/rig/SKILL.md ]; then
  gh skill install githubnext/rig rig --agent universal </dev/null
fi
(
  cd .agents/skills/rig || exit 1
  npm install --workspaces=false --ignore-scripts --no-save --no-package-lock --no-audit --no-fund &&
    node --input-type=module -e 'await import("@microsoft/copilot-sdk"); await import("./rig.ts")'
)
gh skill install githubnext/cracktro skills/cracktro --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
echo ".agents/skills/rig/" >> .gitignore
```

- `node .agents/skills/cracktro/scaffold.mjs --version` prints the installed release.
  [githubnext/cracktro](https://github.com/githubnext/cracktro) is canonical; other copies may lag.
- Faster pinned install without `gh` API calls:
  [release tarball script](setup-install.md#fast-install-from-a-release-tarball).
  SAML HTTP 403: [anonymous `curl` fallback](setup-install.md#when-saml-blocks-github-cli).
- [Preflight Rig](setup-install.md#rig-for-child-sessions) before research or pitches.
  Skip Rig in producer worktrees, preview and build jobs.
- Never commit or vendor installed skills. Rerun the Cracktro command (idempotent with `--force`)
  after a fresh clone, in a new worktree or in CI ([CI recipes](setup-build.md#build-integration));
  the optional `cracktro-setup` skill can do it on demand ([installation](setup-install.md#install)).
- Commit the generated deck and `.github/cracktro.md` ([setup.md](setup.md)). The scaffold also
  leaves a deck `README.md` that bootstraps [updates](update.md).

## Get started

1. Ask your agent to discover the layout; it proposes one for you to confirm, preferring GitHub
   Pages with a pinned-install preparation job ([setup.md](setup.md)):

   ```text
   /cracktro Discover this repository's deck layout and create .github/cracktro.md.
   ```

2. From the repository root, create the tutorial deck (or `--minimal` for a title, one band
   header, one content slide and a finale):

   ```bash
   node .agents/skills/cracktro/scaffold.mjs
   ```

   Reruns refresh engine assets but never overwrite deck, slide-list, HTML or captions content.
   The tutorial uses the GitHub skin with `--scheme auto`; pass `--scheme dark` (`night` skin) or
   `--scheme light` on the **first** run to fix the scheme.

3. Run the preview command the scaffold prints and open its URL. Arrows step through a slide;
   Command/Alt+arrows change slides. Static preview does not refresh captions or metadata.

4. Replace the tutorial with your talk:

   ```text
   /cracktro Build a talk about this repository's agentic workflows.
   ```

Keep the layout's slide list in sync with the deck; with recorded voice, follow [voice.md](voice.md)
for slide or caption changes.

## Preview automation

- While a deck is being generated, `node <skill-dir>/serve.mjs --watch --port 0` opens a
  [dedicated read-only viewer](setup-discover.md#dedicated-user-preview). Keep its URL open to
  see integrated edits without switching to the agent's preview.
- Private sandbox port: `node <skill-dir>/serve.mjs --dir demo --serve demo --port 4173
  --forwarded-origin https://your-private-host.example`. Keep the port private (the proxy, not
  the Host header, controls access), serve only a standalone deck safe to share, and open the
  forwarded URL. This mode excludes edit, room and live queries.
- Narrow panes: `create({ forceDesktop: true })` or `?viewport=1920x1080`.
- Screenshots: `node <skill-dir>/verify/shoot.mjs "<preview-url>"` uses an existing browser
  ([mechanics-automation.md](mechanics-automation.md#settled-state-and-screenshot-automation));
  README gallery: [readme-gallery.md](readme-gallery.md). Accessibility: [a11y.md](a11y.md).

## PDF and LinkedIn carousels

Press **S**, choose **PDF** and select slides. Pages are static images, not tagged text; see
[pdf.md](pdf.md).

## Viewing without JavaScript

Without JavaScript, viewers get the title and reload instructions. To add
**View slides (PDF)**, run `node <skill-dir>/pdf.mjs` before publishing and ship
`slides.pdf` beside `index.html` ([PDF setup and refresh](pdf.md#viewing-without-javascript)).

## Host build integration

Preview: no bundler. Build captions, JSON-LD and agent index: [reinstall first](setup-build.md#build-integration).
Use `<skill-dir>/build/integration.js` (Astro), `build/vite.js` (Vite), `build/index.js`
or `node <skill-dir>/build/cli.mjs --root . --out-dir dist`.

## Update

Ask `/cracktro Update this deck` ([update.md](update.md)). Everything else starts at
[SKILL.md](SKILL.md).
