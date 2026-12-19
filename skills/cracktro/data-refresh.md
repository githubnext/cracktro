# Cracktro data-slide refresh convention

Load when adding, changing or refreshing a slide that shows measured data.

Every slide that shows measured data has a refresh mini skill. Load only the one for the slide you are refreshing.
For a slide with a `## Story` section, read that section for its thesis and reconsider conditions; keep it after the refresh procedure so long dossiers cannot push queries, update steps or validation beyond the 8,000-byte prompt-file prefix.

## Log downloads and scratch

`gh aw logs --json` still downloads artifacts and writes local files (default
`.github/aw/logs`); JSON only changes the report format. Check `gh aw logs --help`
for the installed version's flags. Use an ignored project-local scratch directory:

```bash
mkdir -p .cracktro-work/logs
gh aw logs <workflow> --repo "$REPO" -c 10 --json \
  -o .cracktro-work/logs > .cracktro-work/runs.json
```

Bound the workflow, count and dates to the refresh window. Request only needed
artifact sets with `--artifacts` when supported; do not assume a `--no-download`
flag exists. After recording the reproducible query and validated aggregate,
delete only disposable downloaded run folders/reports, preserving other research.
Never commit raw logs or expose private content on a public slide.

## Convention (required for any new or changed data slide)

- **Files:**
  - Plan: `refresh/<slug>.md`, where the slug is the kebab-case slide heading with no slide number (for example `scan-fix-learn`).
  - Location: gh-aw keeps them in the skill's `refresh/`. An installed skill is overwritten by `gh skill update`, so other repositories keep their plans and helpers in a `refresh/` folder next to the `slides` file (for example `.github/cracktro/refresh/<slug>.md`) and source the helpers from the installed skill.
  - Optional helper: `refresh/<slug>.sh` or `.mjs`. It must be read-only (gh, git and jq only; for Azure DevOps pipelines also the read-only `az` and `ado-aw` commands in `ado-pipelines.md` §2; for ADX dashboards also `adx/dashboard.mjs`, with Kusto run through the MCP as recorded in `adx-dashboard.md` §8), use no secrets, and print JSON. Run it once and confirm it reproduces the baseline.
  - Work IQ snapshots are refreshed manually in a confirmed private or internal checkout per [workiq.md](workiq.md#5-snapshots-and-refresh). Save only cleared, non-sensitive aggregates and non-sensitive provenance. Never write PII, private or sensitive data, or raw results to files, even in scratch. Do not script MCP calls or register Work IQ as a live feed.
- **Repository:** never hard-code the slug. Commands write `-R "$REPO"`, `repos/$REPO/...` and `repo:$REPO` (double-quoted so it expands) after `. .github/skills/cracktro/refresh/repo.sh`; `.sh` helpers source `repo.sh`, `.mjs` helpers `import { repo } from "./repo.mjs"` and call `repo()` only on paths that need it (importing has no side effects). Both resolve `$REPO`, `$GH_REPO`, `$GITHUB_REPOSITORY`, `gh repo view`, then the `origin` remote. The `Repo` column says `$REPO`; name another repository only when the slide measures it (`scan-fix-learn`).
- **Front matter:**
  - `name: cracktro-refresh-<slug>`
  - `description: Recompute the measured data on the cracktro "<Title>" slide and update deck.js.`
- **Sections, in this order:**
  - `## Workflows mined`: a table with columns `Workflow file | Repo | Role in the slide's flow | Signal mined`. Add one row per agentic workflow whose output was counted, including indirect ones (assigners, reviewers identified by footer). Use the real file name and check that it exists. Add a "Copilot coding agent (not a workflow)" row when its work is counted.
  - `## 1. Slide`: the `// <Title>` marker, the CSS prefix, and the exact constants and strings that hold data.
  - `## 2. Window & snapshot`: the window dates, the snapshot date, and how to roll them forward. For new or reworked measured slides, record the [data delivery choice](#choose-snapshot-or-live-at-design-time) and its rationale here.
  - `## 3. Sources`
  - `## 4. Queries`: exact copy-paste commands with their filters, the output shape, and the current values as a baseline.
  - `## 5. Update steps`: numbers, the window label on the slide, speaker notes that disclose synthetic data only when visualized, the slide's Exception bullet in `content-rules.md`, and the baselines in the companion Lean file.
  - `## 6. Validation`: `node --check`, a preview screenshot, the content rules, and `lean <slide-id>.lean` plus the intent/math review ("Formalize refresh math in Lean" below).
  - `## 7. Pitfalls`: result caps (for example gh search stops at 1,000), fuzzy title search (filter with `startswith`), and any number that does not reproduce, with the reason.
  - `## Lean` (required when the slide shows any formula, threshold or derived figure; omit for pure counts): the companion `.lean` path and a table `Claim on slide | Lean theorem | Code (path:line)` with one row per derived figure or formula.
  - `## Story` (required for slides built or reworked with `storytelling.md`; optional otherwise): one fenced
    block with info string `json story` holding the slide's dossier. Keep this after every refresh procedure section.
- **Length and style:** about 150 lines at most; imperative and token-efficient.
- **Story on refresh:** follow `storytelling.md` "Refresh policy": update the `## Story` evidence values and
  windows, keep the narrative while its thesis and beats stay true, and rerun the story stages when a
  `reconsider` condition fires or new evidence contradicts the thesis. Run
  `node .github/skills/cracktro/story/check.mjs` (exit 0).
- **The slide** must state its data window and snapshot date in a caption or panel label.
- **Derived math:** formalize and validate it in Lean on every add and every refresh ("Formalize refresh math in Lean" below). Report unchecked proofs as unverified.
- **When adding or changing a data slide:** write or update its refresh skill and its Exception bullet in `content-rules.md` in the same change, and add a row to the table below. When a refresh shows that a published number is wrong (for example because of a result cap or a parsing bug), fix the slide, its notes, its `content-rules.md` Exception bullet and the plan's baseline together.
- **Repo widgets** (`repoWidget(id, name, stars, cls)` in `deck.js`, used on Ponytail Reviewer, Read the hits, not the files and Skills): the slide shows the hard-coded `stars` default and fetches the live count on https pages only. Refresh the default with `gh api repositories/<id> --jq .stargazers_count` and update the snapshot date in the slide's Exception bullet.

The wizard is not a slide: refresh it with `refresh/wizard.md`.
Show evidence excerpts are not measured data: add, check and re-pin them with `refresh/evidence.md`.

## Choose snapshot or live at design time

Before selecting a visualization, record `Data delivery: snapshot` or
`Data delivery: snapshot + live` and a one-sentence rationale in the slide's refresh plan
under `## 2. Window & snapshot`. This is a design decision, not a new dossier
field. A slide without measured data does not need it.

- **Snapshot only (default):** Use a reviewed, bundled dataset when the exact
  values, cohort, comparison, or threshold support the headline, evidence,
  captions, or narration. Also choose snapshot when the query is too slow,
  unbounded, or cannot return audience-safe data. Refresh before presenting;
  revisit the story if the new snapshot contradicts it.
- **Snapshot + live:** Always render the complete bundled snapshot first,
  even on an authenticated preview. Add a clearly labelled live region only
  when a valid result arrives and freshness helps the audience. Do not
  overwrite the snapshot or its provenance. Name the live fields, query ID
  and reviewed miner, and record the window and as-of labels for each region.
  Check that empty, longer, or larger valid results still fit the layout,
  keep comparisons honest, and preserve the current reveal step. Without a
  valid result, the snapshot stands on its own. Use only a registered query
  on the authenticated local preview server. Follow the [implementation](#optional-live-data-on-the-presentation-stage)
  and [verification](#verify-both-delivery-modes) below only for this mode.

## Optional live data on the presentation stage

The local preview server can run a read-only query on demand without blocking
slide navigation. To try it on the starter title slide, run
`node <skill-dir>/serve.mjs --port 0 --live-repo githubnext/cracktro` and open the printed
**live preview (private)** URL. The server uses the operator's GitHub CLI authentication and only
returns the repo name and star count for a public repository on GitHub.com.
The title always shows its bundled star snapshot (9 on 2026-12-17, from
`gh api repos/githubnext/cracktro --jq .stargazers_count`). A successful
reply adds a separate current count. Static hosting and previews started
without live data do not make a query.

To run a slide's existing mining script, register it in a trusted Node launcher
outside the published preview root. For example, from a launcher beside the
deck's `refresh/` folder (adjust the imports to the installed skill):

```js
import { startPreview } from "./.github/skills/cracktro/serve.mjs";
import { miningScript } from "./.github/skills/cracktro/live-data.mjs";

const { liveUrl } = await startPreview({
  port: 0,
  liveQueries: {
    "recent-runs": miningScript(new URL("./refresh/recent-runs.mjs", import.meta.url), {
      cwd: process.cwd(), args: ["--days", "7"],
    }),
  },
});
console.log(`Live preview (private): ${liveUrl}`);
```

Ship the reviewed, read-only `.mjs` miner with the slide. If the launcher is
shared, return the required query registration to the coordinator rather than
editing it. The script runs with fixed arguments in a Node subprocess, without
a shell. It must print one sanitized JSON object or array to stdout; send
diagnostics to stderr. Keep queries
bounded and any subprocesses time-limited. Never accept a command, script
path, arguments, repo or credentials from the browser. A launcher can also
register a read-only `async ({ signal }) => …` callback that honors abort.
Script registrations time out after 30 seconds by default (`timeout` in
milliseconds, at most 120 seconds); plain callbacks time out after five
seconds. The server caps responses at 64 KiB, coalesces concurrent reads and
caches success for one minute and failure for 15 seconds. The participant
listener does not expose these queries.

The local server authenticates every query with a per-launch bearer token,
including reads of cached results. The private link carries that token in the
fragment; Cracktro removes it from the address bar and keeps it only in memory.
Do not share the private link. Open it again after reloading the page; a
normal preview URL renders the bundled snapshot without querying the server.
When using a live room, open the private presenter launch URL printed by the
server, which includes both capabilities.

On the `Slide` object returned by `build`, bind the query to an initially
hidden live region alongside the complete bundled rendering. For a miner that
returns `{ count }`:

```js
liveData: {
  query: "recent-runs",
  render(data, asOf) {
    if (!Number.isSafeInteger(data?.count) || data.count < 0) throw new Error("Invalid run count");
    liveValue.textContent = String(data.count);
    liveLabel.textContent = `Live: last 7 days, refreshed ${asOf.slice(0, 10)} UTC`;
    liveRegion.hidden = false;
  },
  reset() {
    liveRegion.hidden = true;
  },
}
```

Cracktro requests the snapshot on stage entry and calls `render` in place when
it arrives, without replaying the entrance or resetting reveal steps. It
discards replies after navigation, calls `reset` on leave or before
export playback, and does not fetch in reading view, embeds, or the private
presenter window. For charts or tables, build the new DOM from the entire
validated payload so figures and labels stay in sync. Keep claims, narration
and evidence dossiers pinned to a reviewed pre-show snapshot; live data is
suitable for supplemental metrics, not for rewriting conclusions mid-talk.

### Verify both delivery modes

Use the private authenticated preview to confirm that a valid result redraws
only the live region at a noninitial step, without changing the bundled snapshot
or reveal state. Confirm the bundled slide remains valid without authentication
and when the query fails, and that exports use bundled values. Return evidence
for the live and bundled states, never the private link.

## Slide refresh plans

| Slide | Refresh skill |
|---|---|
| Human Agent Processes | `refresh/human-agent-processes.md` |
| Pull Request Review² | `refresh/pr-review-squared.md` |
| Daily Improvers | `refresh/daily-improvers.md` |
| Merge fast, unslop daily | `refresh/merge-fast-unslop-daily.md` |
| Issue Monster | `refresh/issue-monster.md` |
| Research · Assign · Observe | `refresh/research-assign-observe.md` |
| Hunt · Falsify · Fix | `refresh/hunt-falsify-fix.md` |
| Explore · Reuse · Lint | `refresh/explore-reuse-lint.md` |
| Spec · Model · Test | `refresh/spec-model-test.md` |
| Decide · Draft · Record | `refresh/decide-draft-record.md` |
| PR Sous Chef | `refresh/pr-sous-chef.md` |
| Spec-driven testing | `refresh/spec-driven-testing.md` |
| Docs that heal | `refresh/docs-that-heal.md` |
| Multi-device tester | `refresh/multi-device-tester.md` |
| Findings that land | `refresh/findings-that-land.md` |
| Personas · Probe · Patch | `refresh/personas-probe-patch.md` |
| Personas test the guide. Agent fixes it. | `refresh/personas-probe-patch.md` (step 5.6) |
| Workflows evolve. Runs select. | `refresh/workflows-evolve-runs-select.md` |
| Chaos PR Bundle Fuzzer | `refresh/chaos-pr-bundle-fuzzer.md` |
| Scan · Fix · Learn | `refresh/scan-fix-learn.md` |
| CLI vs MCP | `refresh/cli-vs-mcp.md` |
| Terminal Stylist | `refresh/terminal-stylist.md` |
| Delight | `refresh/delight.md` |
| Skills in review | `refresh/skills-in-review.md` |
| Instructions Janitor | `refresh/instructions-janitor.md` |
| Ponytail Reviewer | `refresh/ponytail-reviewer.md` |
| Inlined Skills & Agents | `refresh/inlined-skills-agents.md` |
| It’s ok to say no(op) | `refresh/its-ok-to-say-noop.md` |
| Fuzzy schedules | `refresh/fuzzy-schedules.md` |
| Week of daily runs | `refresh/week-of-daily-runs.md` |
| Token efficiency is security | `refresh/token-efficiency-is-security.md` |
| From Delivery to Value | `refresh/from-delivery-to-value.md` |
| Deliver · Accept · Attribute | `refresh/deliver-accept-attribute.md` |
| Delivered is not adopted | `refresh/delivered-is-not-adopted.md` |
| Continuous Web Accessibility | `refresh/continuous-web-accessibility.md` |
| Road to GA | `refresh/road-to-ga.md` |
| Instrument · Debug · Repeat | `refresh/instrument-debug-repeat.md` |
| Grade the session, not just the answer | `refresh/grade-the-session-not-just-the-answer.md` |

## Formalize refresh math in Lean

A refresh recomputes numbers, so it can silently break the math or make the
slide's wording false (a "grows" that now shrinks, a share past 100%, a median
that flipped with an even count). Formalize the math once, then validate it on
every refresh ([Verify slide math with Lean](lean.md)):

1. **Inventory**: list every formula, threshold and derived figure on the slide,
   its notes and its `## Story` ledger (share, rate, median, growth, delta,
   per-run cost, projection), with the wording that states it and the code that
   computes it (`refresh/<slug>.mjs`, a `jq` expression in `## 4. Queries`,
   the `deck.js` constant). Pure counts read from a query need no proof.
2. **Formalize**: in `<slide-id>.lean` next to the plan, write a `def` per
   formula that mirrors the code exactly (rounding, integer division, clamping,
   empty-window handling), a general `theorem` for each property the wording
   relies on (bounded share, monotone growth, threshold regime) and a baseline
   `theorem` per shown figure on the current values, each commented with
   `-- intent:` and `-- code:`.
3. **Validate intent against the math**: run `lean <slide-id>.lean` (exit 0, no
   `sorry`) and the `lean.md` "Review intent, Lean and code" checklist. The
   wording must say what the theorems prove: same variables and units, same
   rounding, same boundary (`>` vs `≥`), no stronger claim than the window
   supports.
4. **On every refresh**: update the baseline theorems to the new values in the
   same change as `deck.js`, recheck, and re-read the wording. When a new value
   breaks a theorem or makes the wording false, fix the slide text, notes and
   ledger to match the data; never adjust the numbers, weaken the theorem or add
   an unstated hypothesis to keep old wording. When the refresh code or query
   changes, update the mirroring `def` and repeat the review.
5. **Report** per figure: the claim, theorem, code location and whether intent,
   Lean and code agree; list unverified claims separately.
