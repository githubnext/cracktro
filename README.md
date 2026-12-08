# Cracktro

Cracktro is an agent skill for creating and maintaining interactive, browser-based talk decks.

Install a published release. Record its immutable tag as `release` in
`.github/cracktro.md`; later setup reads only that field. Keep the installed
skill out of Git:

```bash
RELEASE="vMAJOR.MINOR.PATCH"
gh skill install githubnext/cracktro "skills/cracktro@$RELEASE" --agent universal --scope project --force
echo ".agents/skills/cracktro/" >> .gitignore
```

For on-demand setup, vendor the standalone [`cracktro-setup`](skills/cracktro-setup/SKILL.md) skill
with `gh skill install githubnext/cracktro "skills/cracktro-setup@$RELEASE" --agent universal --scope project --force` and commit it; route deck tasks to it from
`AGENTS.md`, and keep the release tag in `.github/cracktro.md`. See the
[skill README](skills/cracktro/README.md) for setup, preview, updates and CI.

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

Run the **Release** workflow from the Actions tab and choose a patch, minor, or major increment. It runs the fast Node.js tests, then creates a `vMAJOR.MINOR.PATCH` tag and GitHub release with generated release notes. The first release starts from `v0.0.0`. Long-running performance tests run separately on pushes to `main`.

Each release attaches a runtime-only bundle, `cracktro-runtime-vMAJOR.MINOR.PATCH.tar.gz`, built by `.github/scripts/runtime-bundle.mjs`, with a `SHA256SUMS` file and a build-provenance attestation. Its layout and verification steps are in [setup.md](skills/cracktro/setup.md#runtime-release-bundle).
