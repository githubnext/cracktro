---
keywords: live data, query registration, results table, stage, refresh
---

# Optional live data on the presentation stage

Use table snapshots in either [delivery mode](data-refresh.md). Live queries require
[`Data delivery: snapshot + live`](data-refresh.md#choose-snapshot-or-live-at-design-time) in the plan.

## Measure a results table

Run from [host repository root](refresh/README.md). Log command in plan.
Save audience-safe data only, outside published preview:

```bash
mkdir -p research
node "$SKILL_DIR/refresh/table.mjs" results.md --table 2 > research/results.json
node "$SKILL_DIR/refresh/evidence.mjs" check --measurement research/results.json
```

`table.mjs` → `{ source, rows }`. Rows map unique headers to **strings**; parse numbers/units explicitly.
`--table`: 1-based, default 1. Markdown: dash divider, `\|` escapes pipes; ignore fenced examples.
TSV: header, one record per line, no quoting/embedded tabs.

For a reviewed Node refresh script, import `readTable` from the active skill's `refresh/table.mjs`:

```js
const { source, rows } = readTable("results.md", { table: 2, join: "previous.tsv:id", groupBy: "category" });
```

- `--join previous.tsv:id`: require exact `id` matches in the first table (unique, non-empty keys).
  Find matches under `joined`, table and column under `source.join`.
  `--group-by category`: `rows` maps categories to row arrays.
- Preserve `source` even for aggregates: checkout-relative `file`, last modifying `commit`, `table`, input
  `rowCount`. Edited/untracked → `commit: null`, check fails. Commit inputs and regenerate; never edit pin.
- Repeat `--measurement FILE` alongside [Show evidence excerpts](refresh/evidence.md) in the same full-history
  checkout. Checks cover source commits and row counts (including joins), not unrelated commits or derived
  figures. Never replace the pinned snapshot with a live response.

## Try it

`node <skill-dir>/serve.mjs --port 0 --live-repo githubnext/cracktro`, then open the printed **live preview (private)**
URL. Operator `gh` auth → public GitHub.com repo name + stars only. Keep starter snapshot visible
(9 stars on 2026-12-17 via `gh api repos/githubnext/cracktro --jq .stargazers_count`).
Success → separate current count. Static hosting/non-live preview → no query.

## Register a query

Use trusted Node launcher outside published preview, e.g. beside `refresh/`. Adjust imports:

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

- Ship reviewed read-only `.mjs` miner with slide. Shared launcher → send registration to coordinator; don't edit.
- Bounded queries, time-limited Node subprocess, fixed args, no shell. Stdout: one sanitized JSON object or
  array. Diagnostics → stderr.
- Never accept a command, script path, arguments, repo or credentials from the browser.
- Alternative: read-only `async ({ signal }) => …` callback honoring abort.
- Timeouts: scripts 30 s by default (`timeout` in ms, max 120 s); plain callbacks 5 s.
- Server: 64 KiB cap; coalesce concurrent reads; cache success 1 min, failure 15 s. No participant access.
- Require per-launch bearer token even for cache hits. Private URL fragment → strip from address bar,
  keep in memory only. Never share private link; reopen after reload. Normal preview → snapshot only.
  Live room → private presenter launch URL (both capabilities).

## Bind it to the slide

On `build`'s `Slide`, bind initially hidden live region beside complete snapshot. Miner returns `{ count }`:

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

- Stage entry → request → `render` in place; preserve entrance and step. Navigation → discard late replies.
  Leave/pre-export → `reset`. No fetch in reading view, embeds or private presenter window.
- Rebuild chart/table DOM from entire validated payload; sync labels and figures.
- Pin claims, narration and dossiers to reviewed pre-show snapshot. Live supplements only; never revise conclusions mid-talk.

## Verify both delivery modes

- Private authenticated preview: past step one, verify only the live region redraws; snapshot and step stay fixed.
- Verify bundled values without auth, on query failure and in exports.
- Return evidence for the live and bundled states, never the private link.
