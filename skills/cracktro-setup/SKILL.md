---
name: cracktro-setup
description: Install and load the Cracktro skill before any Cracktro deck work.
---

# Cracktro setup

Before any Cracktro deck task:

1. Read `release` from `.github/cracktro.md` front matter. Missing: stop; ask the user.
2. Read `.agents/skills/cracktro/SKILL.md` if present. Strip `refs/tags/` from its `metadata.github-ref`.
   Unless that ref or `metadata.github-pinned` equals `release`, run:

   ```sh
   gh skill install githubnext/cracktro "skills/cracktro@$release" --agent universal --force
   ```

3. Install fails: stop; report. No fallback.
4. Read `.agents/skills/cracktro/SKILL.md`, then `.github/cracktro.md`. Follow both now.
