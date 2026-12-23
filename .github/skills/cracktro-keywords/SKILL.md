---
name: cracktro-keywords
description: Update or audit searchable keywords in skills/cracktro Markdown frontmatter when guides are added, renamed, split, or revised.
---

# Refresh guide keywords

Work in this source repository, not an installed copy. For a focused update,
review the requested guides and their closest alternatives. For a full audit,
list `rg --files skills/cracktro -g '*.md'`. Include nested skills, agents,
reference material, catalogs and README guides. Skip fixtures, starter slide
content and reports, and the `staleness/slide-freshness.md` workflow template.

1. Read the title, introduction, headings, commands and examples. Identify the
   task this file answers. Compare nearby guides to distinguish similar topics.
2. Write 5-10 distinct, comma-separated search terms on **one line** in the
   opening YAML block. Use the topic, user vocabulary, common synonyms, and
   exact API or CLI names. Prefer `screen reader` over `screen-reader` when
   that is how people ask. Avoid filler like `guide` and `Cracktro` everywhere.
3. Add `---` delimiters only if absent. Keep other fields and body intact.
   Use `keywords: accessibility, a11y, WCAG, axe, screen reader` for guides.
   For `SKILL.md` and `*.agent.md`, put the same string field under `metadata:`
   with four spaces of indentation. Never duplicate a mapping or key.
4. For generated `catalog.md` files, edit the adjacent `catalog.mjs` renderer
   instead, then run `node skills/cracktro/<directory>/catalog.mjs`. Check
   the diff for unrelated generated changes.
5. Run `node --test .github/scripts/cracktro-keywords.test.mjs`. Try realistic
   searches from the repository root, for example
   `rg -il -g '*.md' '^ *keywords:.*(screen reader|contrast)' skills/cracktro`.
   Check that the intended guide appears without a long list of unrelated hits.
   Revise ambiguous or missing terms and rerun the checks.
