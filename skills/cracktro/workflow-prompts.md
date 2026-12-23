---
keywords: workflow prompts, agentic-workflows, command lines, mining, references
---

# Workflow prompt lines (`/agentic-workflows …`)

gh-aw slides: show creating Copilot session's first user message at `top: 30px`, prefixed `/agentic-workflows`.

## Code (deck.js)

- `---------- workflow prompts ----------`: `PROMPTS = { "<h2 text>": [workflow, abridged line, full prompt] }`. Key: join h2 `.line` text, collapse whitespace.
- `.awp`: `nowrap` + ellipsis. Prefix `button` or P opens the full prompt via `openPrompt` → `CracktroDeck.phone({ title, subtitle, chip, message, reply, label })` (`runtime.js`, `Phone` in `runtime.d.ts`, `.awd*` in `runtimeCss`).
- While open (`.awd.on`, `phone.isOpen()`): inert page, captured deck keys, no click/touch propagation. Tab cycles; Escape or `phone.close()` dismisses.
- Abridged: ≤ ~137 prompt characters (1700 px at 17 px mono including prefix). Check every `.awp`: `scrollWidth === clientWidth`.
- Full: verbatim minus blockquote `> `, URL lines, repeated blanks. Enforce `content-rules.md`: no `https://`, `github/<repo>`, 40-hex or people.

Missing `intent:` → use mined prompt first (`story-intent.md`).

## Mining algorithm

Set `$REPO` via `refresh/repo.sh` (e.g. `. .github/skills/cracktro/refresh/repo.sh`).

1. **Creating PR:** oldest `git log --diff-filter=A --format='%h %s' -- .github/workflows/<name>.md` commit. No `(#N)` → `gh api repos/$REPO/commits/<sha>/pulls --jq '.[].number'`.
2. `gh pr view N --json author,body`. Human author → skip. Pre-Feb 2026 Copilot PR → read `<details><summary>Original prompt</summary>…</details>`.
   - `This section details on the original issue you should resolve` / `<issue_title>` → issue prompt; skip.
3. Otherwise use tasks API (since 2026-02-02). Prefer `gh api`; `gh agent-task view` requires OAuth.
   - PR database id: `gh api repos/$REPO/pulls/N --jq .id`.
   - Scan windows (**500** cap across pages):
     `gh api "/agents/repos/$REPO/tasks?sort=updated_at&direction=asc&since=<ISO>&per_page=100&page=P"`.
     After 500 → `since` = last `updated_at`; continue.
   - Match `artifacts[]`: `type=="pull"` and `data.id==<db id>`.
4. `gh api /agents/repos/$REPO/tasks/<task_id> --jq '.sessions | sort_by(.created_at) | .[0].prompt'`.
   - Empty or follow-up (`@copilot review…`) instead of AW creation → skip slide.
5. Strip URLs; abridge with `…`. Preserve wording and typos.

## Exact references

Record slide, workflow, PR, task and session ids in the host's `workflow-prompts.md`, never the skill. See gh-aw's
[exact references](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/workflow-prompts.md).
