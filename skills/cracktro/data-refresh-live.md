# Optional live data on the presentation stage

Part of [data-refresh.md](data-refresh.md). Use only for slides whose refresh plan records
`Data delivery: snapshot + live` ([decision](data-refresh.md#choose-snapshot-or-live-at-design-time)).

## Try it

`node <skill-dir>/serve.mjs --port 0 --live-repo githubnext/cracktro`, then open the printed **live preview (private)**
URL. Using the operator's `gh` auth, the server returns only the repo name and star count of a public GitHub.com repo.
The starter title always shows its bundled snapshot (9 stars on 2026-12-17, from
`gh api repos/githubnext/cracktro --jq .stargazers_count`); a successful reply adds a separate current count. Static
hosting and previews started without live data make no query.

## Register a query

Register the slide's mining script in a trusted Node launcher outside the published preview root, e.g. beside the
deck's `refresh/` folder (adjust imports to the installed skill):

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

- Ship the reviewed, read-only `.mjs` miner with the slide. If the launcher is shared, return the registration to the
  coordinator instead of editing it.
- The script runs with fixed arguments in a Node subprocess without a shell. It prints one sanitized JSON object or
  array to stdout; diagnostics go to stderr. Keep queries bounded and subprocesses time-limited.
- Never accept a command, script path, arguments, repo or credentials from the browser.
- A launcher may instead register a read-only `async ({ signal }) => …` callback that honors abort.
- Timeouts: scripts 30 s by default (`timeout` in ms, max 120 s); plain callbacks 5 s.
- The server caps responses at 64 KiB, coalesces concurrent reads, and caches success for 1 min and failure for 15 s.
  The participant listener never exposes these queries.
- Every query, including cached reads, needs the per-launch bearer token. The private link carries it in the fragment;
  Cracktro strips it from the address bar and keeps it only in memory. Never share the private link; reopen it after a
  reload (a normal preview URL renders only the bundled snapshot). With a live room, open the private presenter launch
  URL, which carries both capabilities.

## Bind it to the slide

On the `Slide` returned by `build`, bind the query to an initially hidden live region beside the complete bundled
rendering. For a miner returning `{ count }`:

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

- Cracktro requests on stage entry and calls `render` in place without replaying the entrance or resetting reveal
  steps. It discards replies after navigation, calls `reset` on leave and before export playback, and never fetches in
  reading view, embeds or the private presenter window.
- For charts or tables, build the new DOM from the entire validated payload so figures and labels stay in sync.
- Keep claims, narration and evidence dossiers pinned to a reviewed pre-show snapshot; live data is for supplemental
  metrics, never for rewriting conclusions mid-talk.

## Verify both delivery modes

- In the private authenticated preview, a valid result redraws only the live region at a non-initial step, without
  changing the bundled snapshot or reveal state.
- The bundled slide stays valid without authentication and when the query fails; exports use bundled values.
- Return evidence for the live and bundled states, never the private link.
