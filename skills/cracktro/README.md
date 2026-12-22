# Cracktro

An agent skill for creating and maintaining an interactive, browser-based talk deck. The starter
deck demonstrates navigation, animated slides, sound and presentation controls.

Try “Turn arXiv:1706.03762 into an interactive talk for programmers”
([Paper2Cracktro](paper/SKILL.md)), “playtest this deck without reading its source”
([playtesting](playtest/SKILL.md)), or “improve the weakest transition in two rounds”
([optimization](optimize/SKILL.md)).

Try “Art-direct the opening, then let the audience test the bottleneck.”
See [image direction](images.md) and the [Night shift example](images/examples/README.md).
Set `imageGeneration: off` for slide artwork. [Social and loading-screen thumbnails](setup-layout.md#favicon-and-social-card)
are independent: `thumbnailGeneration: on` by default, `off` to skip generation.
Generation is never needed for playback.

Extend the author's choices with [Cracktro addons](addons.md): drop a Markdown recipe into
the host repository or ship a collection of skins, story strategies and other recipes in
a separate skill. No runtime plugin or change to the Cracktro installation is required.

## Requirements

A Git repository root, Git, Node.js, a GitHub CLI with `gh skill` (preview), and a coding agent
that supports repository skills.

Reserve Opus or Astra with high reasoning for story planning. Use cheaper models for other work.
See the [coordinator's model mapping](child-sessions-coordinate.md#model-and-reasoning).

## Install

Install the latest release into the repository that will hold the deck, and keep it out of Git:

```bash
gh skill install githubnext/cracktro skills/cracktro --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
```

- `node .agents/skills/cracktro/scaffold.mjs --version` prints the installed release.
  [githubnext/cracktro](https://github.com/githubnext/cracktro) is canonical; other copies may lag.
- Faster pinned install without `gh` API calls:
  [release tarball script](setup-install.md#fast-install-from-a-release-tarball).
  SAML HTTP 403: [anonymous `curl` fallback](setup-install.md#when-saml-blocks-github-cli).
- Never commit or vendor the installed skill. Rerun the same command (idempotent with `--force`)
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

When JavaScript is disabled, viewers see the talk title and instructions to enable
JavaScript and reload. The slides themselves require JavaScript unless you publish
a static copy. To offer **View slides (PDF)**, run `node <skill-dir>/pdf.mjs` before
publishing and include `slides.pdf` beside the deck's `index.html`. This step is
optional. See [PDF setup and refresh](pdf.md#viewing-without-javascript).

## Host build integration

No bundler is needed to preview. For refreshed captions, JSON-LD and the agent-guide index, wire
`<skill-dir>/build/integration.js` (Astro), `build/vite.js` (Vite), or `build/index.js` /
`node <skill-dir>/build/cli.mjs --root . --out-dir dist` into the host build, reinstalling the
skill first ([setup-build.md](setup-build.md#build-integration)).

## Update

Ask `/cracktro Update this deck` ([update.md](update.md)). Everything else starts at
[SKILL.md](SKILL.md).
