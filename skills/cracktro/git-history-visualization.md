---
keywords: git history, commits, temporal visualization, repository evolution, extraction
---

# Git history visualization

Default: **module × milestone heatmap + one linked code diff**. No playback required.

Rules:
- Use only Git, Node and Cracktro primitives on a full clone. Never install cited tools.
- Scratch goes in `.cracktro-work/`. Deck gets reviewed aggregates only.
- Never claim intent, quality or risk from counts alone. Read the PR or issue.

## Pick technique by question

| Question | Technique | Git input | Precedent (credit) | Limit |
|---|---|---|---|---|
| Where did work land between milestones? | **Activity heatmap + diff** (default, steps 1–4) | first-parent diffs | hierarchy + time-range views, [Git-Truck@Duck](https://doi.org/10.1109/ICSME58944.2024.00090) | where, not why |
| How did structure differ at two refs? | **Snapshot map / small multiples**: same module positions, same scale; delta view uses diverging scale centred on 0, marks added/removed modules | `git ls-tree -r --name-only -z <ref>`, count paths per module | code city, [Wettel & Lanza 2007](https://ieeexplore.ieee.org/document/4290706); delta map, [CodeCharta Compare](https://codecharta.com/docs/visualization/user-controls/compare/) | endpoints only |
| Which modules change together? | **Co-change matrix**: intersect step 2 commit lists per module pair; set min shared count; state denominator for any share | step 2 output | logical coupling, [Gall, Hajek & Jazayeri 1998](https://ieeexplore.ieee.org/abstract/document/738508); [Code Maat](https://github.com/adamtornhill/code-maat#coupling) | bulk commits fake ties; not a dependency |
| How much old code survives? | **Line-age cohorts**: bucket lines by attributed `committer-time`, stacked counts, same cohorts each snapshot | `git blame --line-porcelain <ref> -- <file>` | cohort plots, [git-of-theseus](https://github.com/erikbern/git-of-theseus) (Erik Bernhardsson) | edits/moves reset attribution; not feature birth date |
| What did activity look like over time? | **File-activity playback**: replay A/M/D on fixed directory tree; label milestone; pause; keep static history | `git diff --name-status --no-renames -z <sha>^1 <sha>` | event model, [Gource](https://github.com/acaudwell/Gource) (Andrew Caudwell), [custom log format](https://github.com/acaudwell/Gource/wiki/Custom-Log-Format) | activity, not structure; borrow model, not renderer |
| How did issues and pull requests flow, as a city? | **Repotown history replay**: mine playlists with [Repotown's tools](https://github.com/githubnext/repotown/blob/v0.0.2/src/server/history.mjs), then replay through the [release integration](repotown.md) | `git log --first-parent`, or `gh pr list` / `gh issue list` | event model, [Gource](https://github.com/acaudwell/Gource) | lifecycle, not code; no logins |

## 1. Define the cell

- Milestones: baseline + 2–5 later **first-parent** refs, oldest first. Pin SHAs in refresh record.
- Rows: few stable disjoint module prefixes ending `/`. No authors.
- Cell = first-parent commits in `(earlier, later]` touching ≥1 included module path.
  - Count merges once, not side commits. Rebases can leave multiple commits per PR.
  - Count once per affected row (rename: one; cross-module move: both). Never sum rows.
  - Measure path activity, not lineage or churn.
- Predeclare exclusions (generated, vendored, mechanical sweeps).

## 2. Extract

Source repo root: swap refs, `modules`, `excluded`. Offline, no token.

```bash
BASE=cc0099e^1
M1=cc0099e
M2=fc9b63d
mkdir -p .cracktro-work
node --input-type=module - "$BASE" "$M1" "$M2" > .cracktro-work/git-history.json <<'JS'
import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
if (git("rev-parse", "--is-shallow-repository").trim() !== "false") {
  throw new Error("Use a full clone before counting Git history.");
}
const refs = process.argv.slice(2);
if (refs.length < 2) throw new Error("Pass a baseline and at least one later milestone.");
const marks = refs.map(ref => {
  const sha = git("rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`).trim();
  return { ref, sha, date: git("show", "-s", "--format=%cI", sha).trim() };
});
const chain = git("rev-list", "--first-parent", marks.at(-1).sha).trim().split("\n");
const offsets = marks.map(({ sha }) => chain.indexOf(sha));
if (offsets.some((n, i) => n < 0 || (i > 0 && n >= offsets[i - 1]))) {
  throw new Error("Pass distinct milestones from oldest to newest on the first-parent chain.");
}

const modules = [
  { name: "Engine", prefix: "skills/cracktro/engine/" },
  { name: "Build", prefix: "skills/cracktro/build/" },
  { name: "Starter", prefix: "skills/cracktro/starter/" },
];
const excluded = ["skills/cracktro/engine/msagl.js"];
const windows = marks.slice(1).map((to, i) => {
  const touches = modules.map(() => []);
  for (const sha of chain.slice(offsets[i + 1], offsets[i]).reverse()) {
    const paths = git("diff", "--no-renames", "--name-only", "-z", `${sha}^1`, sha, "--")
      .split("\0").filter(path => path && !excluded.includes(path));
    modules.forEach(({ prefix }, row) => {
      if (paths.some(path => path.startsWith(prefix))) touches[row].push(sha);
    });
  }
  const cells = touches.map(commits => ({ count: commits.length, commits }));
  return { from: marks[i], to, cells };
});
console.log(JSON.stringify({ modules, excluded, windows }, null, 2));
JS
```

Count both paths via `--no-renames`; show moves via `--find-renames`. Bound windows (one diff per landing).

## 3. Build the slide

1. **Overview.** Fixed rows, intervals left→right (ordered categories, not equal time). One sequential scale; print counts. Caption: unit, range, end date, "first-parent".
   - 0 = no matching touches. Verify absence via `git ls-tree` at ref; label separately.
2. **Drill-down.** One cell → one listed commit.
   - Verify: `git diff --find-renames "${COMMIT}^1" "$COMMIT" -- "$PATH_TO_FILE"` (both paths for a move).
   - Load before/after: `git show "${COMMIT}^1:$OLD_PATH"`, `git show "$COMMIT:$PATH_TO_FILE"`.
   - Quote real diff. Link commit/PR. Read PR/issue before claiming intent.
   - [Kinetic code panel](kinetic.md) for changed lines only, or static before/after. Reading: both versions.
3. **Publish.** Aggregates + approved evidence links only; never scratch commits. [Data refresh](data-refresh.md) + [Show evidence](refresh/evidence.md): SHAs, filters, command, baseline. Require approval for private code/paths/links.

In `build({ h })`, pass reviewed `history` (`name`, short `ref`, `date`, `count` only):

```js
const { modules, windows } = history;
const columns = ["Module", ...windows.map(({ from, to }) => `${from.ref} .. ${to.ref}`)];
const rows = modules.map(({ name }, i) => [name, ...windows.map(w => w.cells[i].count)]);
const peak = Math.max(1, ...rows.flatMap(row => row.slice(1)));
const date = mark => mark.date.slice(0, 10);
const caption = `Measured: commits touching each module (${date(windows[0].from)} to ${date(windows.at(-1).to)}, first-parent history)`;
const heatmap = h("table", { class: "git-history-heatmap" },
  h("caption", {}, caption),
  h("thead", {}, h("tr", {}, columns.map(label => h("th", { scope: "col" }, label)))),
  h("tbody", {}, rows.map(([name, ...counts]) => h("tr", {},
    h("th", { scope: "row" }, name),
    counts.map(count => h("td", {
      style: { backgroundColor: `color-mix(in srgb, var(--ui-accent) ${24 * count / peak}%, transparent)` },
    }, String(count))),
  ))),
);
const reading = { blocks: [{ type: "table", caption, columns, rows }] };
```

- Section → `heatmap`; slide → return `reading`.
- Highlight cell or reveal diff. Keep scale fixed.
- `slides.md`: intent `temporal`, `techniques: heatmap`; rest per [visualization field](visual-language.md).
- Real dependency edges: diff dependency snapshots at the same refs, stable layout ([graphs](graph.md)). Co-landing ≠ dependency.

## 4. Verify (must pass)

- [ ] One nonzero cell: sampled SHAs between refs, parent diffs touch included paths.
- [ ] One zero cell: no included path touched.
- [ ] Spot-check one merge and one move if present.
- [ ] Re-extract pinned SHAs; match counts.
- [ ] Preview: `node <skill-dir>/serve.mjs --port 0`. Light + dark skin, reading view, `?motion=off`. Reader finds busiest interval, reads exact value, opens evidence, no animation required.
- [ ] No risk/quality claims. Large modules, bulk commits, long intervals inflate counts.

## References

| Reference | Used for |
|---|---|
| Git [`rev-list --first-parent`](https://git-scm.com/docs/git-rev-list), [`diff`](https://git-scm.com/docs/git-diff) | Defines exactly what a cell counts. |
| Ogawa & Ma, [Software Evolution Storylines (2010)](https://vis.cs.ucdavis.edu/papers/softvis_storylines.pdf) | Precedent: keep repo history visible as one image instead of only playing it. |
| Robertson et al., [Effectiveness of Animation in Trend Visualization (2008)](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/) | Static traces/small multiples beat animation for trend analysis. Supports visible history; not a Git-heatmap test. See [temporal charts](temporal-charts/research.md). |

No external code, figures, datasets or screenshots reused. Techniques above are re-derived from the cited work.
