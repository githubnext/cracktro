# Workflow prompt lines (`/agentic-workflows …`)

Slides built on a gh-aw agentic workflow show, at `top: 30px`, the first user message of the Copilot session that created that workflow, prefixed `/agentic-workflows`. Clicking the prefix opens the full prompt in a phone-style (GitHub app) dialog.

## Code (deck.js)

- `---------- workflow prompts ----------`: `PROMPTS = { "<h2 text>": [workflow, abridged line, full prompt] }`. The key is the slide h2's joined `.line` text, whitespace-collapsed.
- `.awp` = top line (`button` = clickable prefix, `nowrap` + ellipsis; P opens it too); `openPrompt` calls the runtime's `CracktroDeck.phone({ title, subtitle, chip, message, reply, label })` (runtime.js helpers, typed `Phone` in runtime.d.ts, `.awd*` CSS in `runtimeCss`): the phone slides down over a blue-glow dot-grid backdrop (`.awd::before`/`::after`) and slides back up on close before detaching. While open (`.awd.on`, `phone.isOpen()`), the page is inert, a capturing `keydown` listener swallows deck keys (Escape closes, Tab cycles) and the overlay stops click/touch propagation; `phone.close()` closes it.
- Abridged line: ≤ ~137 characters of prompt text (1700 px width at 17 px mono, prefix included). Check `scrollWidth === clientWidth` for every `.awp`.
- Full prompt: verbatim, but strip blockquote `> `, drop URL lines, collapse blank runs. Must still pass `content-rules.md` (no `https://`, no `github/<repo>`, no 40-hex, no people).

The mined prompt is also the primary intent source when a workflow has no `intent:` front matter (`story-intent.md`).

## Mining algorithm

First source the skill's `refresh/repo.sh` (for example `. .github/skills/cracktro/refresh/repo.sh`) to set `$REPO`.

1. **Find the creating PR.** Run `git log --diff-filter=A --format='%h %s' -- .github/workflows/<name>.md`. Take the oldest commit. If the subject has no `(#N)`, run `gh api repos/$REPO/commits/<sha>/pulls --jq '.[].number'`.
2. **Check the PR body.** Run `gh pr view N --json author,body`. If the author is human, skip it. Older Copilot PRs (before Feb 2026) contain `<details><summary>Original prompt</summary>…</details>`, and that block is the first user message.
   - If the block contains `This section details on the original issue you should resolve` / `<issue_title>`, the prompt was an issue, so skip it.
3. **Otherwise use the agents tasks API.** Tasks exist from 2026-02-02 onward. `gh agent-task view` needs OAuth, so use `gh api`.
   - Get the PR database id: `gh api repos/$REPO/pulls/N --jq .id`.
   - List tasks (the list caps at **500** across any pagination). Scan in windows:
     `gh api "/agents/repos/$REPO/tasks?sort=updated_at&direction=asc&since=<ISO>&per_page=100&page=P"`.
     After 500 results, set `since` to the last `updated_at` and continue.
   - Match a task whose `artifacts[]` has `type=="pull"` and `data.id==<db id>`.
4. **Read the prompt.** Run `gh api /agents/repos/$REPO/tasks/<task_id> --jq '.sessions | sort_by(.created_at) | .[0].prompt'`.
   - Skip the slide if the prompt is empty or is a follow-up (`@copilot review…`) rather than an AW-creation request.
5. **Redact and abridge.** Strip URLs and abridge with `…` to fit. Keep the author's wording, including typos.

## Exact references

Record each deck's mined prompts (slide, workflow, PR, task and session ids)
in the host's own `workflow-prompts.md`, not in the skill. For a worked
example, see the gh-aw deck's
[exact references](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/workflow-prompts.md).
