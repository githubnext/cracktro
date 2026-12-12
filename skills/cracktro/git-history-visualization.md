# Git history visualization

Goal: show where a codebase changed between milestones, then prove one change with a real diff.
Default build: **module × milestone heatmap + one linked code diff**. History stays on screen; no timelapse needed to read it.

Rules:
- Use only Git, Node, Cracktro primitives. Do not install the tools cited below. They are attributed precedents, not dependencies.
- Full clone only. Shallow history gives wrong counts.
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

- Milestones: baseline + 2–5 later refs on the **first-parent chain**, oldest first. Freeze each to a SHA in the refresh record.
- Rows: few stable module path prefixes, non-overlapping, ending in `/`. No author rows.
- Cell = count of first-parent commits in `(earlier, later]` that touch ≥1 included path in module.
  - Diff vs first parent → merge counts once; side-branch commits not double-counted.
  - Not a PR count: rebase merge leaves several commits.
  - One commit can hit several rows. Do not sum rows into a repo total.
  - Same-module rename = 1 touch. Cross-module move = touch in both.
  - Path activity only. Not lineage, not churn.
- Decide exclusions (generated, vendored, mechanical sweeps) **before** looking for interesting cells.

## 2. Extract

Run from source repo root. Swap refs, `modules`, `excluded`. No token or network needed.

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

Notes: `--no-renames` exposes both paths of a move for counting; use `--find-renames` when showing the move. One diff per landing; keep windows bounded.

## 3. Build the slide

1. **Overview.** Intervals left→right, rows fixed order. Columns are ordered categories, not equal time. One sequential scale for all cells; print counts. Caption states unit, range, end date, "first-parent".
   - 0 = no touches under filters, not "module existed". Need absence? Check `git ls-tree` at the ref; label separately.
2. **Drill-down.** Pick one cell, one listed commit.
   - Verify: `git diff --find-renames "${COMMIT}^1" "$COMMIT" -- "$PATH_TO_FILE"` (both paths for a move).
   - Load before/after: `git show "${COMMIT}^1:$OLD_PATH"`, `git show "$COMMIT:$PATH_TO_FILE"`.
   - Excerpt from the real diff. Link commit/PR. Read PR/issue before stating intent.
   - Animate changed lines only with [kinetic code panel](kinetic.md), or static before/after. Both versions in reading view.
3. **Publish.** Aggregates + approved evidence links only; never the scratch commit list. Follow [data refresh](data-refresh.md) + [Show evidence](refresh/evidence.md): record SHAs, filters, command, baseline. Private code/paths/links need approval.

Slide `build({ h })` snippet. `history` = reviewed step 2 JSON; slide needs only `name`, `ref`, `date`, `count`. Use short milestone labels.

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

- Put `heatmap` in the section; return `reading` with the slide.
- Steps highlight a cell or reveal the diff. Never change the scale between steps.
- `slides.md`: intent `temporal`, `techniques: heatmap`; rest per [visualization field](visual-language.md).
- Real dependency edges: diff dependency snapshots at the same refs, stable layout ([graphs](graph.md)). Co-landing ≠ dependency.

## 4. Verify (must pass)

- [ ] One nonzero cell: each sampled SHA lies between its refs; its parent diff touches an included path.
- [ ] One zero cell: confirm no included path touched.
- [ ] Spot-check one merge and one move if present.
- [ ] Re-run extractor on recorded SHAs; counts match the slide.
- [ ] Preview: `node <skill-dir>/serve.mjs --port 0`. Light + dark skin, reading view, `?motion=off`. Reader finds busiest interval, reads exact value, opens evidence, no animation required.
- [ ] Copy says nothing about risk or quality. Bigger modules, bulk commits, longer intervals all inflate counts.

## References

| Reference | Used for |
|---|---|
| Git [`rev-list --first-parent`](https://git-scm.com/docs/git-rev-list), [`diff`](https://git-scm.com/docs/git-diff) | Defines exactly what a cell counts. |
| Ogawa & Ma, [Software Evolution Storylines (2010)](https://vis.cs.ucdavis.edu/papers/softvis_storylines.pdf) | Precedent: keep repo history visible as one image instead of only playing it. |
| Robertson et al., [Effectiveness of Animation in Trend Visualization (2008)](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/) | Static traces/small multiples beat animation for trend analysis. Supports visible history; not a Git-heatmap test. See [temporal charts](temporal-charts/research.md). |

No external code, figures, datasets or screenshots reused. Techniques above are re-derived from the cited work.
