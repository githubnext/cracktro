# Cracktro

Cracktro is an agent skill for creating and maintaining interactive, browser-based talk decks.

Install a [release](https://github.com/githubnext/cracktro/releases); keep it out of Git:

```bash
gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force
echo ".agents/skills/cracktro/" >> .gitignore
```

To install on demand instead, commit the [`cracktro-setup`](skills/cracktro-setup/SKILL.md) skill:

```bash
gh skill install githubnext/cracktro skills/cracktro-setup@vX.Y.Z --agent universal --force
```

See the [skill README](skills/cracktro/README.md) for setup, preview, updates and CI.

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
