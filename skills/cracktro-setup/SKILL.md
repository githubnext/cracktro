---
name: cracktro-setup
description: Install and load this repository's released Cracktro skill before any Cracktro deck work. Self-contained; vendor this file as-is.
---

# Cracktro setup

Standalone bootstrap. Vendor with `gh skill install githubnext/cracktro "skills/cracktro-setup@$RELEASE" --agent universal --scope project --force`; commit `.agents/skills/cracktro-setup/`. Needs only `gh` (with `gh skill`), `grep`, network, and `.github/cracktro.md` with `release: vMAJOR.MINOR.PATCH` in front matter.

Before creating, editing, previewing, testing, capturing, or publishing a Cracktro deck, from the repository root:

1. Read `release` from `.github/cracktro.md` front matter. Require an immutable `vMAJOR.MINOR.PATCH` release tag. Missing or invalid: stop; ask the user to set it. Never guess or install an unversioned skill.
2. Run `grep -q "github-ref: $release" .agents/skills/cracktro/SKILL.md`. Match: skip to step 5.
3. Install:

   ```sh
   gh skill install githubnext/cracktro "skills/cracktro@$release" --agent universal --scope project --force
   ```

4. Install fails, or `gh skill`/network unavailable: stop; report the error. No fallback.
5. In this session, read `.agents/skills/cracktro/SKILL.md`, then `.github/cracktro.md`. Follow both. Do not wait for a new session.

Upgrade: change `release` in `.github/cracktro.md` only. This file never changes.
