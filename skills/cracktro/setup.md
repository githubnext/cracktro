---
keywords: setup, install, Rig, layout, publishing, verification, first deck
---

# Setup: install, layout, publishing and verification

Generating a deck, remaking slides or coordinating a multi-slide update?
**Coordinator: [install Rig first, provision its SDK and verify inference](setup-install.md#rig-for-child-sessions)**
before discovery, research or dispatch. Skip for preview, build and individual producers.

For layout, check for `cracktro.workspace.json` first. For a workspace or several talks,
use [workspaces.md](workspaces.md). Otherwise read `.github/cracktro.md`.
Missing? Discover read-only, then write.
Load current step only.

| When you need to… | Load |
|---|---|
| Install or reinstall the skill (tarball, `gh`, SAML fallback, Actions, Git) | [setup-install.md](setup-install.md) |
| Find the docs system, deployment, `deck`/`slides`/`serve` paths, `serve.mjs` preview, Vite/monorepo, integrations (§1–§4) | [setup-discover.md](setup-discover.md) |
| Mine the audience, write `.github/cracktro.md`, run scaffold, favicon and social card (§5) | [setup-layout.md](setup-layout.md) |
| Publish to GitHub Pages: extend a publisher, new workflow, deck at the site root (§6) | [setup-publish.md](setup-publish.md) |
| Wire Vite, Astro, the build CLI/API and metadata hooks; pin the runtime release bundle | [setup-build.md](setup-build.md) |
| Host Playwright smoke test, screenshots, blocked registry, overflow checks | [setup-verify.md](setup-verify.md) |

Shared rules:

- Cite `path:line`. No borrowed defaults.
- Prefer GitHub Pages. Reuse existing publisher.
- Layout `release`, CI, reinstalls: same reviewed immutable tag. No branches, SHAs or `--pin`.
  Gitignore `.agents/skills/cracktro/`; never commit or vendor.

## Install

See [setup-install.md](setup-install.md).

### When SAML blocks GitHub CLI

Use the anonymous release lookup in
[setup-install.md](setup-install.md#when-saml-blocks-github-cli); never retry with the blocked token.
