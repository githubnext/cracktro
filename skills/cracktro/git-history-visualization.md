# Visualize how a codebase changed

Build a **module-by-milestone heatmap with a linked code diff**. The heatmap answers *where did changes land between milestones?* The diff answers *what changed in one concrete case?* Keep the history on screen while the presenter highlights a cell; do not make the reader reconstruct the history from a timelapse.

## Choose the visual for the question

The projects below are precedents, not tools to install. Reproduce the useful encoding with your own Git data and Cracktro's existing slide primitives.

| Technique | Build it from | Attribution and limit |
|---|---|---|
| **Activity heatmap + diff** | Rows are modules, columns are intervals, colour intensity and printed counts show landings. Highlight one cell and show an excerpt from a contributing commit. | The worked recipe below adapts the hierarchy and time-range views of [Git-Truck@Duck](https://doi.org/10.1109/ICSME58944.2024.00090). A busy cell tells you where to look, not why work happened. |
| **Snapshot map or small multiples** | At each ref, use `git ls-tree -r --name-only -z` and count included source paths by module. Keep module positions and scales fixed. For a single delta view, use a diverging scale centred on zero and mark added and removed modules explicitly. | [Wettel & Lanza's CodeCity](https://ieeexplore.ieee.org/document/4290706) maps software structure to a city; [CodeCharta Compare](https://codecharta.com/docs/visualization/user-controls/compare/) colours a map by metric delta. Snapshots show endpoints, not intermediate work. |
| **Co-change matrix** | Intersect the commit lists from step 2 for each pair of modules in a window. Require a minimum shared count; if reporting a share, state the denominator (for example, landings touching either module). Drill into the supporting commits. | [Gall, Hajek & Jazayeri's logical coupling analysis](https://ieeexplore.ieee.org/abstract/document/738508) and [Code Maat](https://github.com/adamtornhill/code-maat#coupling) use change history to find related modules. Bulk changes can create spurious ties; co-change is not a dependency edge. |
| **Line-age cohorts** | At each snapshot, use `git blame --line-porcelain` on included text files. Bucket surviving lines by attributed `committer-time` and draw stacked counts using the same cohorts. Label the metric as last attributed change, not feature birth date. | [Erik Bernhardsson's git-of-theseus](https://github.com/erikbern/git-of-theseus) plots line cohorts and survival. Edits and moves can change attribution without changing behaviour. |
| **File-activity playback** | Read `git diff --name-status --no-renames -z` for each parent-to-commit pair. Replay adds, modifications and deletes on a fixed directory tree. Label the milestone, pause between beats, and keep a static history available. | [Andrew Caudwell's Gource](https://github.com/acaudwell/Gource) animates file activity. Borrow the [event model](https://github.com/acaudwell/Gource/wiki/Custom-Log-Format), not the renderer; the playback shows activity, not code structure beyond paths. |

## 1. Choose milestones and define what a cell counts

Pick a baseline and two to five later releases or architecture milestones on the **first-parent chain** of the branch you are describing. Use a full clone. Freeze each milestone to a commit SHA in the refresh record. Choose a few stable, non-overlapping module path prefixes; don't use individual authors as rows.

A cell counts **first-parent commits that changed at least one included path in the module**, from the earlier milestone (excluded) through the later one (included). Compare each commit to its first parent, so a regular merge is one landing and its side-branch commits aren't counted again. This is not a PR count: a rebase merge can leave several commits. A commit can count once in each of several rows; don't sum rows to report a repository-wide total. Treat same-module renames as one touch and cross-module moves as touches in both modules. This is path-based activity, not file lineage or code churn.

## 2. Extract the matrix at authoring time

Run this from the source repository root with Git and Node. The example uses two Cracktro milestones; substitute your own refs, module prefixes (ending in `/`), and exclusions. Put the output in ignored scratch, not the deck. No GitHub token or network access is needed once the full history is local.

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

`--no-renames` makes both paths of a move visible for counting. Use a rename-aware diff when explaining that move to a reader. Decide and document exclusions for generated files, vendored code and known mechanical sweeps before selecting the interesting cells. The example runs one Git diff per landing; keep the window bounded.

## 3. Render the overview and tell one code story

1. **Overview:** Put milestone intervals left to right and keep module rows in a fixed order. Columns are ordered categories, not equal amounts of elapsed time. Label the range, unit and end date; use one sequential colour scale across all cells and print counts. Zero means no touches under the stated filters, not that the module existed. If the story needs to distinguish an absent module, verify presence at the snapshots with `git ls-tree` and label that separately.
2. **Drill-down:** Pick a cell and verify one of its listed commits with `git diff --find-renames "${COMMIT}^1" "$COMMIT" -- "$PATH_TO_FILE"`. For a move, pass both paths after `--`. Load the file at the parent and at the commit with `git show "${COMMIT}^1:$PATH_TO_FILE"` and `git show "$COMMIT:$PATH_TO_FILE"`; use the old path at the parent for a move. Use the actual diff to select a small excerpt. Link the commit or PR and check the PR or issue before attributing intent. Animate only the changed lines with [a kinetic code panel](kinetic.md), or show a static before/after. Keep both versions available in reading view.
3. **Publish:** Copy only the reviewed aggregates and approved evidence links to the deck. Don't ship the scratch commit list. Follow [data refresh](data-refresh.md) and [Show evidence](refresh/evidence.md): record the exact SHAs, filters, command and baseline values. Don't publish private code, paths or commit links without approval.

For a Cracktro deck, put the table below in a slide's `build({ h })`, inside the normal slide section. `history` is the reviewed data object from step 2; only `name`, `ref`, `date` and `count` are needed in the slide. Give the referenced milestones meaningful short labels where possible. The text values stay readable without colour or animation.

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

Insert `heatmap` in the section and return `reading` with the slide. Use presenter steps to highlight a cell or reveal a diff, not to change the scale. In `slides.md`, classify the overview as `temporal` with `techniques: heatmap`; use [the visualization field rules](visual-language.md) for the other fields. For actual architecture edges, compare dependency snapshots at the same refs and keep the layout stable ([graphs](graph.md)); files landing together are not proof of a dependency.

## 4. Verify before presenting

- Inspect one nonzero and one zero cell. For the nonzero cell, confirm each representative SHA is between the named refs and that its parent diff touches an included path. Spot-check a merge and a move, if present. Re-run the extractor with the recorded SHAs before refreshing the slide.
- Start the preview from the consuming checkout with `node <skill-dir>/serve.mjs --port 0`. Check light and dark skins, reading view, and `?motion=off`. The viewer should be able to identify the busiest interval, read an exact value, and open the evidence without watching an animation.
- Don't label a busy module risky or low quality on this evidence alone. Larger modules, bulk changes and intervals of different lengths can all produce larger counts.

## References and related work

| Reference | What to use from it |
|---|---|
| Git: [`rev-list --first-parent`](https://git-scm.com/docs/git-rev-list) and [`diff`](https://git-scm.com/docs/git-diff) | The walk and the changes against each parent. These define exactly what the recipe measures. |
| Ogawa & Ma, [Software Evolution Storylines (2010)](https://vis.cs.ucdavis.edu/papers/softvis_storylines.pdf) | A different encoding for developer interactions; a useful precedent for keeping a repository's history visible rather than only playing it. |
| Robertson et al., [Effectiveness of Animation in Trend Visualization (2008)](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/) | In their trend-analysis tasks, static traces and small multiples were faster than animation. This is evidence for preserving visible context, not a direct test of Git heatmaps. See also [Cracktro's temporal chart research](temporal-charts/research.md). |

The recipe uses Git, Node and existing Cracktro slide primitives. No external code, figures, datasets or screenshots are reused.
