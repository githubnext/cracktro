#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Slide staleness CLI (../staleness.md): computes, explains and ranks how stale each slide's factual claims may be,
// selects the stalest slides for the freshness workflow, infers evidence manifests and records verification baselines.
// Deterministic: git plumbing plus the pure scoring in ../build/staleness.js; no network, no model calls.
// Independent of Story Rank: it reads and writes only the `#### Evidence` field.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadLayout } from "../build/layout.js";
import { loadSlides, parseSlides, readSlidesMarkdown, slideSourceFiles, writeSlidesMarkdown } from "../build/slides.js";
import { researchFingerprint } from "../build/bibliography.js";
import { formatEvidence, normalizePath, resolveConfig, scoreSlide } from "../build/staleness.js";
import createDebug from "../debug.mjs";

const debug = createDebug("cracktro:staleness");

// git's empty tree: diffing against it counts a revision's lines per file.
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @typedef {import("../build/staleness.js").Evidence} Evidence
 * @typedef {import("../build/staleness.js").Change} Change
 * @typedef {import("../build/staleness.js").Config} Config
 * @typedef {import("../build/staleness.js").Staleness} Staleness
 * @typedef {import("../build/slides.js").Slide} Slide
 * @typedef {Staleness & { id: string, heading: string, position: number, frozen: string | null, rendering: { path: string, status: string, churn: number }[] }} Row
 */

// Runs git in `root`; returns stdout, or null when `quiet` and git fails.
export function git(/** @type {string} */ root, /** @type {string[]} */ args, { quiet = false } = {}) {
  try {
    return execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    if (quiet) return null;
    throw new Error(`git ${args.join(" ")} failed: ${String(/** @type {any} */ (error).stderr || /** @type {any} */ (error).message).trim()}`);
  }
}

// Full commit sha for `rev`, or null when git cannot resolve it (missing from a shallow clone, rewritten history).
export function resolveRev(/** @type {string} */ root, /** @type {string} */ rev) {
  const out = git(root, ["rev-parse", "--verify", "--quiet", `${rev}^{commit}`], { quiet: true });
  return out ? out.trim() : null;
}

const nul = (/** @type {string | null} */ out) => (out || "").split("\0");

// `git diff --name-status -M -z` -> Map(old path -> { status, to? }) and the set of added paths.
function nameStatus(/** @type {string} */ root, /** @type {string} */ base, /** @type {string} */ head) {
  const parts = nul(git(root, ["diff", "--name-status", "-M", "-z", base, head]));
  /** @type {Map<string, { status: string, to?: string }>} */
  const changed = new Map();
  /** @type {Set<string>} */
  const added = new Set();
  for (let i = 0; i < parts.length && parts[i]; ) {
    const code = parts[i++];
    if (code[0] === "R" || code[0] === "C") {
      const from = parts[i++],
        to = parts[i++];
      if (code[0] === "R") changed.set(from, { status: "R", to });
      else added.add(to);
    } else {
      const path = parts[i++];
      if (code[0] === "A") added.add(path);
      else changed.set(path, { status: code[0] });
    }
  }
  return { changed, added };
}

// `git diff --numstat -z` -> Map(path -> added + deleted lines); renames are keyed by both paths. A binary file counts 1.
function numstat(/** @type {string} */ root, /** @type {string[]} */ args) {
  const parts = nul(git(root, ["diff", "--numstat", "-z", ...args]));
  /** @type {Map<string, number>} */
  const churn = new Map();
  for (let i = 0; i < parts.length && parts[i]; ) {
    const [added, deleted, path] = parts[i++].split("\t");
    const lines = added === "-" ? 1 : Number(added) + Number(deleted);
    if (path) churn.set(path, lines);
    else {
      churn.set(parts[i++], lines);
      churn.set(parts[i++], lines);
    }
  }
  return churn;
}

/**
 * Change of each evidence path between `base` and `head`. A path is a file or a directory whose files aggregate:
 * churn sums over its files (deleted files count their verified lines, new files their added lines).
 * @param {string} root git repository root
 * @param {string} base verified revision
 * @param {string} head
 * @param {string[]} paths repository-relative
 * @returns {Record<string, Change>}
 */
export function evidenceChanges(root, base, head, paths) {
  if (!paths.length) return {};
  const { changed, added } = nameStatus(root, base, head);
  const churn = numstat(root, ["-M", base, head]);
  const baseLines = numstat(root, [EMPTY_TREE, base, "--", ...paths]);
  const baseFiles = nul(git(root, ["ls-tree", "-r", "-z", "--name-only", base, "--", ...paths])).filter(Boolean);
  /** @type {Record<string, Change>} */
  const out = {};
  for (const path of paths) {
    const files = baseFiles.filter(file => file === path || file.startsWith(`${path}/`));
    if (!files.length) {
      out[path] = { status: "added" };
      continue;
    }
    let lines = 0,
      total = 0,
      deleted = 0,
      renamed = 0;
    /** @type {Set<string>} */
    const targets = new Set();
    for (const file of files) {
      lines += baseLines.get(file) ?? 1;
      const change = changed.get(file);
      if (!change) continue;
      if (change.status === "D") {
        deleted++;
        total += baseLines.get(file) ?? 1;
        continue;
      }
      total += churn.get(file) ?? 1;
      if (change.status === "R" && change.to) {
        renamed++;
        const suffix = file.slice(path.length);
        targets.add(file === path ? change.to : change.to.endsWith(suffix) ? change.to.slice(0, change.to.length - suffix.length) : "");
      }
    }
    for (const file of added) if (file.startsWith(`${path}/`)) total += churn.get(file) ?? 1;
    const [renamedTo] = targets;
    if (deleted === files.length) out[path] = { status: "deleted", baseLines: lines };
    else if (renamed === files.length && targets.size === 1 && renamedTo) out[path] = { status: "renamed", renamedTo, added: total, deleted: 0, baseLines: lines };
    else out[path] = { status: total ? "modified" : "unchanged", added: total, deleted: 0, baseLines: lines };
  }
  debug("changes %s..%s: %o", base.slice(0, 12), head.slice(0, 12), out);
  return out;
}

// The configuration file (JSON, staleness.md "Configuration") merged over DEFAULTS; DEFAULTS when absent.
export function loadConfig(/** @type {string | undefined} */ file) {
  return resolveConfig(file ? JSON.parse(readFileSync(file, "utf8")) : {});
}

const toRepoPath = (/** @type {string} */ root, /** @type {string} */ path) => {
  const rel = relative(root, path).split(sep).join("/");
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? rel : "";
};

// The slide's rendering source: deck/<id>.js when present, else deck.js. Its changes are reported, never scored.
export function renderingDrift(/** @type {string} */ root, /** @type {string} */ base, /** @type {string} */ head, /** @type {string} */ deck, /** @type {string} */ id) {
  const own = join(deck, "deck", `${id}.js`);
  const file = toRepoPath(root, existsSync(own) ? own : join(deck, "deck.js"));
  if (!file) return [];
  const change = evidenceChanges(root, base, head, [file])[file];
  if (change.status === "unchanged" || change.status === "added") return [];
  return [{ path: file, status: change.status, churn: (change.added || 0) + (change.deleted || 0) }];
}

/**
 * Scores slides against `head`.
 * @param {{ slides: Slide[], root: string, head: string, now: Date | string, config: Config, deck?: string, positions?: Map<string, number> }} input
 * @returns {Row[]}
 */
export function scoreAll({ slides, root, head, now, config, deck, positions }) {
  return slides.map((slide, index) => {
    const evidence = slide.evidence;
    const base = evidence?.verified ? resolveRev(root, evidence.verified.rev) : null;
    const changes = base ? evidenceChanges(root, base, head, evidence?.dependencies.map(dep => dep.path) || []) : {};
    const result = scoreSlide({ evidence, changes, now, config, baseline: !evidence?.verified || !!base });
    if (evidence?.verified && evidence.bibliography !== researchFingerprint(slide)) {
      result.drift = result.score = 1;
      result.reasons.unshift("bibliography or claim links changed since verification");
    }
    const rendering = base && deck ? renderingDrift(root, base, head, deck, slide.id) : [];
    return { id: slide.id, heading: slide.heading, position: positions?.get(slide.id) ?? index + 1, frozen: slide.frozen ?? null, ...result, rendering };
  });
}

/**
 * Rewrites the `#### Evidence` field of each slide in `manifests` (id -> Evidence): in place, else before
 * `#### Rank`, else at the end of the slide section. Other text is unchanged.
 * @param {string} text
 * @param {Map<string, Evidence>} manifests
 * @param {{split?: boolean}} [options]
 */
export function writeEvidence(text, manifests, { split = false } = {}) {
  /** @type {string[]} */
  const out = [];
  /** @type {string | null} */
  let id = null;
  let skipping = false,
    fenced = false,
    written = false;
  const insert = (beforeRank = false) => {
    while (out.length && !out[out.length - 1].trim()) out.pop();
    out.push("", "#### Evidence", "", ...formatEvidence(/** @type {Evidence} */ (manifests.get(/** @type {string} */ (id)))).split("\n"));
    if (beforeRank || !split) out.push("");
    written = true;
  };
  for (const line of text.split("\n")) {
    if (!skipping && /^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const slide = !fenced && /^### .*\{#([^}]*)\}\s*$/.exec(line);
    if (slide || (!fenced && /^## /.test(line))) {
      if (id && manifests.has(id) && !written) insert();
      id = slide ? slide[1] : null;
      skipping = written = false;
      out.push(line);
      continue;
    }
    const field = !fenced && id && manifests.has(id) && /^#### (.+?)\s*$/.exec(line);
    if (field) {
      skipping = field[1] === "Evidence";
      if (skipping) continue;
      if (field[1] === "Rank" && !written) insert(true);
    }
    if (!skipping) out.push(line);
  }
  if (id && manifests.has(id) && !written) insert();
  if (out[out.length - 1] !== "") out.push("");
  return out.join("\n");
}

// Path-like tokens: a slash-separated path, or a name with a file extension.
const PATH_TOKEN = /[\w.@-]*(?:\/[\w.@-]+)+\/?|[\w@-][\w.@-]*\.[a-z][a-z0-9]{0,5}/gi;

// Dependency kind inferred from a path.
export function inferKind(/** @type {string} */ path) {
  const lower = path.toLowerCase();
  if (/(^|\/)(data|fixtures?|datasets?)(\/|$)/.test(lower) || /\.(csv|tsv|jsonl|ndjson|parquet|sqlite|db)$/.test(lower)) return "data";
  if (/\.(md|mdx|markdown|rst|txt|adoc)$/.test(lower) || /(^|\/)docs?(\/|$)/.test(lower)) return "docs";
  if (/(^|\/)\.[^/]+$/.test(lower) || /\.(json|ya?ml|toml|ini|cfg|conf|lock|env)$/.test(lower) || /(^|\/)(dockerfile|makefile)$/.test(lower)) return "config";
  return "code";
}

/**
 * Deterministic manifest inference: tracked files and directories named in the slide's public text and its deck
 * source. Only adds dependencies (sorted); never removes or reweights existing ones and keeps `verified`.
 * @param {{ slide: Slide, tracked: string[], source?: string, exclude?: Set<string> }} input
 * @returns {Evidence}
 */
export function inferManifest({ slide, tracked, source = "", exclude = new Set() }) {
  const files = new Set(tracked);
  const dirs = new Set();
  for (const file of tracked) for (let at = file.indexOf("/"); at > 0; at = file.indexOf("/", at + 1)) dirs.add(file.slice(0, at));
  const text = [slide.heading, slide.summary, slide.keywords.join(" "), slide.captions.join(" "), typeof slide.reading === "object" ? JSON.stringify(slide.reading) : "", source].join("\n");
  const existing = new Set(slide.evidence?.dependencies.map(dep => dep.path) || []);
  const found = new Set();
  for (const raw of text.match(PATH_TOKEN) || []) {
    const path = normalizePath(raw.replace(/^@/, ""));
    if (path && !exclude.has(path) && !existing.has(path) && (files.has(path) || dirs.has(path))) found.add(path);
  }
  const dependencies = [...(slide.evidence?.dependencies || []), ...[...found].sort().map(path => ({ kind: /** @type {any} */ (inferKind(path)), path }))];
  return { ...slide.evidence, dependencies };
}

const fmt = (/** @type {number} */ n) => n.toFixed(2);
const esc = (/** @type {unknown} */ t) => String(t ?? "").replace(/\|/g, "&#124;").replace(/\n/g, " ");

// The most informative reason: the first that is not the verification date.
export const headline = (/** @type {Row} */ r) => r.reasons.find(reason => !reason.startsWith("verified ")) || "no evidence changes";

// Markdown table of scored slides in the given order.
export function table(/** @type {Row[]} */ rows) {
  return [
    "| # | Slide | Score | Drift | Decay | Age | Verified | Changed | Rendering | Why |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...rows.map(
      (r, i) =>
        `| ${i + 1} | \`#${r.id}\`${r.frozen ? " (frozen)" : ""} ${esc(r.heading)} | ${fmt(r.score)} | ${fmt(r.drift)} | ${fmt(r.decay)} | ${r.ageDays ?? "–"} | ${r.verified ? `${r.verified.rev.slice(0, 7)} ${r.verified.date}` : "never"} | ${r.dependencies.filter(d => d.drift > 0).length}/${r.dependencies.length} | ${r.rendering.length ? "changed" : ""} | ${esc(headline(r))} |`,
    ),
  ].join("\n");
}

// Plain-text explanation of one slide's score.
export function explain(/** @type {Row} */ r, /** @type {Config} */ config) {
  const { drift: wd, decay: wt } = config.weights;
  return [
    `#${r.id} ${r.heading}${r.frozen ? ` (frozen: ${r.frozen})` : ""}`,
    r.verified
      ? `score ${fmt(r.score)} = (${wd} × drift ${fmt(r.drift)} + ${wt} × decay ${fmt(r.decay)}) / ${wd + wt}, clamped to [0, 1]`
      : `score ${fmt(r.score)}: never verified`,
    r.verified ? `verified ${r.verified.date} at ${r.verified.rev} (${r.ageDays} days ago; decay = 1 − 2^(−${r.ageDays}/${config.halfLifeDays}))` : "no verification baseline",
    "evidence (drift = Σ weight × drift / Σ weight):",
    ...(r.dependencies.length
      ? r.dependencies.map(d => `  ${d.kind} ${d.path} (weight ${d.weight}): ${d.status}${d.renamedTo ? ` → ${d.renamedTo}` : ""}${d.churn !== undefined ? `, ${d.churn} of ${d.baseLines} lines churned` : ""}; drift ${fmt(d.drift)}`)
      : ["  (none)"]),
    "rendering (not scored):",
    ...(r.rendering.length ? r.rendering.map(c => `  ${c.path}: ${c.status}, ${c.churn} lines churned`) : ["  (unchanged or not tracked)"]),
    "reasons:",
    ...r.reasons.map(reason => `  - ${reason}`),
  ].join("\n");
}

/**
 * The freshness workflow's selection: unfrozen slides scoring at least `threshold`, stalest first (ties in slide
 * order), at most `budget`.
 * @param {Row[]} rows
 * @param {{ budget: number, threshold: number }} limits
 */
export function select(rows, { budget, threshold }) {
  return rows
    .filter(r => !r.frozen && r.score >= threshold)
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .slice(0, Math.max(0, Math.floor(budget)));
}

/**
 * The Evidence after a successful verification at `rev` on `date`: follows renamed dependencies; deleted or missing
 * ones fail unless `prune` drops them.
 * @param {{ id: string, evidence?: Evidence, changes: Record<string, { status: string, renamedTo?: string }>, rev: string, date: string, prune?: boolean }} input
 * @returns {{ evidence: Evidence, notes: string[] }}
 */
export function rebaseline({ id, evidence, changes, rev, date, prune = false }) {
  /** @type {string[]} */
  const notes = [];
  const dependencies = [];
  for (const dep of evidence?.dependencies || []) {
    const change = changes[dep.path];
    if (change?.status === "deleted" || change?.status === "missing") {
      if (!prune) throw new Error(`#${id}: ${dep.kind} ${dep.path} ${change.status === "deleted" ? "was deleted" : "does not exist"} at ${rev.slice(0, 12)}; fix the manifest or pass --prune`);
      notes.push(`pruned ${dep.kind} ${dep.path}`);
    } else if (change?.status === "renamed" && change.renamedTo) {
      notes.push(`followed rename ${dep.path} → ${change.renamedTo}`);
      dependencies.push({ ...dep, path: change.renamedTo });
    } else dependencies.push(dep);
  }
  if (!dependencies.length) notes.push("no evidence dependencies: only temporal decay will apply");
  return { evidence: { verified: { rev, date }, dependencies }, notes };
}

/**
 * Inventory rows for story/check.mjs and the build's --check summary: every slide scored, stalest first.
 * Returns null when the slides file is outside a git work tree.
 * @param {{ slides: Slide[], file: string, deck?: string, config?: Config, now?: Date | string }} input
 * @returns {Row[] | null}
 */
export function inventory({ slides, file, deck, config = resolveConfig(), now = new Date() }) {
  const top = git(dirname(file), ["rev-parse", "--show-toplevel"], { quiet: true });
  if (!top) return null;
  const root = top.trim();
  const head = resolveRev(root, "HEAD");
  if (!head) return null;
  return scoreAll({ slides, root, head, now, config, deck }).sort((a, b) => b.score - a.score || a.position - b.position);
}

const USAGE = [
  "usage: staleness.mjs score [--ids a,b] [--json]",
  "       staleness.mjs explain <id> [--json]",
  "       staleness.mjs select [--budget N] [--threshold T] [--json]",
  "       staleness.mjs manifest [--ids a,b] [--write]",
  "       staleness.mjs verify --ids a,b [--rev REV] [--date YYYY-MM-DD] [--prune] [--allow-frozen]",
  "common: [--slides FILE] [--deck DIR] [--root DIR] [--config FILE] [--head REV] [--now YYYY-MM-DD]",
].join("\n");

export function main(argv = process.argv.slice(2), log = console.log) {
  const [cmd, ...rest] = argv;
  const { values: o, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      slides: { type: "string" },
      deck: { type: "string" },
      root: { type: "string" },
      config: { type: "string" },
      head: { type: "string" },
      now: { type: "string" },
      ids: { type: "string" },
      json: { type: "boolean" },
      budget: { type: "string" },
      threshold: { type: "string" },
      write: { type: "boolean" },
      rev: { type: "string" },
      date: { type: "string" },
      prune: { type: "boolean" },
      "allow-frozen": { type: "boolean" },
    },
  });
  if (!["score", "explain", "select", "manifest", "verify"].includes(cmd)) {
    log(USAGE);
    return cmd && cmd !== "help" && cmd !== "--help" ? 1 : 0;
  }
  /** @type {ReturnType<typeof loadLayout> | null} */
  let layout = null;
  if (!o.slides || !o.deck || !o.config) {
    try {
      layout = loadLayout();
    } catch (error) {
      if (!o.slides) throw error;
    }
  }
  const file = resolve(o.slides ?? /** @type {ReturnType<typeof loadLayout>} */ (layout).slides);
  const deck = o.deck ? resolve(o.deck) : layout?.deck;
  const config = loadConfig(o.config ?? /** @type {any} */ (layout)?.staleness);
  const root = resolve(o.root ?? git(dirname(file), ["rev-parse", "--show-toplevel"]).trim());
  const head = resolveRev(root, o.head ?? "HEAD");
  if (!head) throw new Error(`cannot resolve --head ${o.head ?? "HEAD"} in ${root}`);
  if (o.now && !DATE.test(o.now)) throw new Error(`--now must be YYYY-MM-DD, got ${o.now}`);
  const now = o.now ?? new Date();
  const text = readSlidesMarkdown(file);
  const slides = loadSlides(file);
  const byId = new Map(slides.map(slide => [slide.id, slide]));
  const positions = new Map(slides.map((slide, index) => [slide.id, index + 1]));
  const ids = o.ids ? o.ids.split(",").map(id => id.trim()).filter(Boolean) : null;
  for (const id of ids || []) if (!byId.has(id)) throw new Error(`unknown slide id "${id}"`);
  debug("%s: %d slides, root %s, head %s", cmd, slides.length, root, head.slice(0, 12));

  if (cmd === "score" || cmd === "explain" || cmd === "select") {
    const target = positionals[0];
    if (cmd === "explain" && (!target || !byId.has(target))) throw new Error(`explain needs a slide id${target ? `; unknown "${target}"` : ""}`);
    const chosen = cmd === "explain" ? [target] : ids;
    const subset = chosen ? slides.filter(slide => chosen.includes(slide.id)) : slides;
    const rows = scoreAll({ slides: subset, root, head, now, config, deck, positions }).sort((a, b) => b.score - a.score || a.position - b.position);
    if (cmd === "explain") log(o.json ? JSON.stringify(rows[0], null, 2) : explain(rows[0], config));
    else if (cmd === "score") log(o.json ? JSON.stringify(rows, null, 2) : table(rows));
    else {
      const budget = o.budget !== undefined ? Number(o.budget) : config.budget;
      const threshold = o.threshold !== undefined ? Number(o.threshold) : config.threshold;
      if (!Number.isFinite(budget) || budget < 0) throw new Error(`--budget must be a non-negative number, got ${o.budget}`);
      if (!Number.isFinite(threshold)) throw new Error(`--threshold must be a number, got ${o.threshold}`);
      const selected = select(rows, { budget, threshold }).map(r => {
        const changed = r.dependencies.filter(d => d.drift > 0);
        const paths = [...new Set(changed.flatMap(d => (d.renamedTo ? [d.path, d.renamedTo] : [d.path])))];
        const review = r.verified && changed.length && resolveRev(root, r.verified.rev) ? `git diff -M ${r.verified.rev} ${head} -- ${paths.join(" ")}` : null;
        return { ...r, changed: changed.map(d => d.path), review };
      });
      if (o.json) log(JSON.stringify({ head, budget, threshold, selected, frozen: rows.filter(r => r.frozen).map(r => r.id) }, null, 2));
      else {
        log(selected.length ? table(selected) : `nothing to review: no unfrozen slide scores at least ${threshold}`);
        for (const r of selected) log(`#${r.id}: ${r.review ?? (r.verified ? "no evidence diff; review the claims for age" : "never verified; review every claim and its manifest")}`);
      }
    }
    return 0;
  }

  const store = (/** @type {Map<string, Evidence>} */ manifests) => {
    const next = writeEvidence(text, manifests, { split: !!slides[0]?.sourceFile });
    parseSlides(next, file);
    writeSlidesMarkdown(file, next, text);
  };
  if (cmd === "manifest") {
    const tracked = nul(git(root, ["ls-files", "-z"])).filter(Boolean);
    const exclude = new Set(slideSourceFiles(file).map(path => toRepoPath(root, path)));
    if (deck) exclude.add(toRepoPath(root, join(deck, "deck.js")));
    const manifests = new Map();
    for (const slide of slides) {
      if (ids ? !ids.includes(slide.id) : slide.frozen) continue;
      const own = deck ? join(deck, "deck", `${slide.id}.js`) : "";
      if (own) exclude.add(toRepoPath(root, own));
      const evidence = inferManifest({ slide, tracked, source: own && existsSync(own) ? readFileSync(own, "utf8") : "", exclude });
      const before = slide.evidence?.dependencies.length || 0;
      const added = evidence.dependencies.slice(before);
      if (added.length) manifests.set(slide.id, evidence);
      log(`#${slide.id}: ${added.length} new of ${evidence.dependencies.length} dependencies`);
      for (const dep of added) log(`  + ${dep.kind}: ${dep.path}`);
    }
    if (o.write && manifests.size) {
      store(manifests);
      log(`wrote ${manifests.size} Evidence fields in ${file}`);
    } else if (manifests.size) log("dry run: pass --write to store them");
    return 0;
  }

  if (!ids) throw new Error("verify needs --ids a,b (the slides whose claims were just verified)");
  const rev = resolveRev(root, o.rev ?? "HEAD");
  if (!rev) throw new Error(`cannot resolve --rev ${o.rev ?? "HEAD"}`);
  const date = o.date ?? new Date().toISOString().slice(0, 10);
  if (!DATE.test(date)) throw new Error(`--date must be YYYY-MM-DD, got ${date}`);
  const atRev = nul(git(root, ["ls-tree", "-r", "-z", "--name-only", rev])).filter(Boolean);
  const exists = (/** @type {string} */ path) => atRev.some(f => f === path || f.startsWith(`${path}/`));
  const manifests = new Map();
  /** @type {string[]} */
  const notes = [];
  for (const id of ids) {
    const slide = /** @type {Slide} */ (byId.get(id));
    if (slide.frozen && !o["allow-frozen"]) throw new Error(`#${id} is frozen (${slide.frozen}); pass --allow-frozen only when the request names it`);
    const evidence = slide.evidence;
    const base = evidence?.verified ? resolveRev(root, evidence.verified.rev) : null;
    const paths = evidence?.dependencies.map(dep => dep.path) || [];
    /** @type {Record<string, { status: string, renamedTo?: string }>} */
    const changes = base ? evidenceChanges(root, base, rev, paths) : {};
    for (const path of paths) {
      const change = changes[path];
      if (change?.status !== "deleted" && !exists(change?.status === "renamed" && change.renamedTo ? change.renamedTo : path)) changes[path] = { status: "missing" };
    }
    const next = rebaseline({ id, evidence, changes, rev, date, prune: !!o.prune });
    const bibliography = researchFingerprint(slide);
    if (bibliography) next.evidence.bibliography = bibliography;
    manifests.set(id, next.evidence);
    notes.push(`#${id}: verified at ${rev.slice(0, 12)} on ${date}${next.notes.length ? ` (${next.notes.join("; ")})` : ""}`);
  }
  store(manifests);
  notes.forEach(note => log(note));
  log(`stored ${manifests.size} verification baselines in ${file}`);
  return 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`staleness: ${/** @type {Error} */ (error).message}`);
    process.exitCode = 2;
  }
}
