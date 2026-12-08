# Cracktro

Cracktro is an agent skill for creating and maintaining interactive, browser-based talk decks.

Install it in your repository with GitHub CLI:

```bash
gh skills add githubnext/cracktro
```

In non-interactive environments, select the skill explicitly:

```bash
gh skills add githubnext/cracktro cracktro
```

See the [skill README](skills/cracktro/README.md) for requirements, setup, preview, and updates.

Discover the host layout in `.github/cracktro.md`, then run the installed
skill's `scaffold.mjs` for a tutorial, or `scaffold.mjs --minimal` for a small
authoring skeleton. Existing talk content is preserved on reruns.

The deck previews as static files. Optional
[build integrations](skills/cracktro/setup.md#build-integration) for Astro, Vite or other
generators refresh captions, JSON-LD and the agent-guide slide index without
rewriting source HTML.

For debugging or contributing to Cracktro's implementation, see
[CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## Releases

Run the **Release** workflow from the Actions tab and choose a patch, minor, or major increment. It runs the fast Node.js tests, then creates a `vMAJOR.MINOR.PATCH` tag and GitHub release with generated release notes and a checksummed runtime bundle. The first release starts from `v0.0.0`. Long-running performance tests run separately on pushes to `main`.

Each release attaches `cracktro-runtime-vMAJOR.MINOR.PATCH.tar.gz` and its
`.sha256` sidecar. Verify it with `sha256sum --check
cracktro-runtime-vMAJOR.MINOR.PATCH.tar.gz.sha256` before extracting. The archive
has a stable `cracktro-runtime-vMAJOR.MINOR.PATCH/` root containing `engine/`
(`runtime.js`, `runtime.d.ts`, `pdf.js`, `brand-grid.js`, fonts and avatars) and
`LICENSES/` (the repository and skill licenses); the font licenses remain beside
their files under `engine/fonts/`. It contains runtime assets only, not the
authoring skill, build integration, or starter deck.

To unpack the engine directly into a deck's static directory:

```bash
mkdir -p public/talk
tar -xzf cracktro-runtime-v1.2.3.tar.gz --strip-components=2 -C public/talk
```

Replace the example version with the downloaded release. This extracts
`runtime.js` and `pdf.js` side by side, along with `fonts/` and
`assets/avatars/`; those font and avatar URLs are page-relative. It also extracts
the repository and skill license texts as `repository.txt` and `cracktro.txt`
in `public/talk/`, while font licenses stay in `public/talk/fonts/`.
