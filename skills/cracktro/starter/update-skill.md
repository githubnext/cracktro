---
name: cracktro-update
description: Update this repository's Cracktro deck and its pinned Cracktro release.
---

# Cracktro update

Written by the Cracktro scaffold; commit it. Use it when asked to update,
upgrade or refresh the Cracktro deck:

1. Read `release` from `.github/cracktro.md` front matter. Missing: stop; ask the user.
2. Find the latest stable release:

   ```sh
   gh api repos/githubnext/cracktro/releases/latest --jq '{tag_name, immutable, html_url}'
   ```

   Unavailable or not immutable: stop; report. Never use a branch, SHA or `--pin`.
3. Install that `tag_name` as local tooling (do not commit it):

   ```sh
   gh skill install githubnext/cracktro "skills/cracktro@$tag_name" --agent universal --force
   ```

   Install fails: stop; report. No fallback.
4. Read `.agents/skills/cracktro/SKILL.md`, `.agents/skills/cracktro/update.md`,
   then `.github/cracktro.md`. Follow `update.md` now, with `release` as the
   current pin and `tag_name` as the target to review.
