# Setup: install, layout, publishing and verification

First run: when `.github/cracktro.md` is missing, inspect the consuming repository read-only, then write the
layout; later tasks read it. Load only the file for the current step.

| When you need to… | Load |
|---|---|
| Install or reinstall the skill (tarball, `gh`, SAML fallback, Actions, Git) | [setup-install.md](setup-install.md) |
| Find the docs system, deployment, `deck`/`slides`/`serve` paths, `serve.mjs` preview, Vite/monorepo, integrations (§1–§4) | [setup-discover.md](setup-discover.md) |
| Mine the audience, write `.github/cracktro.md`, run scaffold, favicon and social card (§5) | [setup-layout.md](setup-layout.md) |
| Publish to GitHub Pages: extend a publisher, new workflow, deck at the site root (§6) | [setup-publish.md](setup-publish.md) |
| Wire Vite, Astro, the build CLI/API and metadata hooks; pin the runtime release bundle | [setup-build.md](setup-build.md) |
| Host Playwright smoke test, screenshots, blocked registry, overflow checks | [setup-verify.md](setup-verify.md) |

Shared rules:

- Cite `path:line` evidence; never invent values. Repositories differ (gh-aw's layout is one example).
- Cracktro is static: prefer GitHub Pages and reuse an existing publisher.
- Pin a reviewed immutable release tag everywhere (layout `release`, CI, reinstalls); never branches, commit
  SHAs or `--pin`. Never commit or vendor the skill; keep `.agents/skills/cracktro/` gitignored.

## Install

See [setup-install.md](setup-install.md).

### When SAML blocks GitHub CLI

Use the anonymous release lookup in
[setup-install.md](setup-install.md#when-saml-blocks-github-cli); never retry with the blocked token.
