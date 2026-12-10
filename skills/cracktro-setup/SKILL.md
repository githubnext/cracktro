---
name: cracktro-setup
description: Install and load the Cracktro skill before any Cracktro deck work.
---

# Cracktro setup

Before any Cracktro deck task:

1. Read `release` from `.github/cracktro.md` front matter. Missing: stop; ask the user.
2. Unless `.agents/skills/cracktro/SKILL.md` has `metadata.github-ref: refs/tags/$release`, run:

   ```sh
   gh skill install githubnext/cracktro "skills/cracktro@$release" --agent universal --force </dev/null
   ```

3. Install fails: stop; report. No fallback.
4. Read `.agents/skills/cracktro/SKILL.md`, then `.github/cracktro.md`. Follow both now.
