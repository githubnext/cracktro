#!/usr/bin/env node
// Deterministic Story Rank refinement planner. It reads current evidence and the
// generation log; it never judges, edits slides, approves or appends events.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { loadLayout } from "../build/layout.js";
import { parseArgs } from "node:util";
import { RANK_FLOOR, RANK_TARGET } from "../build/rank.js";
import { isMain } from "../is-main.mjs";
import { rankSlotStates, readGenerationLog, validateGenerationEvent } from "./generation-log.mjs";
import { main as rank } from "./rank.mjs";

export const FINALE_MIN = 90;
export const MAX_ROUNDS = 3;

const USAGE = `Usage: node <skill-dir>/story/refinement.mjs plan --journal FILE --run UUID --current BUNDLE
  [--previous BUNDLE] [--deck DIR] [--root DIR] [--slots id:slot,...]
  [--reviews rank-report.json [--rows ranked.json] | --scores FILE --author HANDLE --reviewers HANDLES [--metaphors FILE]]

Reads verify/integrated.mjs bundles (directories with manifest.json), the
rank.mjs rank --summary --report output and its --json rows, and the tracked
generation log. Prints one JSON plan: decision, targets, journal events to
append after acceptance, evidence invalidation and the required refresh.
--scores takes adjudicated rows with revision per ID, writes ranked.json and
rank-report.json in the current bundle and requires --previous after baseline.`;

const readJson = file => JSON.parse(readFileSync(file, "utf8"));
const unique = list => [...new Set(list)];

export function loadBundle(dir) {
  const manifest = readJson(join(dir, "manifest.json"));
  let records = [];
  if (manifest.artifacts?.reviewerInputs) records = readJson(manifest.artifacts.reviewerInputs).records ?? [];
  return { manifest, records };
}

export async function rankBundle({ current, previous, history, run, dir, slides, scores, author, reviewers, metaphors }) {
  const { requestedSha: revision, artifacts } = current.manifest;
  if (!current.records.length || current.manifest.status !== "complete" || current.manifest.liveness?.status !== "passed")
    throw new Error("--scores needs a complete passing --all bundle");
  const last = history.findLast(row => row.run === run && row.phase === "rank");
  if (last && (!previous?.records.length || previous.manifest.status !== "complete" ||
      previous.manifest.liveness?.status !== "passed" || previous.manifest.requestedSha === revision ||
      (last.status === "started" && last.revision && previous.manifest.requestedSha !== last.revision)))
    throw new Error("After baseline, supply --previous with the complete bundle used to start this round");
  const path = resolve(dir, "ranked.json");
  const reportPath = resolve(dir, "rank-report.json");
  if ([path, reportPath].includes(resolve(scores))) throw new Error("Keep --scores separate from ranked.json and rank-report.json");
  const lines = [];
  // A low score is valid planner input. Rank still validates identities, rubric and liveness.
  const code = await rank(["rank", "--summary", "--report", "--fresh", "--records", artifacts.records,
    "--slides", slides, "--scores", scores, "--revision", revision, "--author", author,
    "--reviewers", reviewers, "--liveness", artifacts.liveness, "--json", path,
    ...(metaphors ? ["--metaphors", metaphors] : [])], line => lines.push(line));
  if (code) throw new Error(lines.join("\n"));
  const report = JSON.parse(lines[0]);
  writeFileSync(reportPath, `${lines[0]}\n`, { mode: 0o600 });
  return { report, rows: readJson(path) };
}

// Classify changed repository paths between two audited revisions.
export function classifyChanges(files, { deck = "", ids = [] } = {}) {
  const prefix = deck && deck !== "." ? `${deck.replace(/\/+$/, "")}/` : "";
  const known = new Set(ids);
  const changes = [];
  for (const file of files) {
    const inDeck = !prefix || file.startsWith(prefix);
    const local = inDeck ? file.slice(prefix.length) : file;
    const slide = /^deck\/([\w.-]+)\.(js|css)$/.exec(local);
    if (slide && known.has(slide[1])) {
      changes.push({ kind: slide[2] === "js" ? "interaction" : "geometry", ids: [slide[1]], file });
    } else if (/(?:^|\/)(?:slides(?:\/[\w.-]+)?\.md|slides\/[\w./-]+\.md)$/.test(file)) {
      changes.push({ kind: "copy", file });
    } else if (inDeck && /\.(?:css|js|mjs|html)$/.test(local)) {
      changes.push({ kind: "shared", file });
    } else if (/(?:^|\/)(?:images\.json|bibliography[\w.-]*|references?[\w.-]*|evidence[\w./-]*|data\/[\w./-]+)$/i.test(file)) {
      changes.push({ kind: "evidence", file });
    } else if (/(?:^|\/)\.github\/cracktro-generation\.jsonl$/.test(file)) {
      continue;
    } else {
      changes.push({ kind: "unknown", file });
    }
  }
  return changes;
}

// Decide which current slides need fresh captures and independent judgment.
export function invalidate({ previous = [], current = [], files = [], deck = "" }) {
  const order = current.map(record => record.id);
  if (!previous.length) {
    return { scope: "deck", reason: "missing-previous-evidence", changes: [], rejudge: order, interaction: true, layout: true, editorial: true };
  }
  const before = new Map(previous.map(record => [record.id, record]));
  const changes = classifyChanges(files, { deck, ids: order });
  const kinds = new Set(changes.map(change => change.kind));
  if (kinds.has("shared") || kinds.has("unknown")) {
    return { scope: "deck", reason: kinds.has("shared") ? "shared-change" : "unknown-dependency", changes,
      rejudge: order, interaction: true, layout: true, editorial: kinds.has("unknown") };
  }
  const rejudge = new Set(changes.flatMap(change => change.ids ?? []));
  for (const record of current) {
    const prior = before.get(record.id);
    if (!prior || !record.fingerprint || prior.fingerprint !== record.fingerprint) rejudge.add(record.id);
  }
  const priorOrder = previous.map(record => record.id).filter(id => order.includes(id));
  const kept = order.filter(id => before.has(id));
  const reordered = kept.some((id, i) => priorOrder[i] !== id);
  if (reordered) {
    changes.push({ kind: "reorder" });
    kept.forEach((id, i) => {
      if (priorOrder[i] === id) return;
      const at = order.indexOf(id);
      for (const neighbor of [order[at - 1], id, order[at + 1]]) if (neighbor) rejudge.add(neighbor);
    });
  }
  if (kinds.has("evidence")) {
    return { scope: "deck", reason: "evidence-change", changes, rejudge: order, interaction: false, layout: false, editorial: true };
  }
  return {
    scope: "slides",
    reason: rejudge.size ? "slide-local" : "unchanged",
    changes,
    rejudge: order.filter(id => rejudge.has(id)),
    interaction: kinds.has("interaction"),
    layout: kinds.has("geometry") || kinds.has("copy") || reordered,
    editorial: kinds.has("copy") || reordered,
  };
}

function failingSlides(rows, finaleId, liveness) {
  const scored = rows.filter(row => !row.frozen);
  const required = Math.ceil(scored.length * 0.8);
  let deficit = required - scored.filter(row => row.total >= RANK_TARGET).length;
  const failures = new Map();
  const add = (row, criterion) => {
    const item = failures.get(row.id) ?? { row, criteria: [] };
    if (!item.criteria.includes(criterion)) item.criteria.push(criterion);
    failures.set(row.id, item);
  };
  for (const row of scored) {
    if (row.total < RANK_FLOOR) add(row, "floor");
    if (row.boringness >= 2) add(row, "boringness");
    if (row.id === finaleId && row.total < FINALE_MIN) add(row, "finale");
  }
  for (const { row } of failures.values()) if (row.total < RANK_TARGET) deficit--;
  for (const row of [...scored].sort((a, b) => a.total - b.total)) {
    if (deficit <= 0 || row.total >= RANK_TARGET) break;
    if (failures.has(row.id)) continue;
    add(row, "target");
    deficit--;
  }
  for (const { row, criteria } of failures.values()) if (row.total < RANK_TARGET && !criteria.includes("target")) criteria.push("target");
  if (liveness && liveness.pass === false) {
    for (const id of liveness.chartFailures ?? []) {
      const row = scored.find(item => item.id === id);
      if (row) add(row, "liveness");
    }
  }
  return failures;
}

function threshold(criteria) {
  if (criteria.includes("finale")) return FINALE_MIN;
  if (criteria.includes("target")) return RANK_TARGET;
  if (criteria.includes("floor")) return RANK_FLOOR;
  return RANK_TARGET;
}

export function planRefinement({ run, history = [], previous = null, current, report = null, rows = null, files = [], deck = "", slots = {} }) {
  const revision = current.manifest.requestedSha;
  const records = current.records;
  const order = records.map(record => record.id);
  const position = id => order.indexOf(id) + 1;
  const slotOf = id => slots[id] ?? position(id);
  const rankHistory = history.filter(row => row.run === run && row.phase === "rank");
  const last = rankHistory.at(-1);
  const invalidation = invalidate({ previous: previous?.records ?? [], current: records, files, deck });
  const base = { run, revision, round: last ? last.round : 0, invalidation };
  const stop = (decision, reason, extra = {}) => ({ ...base, decision, reason, targets: [], ...extra });

  if (current.manifest.status !== "complete") {
    return stop("repair-verification", current.manifest.firstFailure?.message ?? "integrated verification did not pass",
      { refresh: { verifier: true, independentReview: false } });
  }
  if (current.manifest.liveness?.status === "incomplete") {
    return stop("verify", "full-deck extract missing; rerun integrated verification with --all",
      { refresh: { fullDeckExtract: true, independentReview: true } });
  }
  const finaleId = [...records].reverse().find(record => record.kind === "slide")?.id;
  const needReview = (reason, ids = invalidation.rejudge) => stop("review", reason, {
    refresh: { fullDeckExtract: false, independentReview: true, minReviewers: 2, ids, finale: finaleId,
      context: "resume the band reviewer ids from the previous round; replace only unavailable reviewers" },
  });
  if (!report || !rows) return needReview("no current independent review");
  if (report.revision?.toLowerCase() !== revision.toLowerCase()) return needReview("stale review: rank report revision differs from the current bundle");
  if (!Array.isArray(report.reviewers) || report.reviewers.length < 2) return needReview("fewer than two independent reviewers");
  if (report.missing?.length) return needReview("unscored slides", report.missing);
  const byId = new Map(rows.map(row => [row.id, row]));
  const unknownRows = order.filter(id => records.find(r => r.id === id)?.kind === "slide" && !byId.has(id));
  if (unknownRows.length) return needReview("rows omit current slides", unknownRows);

  const failures = failingSlides(rows, finaleId, report.liveness);
  const deckLiveness = report.liveness?.pass === false;
  const verdictSlides = items => items.map(({ row, criteria }) => ({
    position: position(row.id), ...(slotOf(row.id) !== position(row.id) && { slot: slotOf(row.id) }),
    score: row.total, criteria,
  }));
  const summary = rows.filter(row => !row.frozen);
  const totals = summary.map(row => row.total).sort((a, b) => a - b);
  const median = !totals.length ? undefined : totals.length % 2 ? totals[(totals.length - 1) / 2]
    : Math.round((totals[totals.length / 2 - 1] + totals[totals.length / 2]) * 5) / 10;
  const rankFields = {
    min: totals[0], median, ranked: summary.length,
    targetCount: summary.filter(row => row.total >= RANK_TARGET).length,
    targetRequired: Math.ceil(summary.length * 0.8),
    ...(typeof report.liveness?.pass === "boolean" && { liveness: report.liveness.pass }),
  };

  // Verdict for the baseline or the attempted round, with every attempt reviewed.
  let verdict = null;
  const journal = {};
  const pendingRound = !last ? 0 : last.status === "started" ? last.round : null;
  const passing = failures.size === 0 && !deckLiveness;
  if (pendingRound !== null) {
    const attempted = pendingRound === 0 ? summary.map(row => row.id)
      : (last.rank?.slides ?? []).map(item => order.find(id => slotOf(id) === (item.slot ?? item.position))).filter(Boolean);
    const verdictRows = unique([...attempted, ...failures.keys()]).map(id => ({ row: byId.get(id), criteria: failures.get(id)?.criteria ?? [] }))
      .filter(item => item.row);
    const exhausted = !passing && pendingRound >= MAX_ROUNDS;
    verdict = {
      run, phase: "rank", status: passing ? "passed" : "incomplete", revision, round: pendingRound,
      ...(passing ? {} : { reason: exhausted ? "budget-exhausted" : "gate-miss" }),
      rank: { ...rankFields, slides: verdictSlides(verdictRows) },
    };
    validateGenerationEvent(history, verdict);
    journal.verdict = verdict;
  }
  const settled = verdict ? [...history, verdict] : history;
  const latest = verdict ?? last;
  const round = latest.round;
  if (passing) return { ...stop("gates-met", "all Rank, finale and liveness gates met on the current revision", { journal }), round, nextAction: "final-handoff" };
  if (latest.status !== "incomplete" || ["budget-exhausted", "stalled"].includes(latest.reason)) {
    return { ...stop("stop", latest.reason ?? `last verdict ${latest.status}`, { journal }), round };
  }
  const nextRound = round + 1;
  if (nextRound > MAX_ROUNDS) return { ...stop("stop", "budget-exhausted", { journal }), round };
  const { states } = rankSlotStates(settled.filter(row => row.run === run && row.phase === "rank"));
  const targets = [], stopped = [];
  for (const { row, criteria } of [...failures.values()].sort((a, b) => position(a.row.id) - position(b.row.id))) {
    const state = states.get(slotOf(row.id));
    if (state?.stopped) {
      stopped.push(row.id);
      continue;
    }
    const approach = state?.needsReset ? "concept-reset" : criteria.includes("floor") ? "remake" : "targeted";
    targets.push({ id: row.id, position: position(row.id), slot: slotOf(row.id), reason: criteria[0], criteria,
      score: row.total, required: threshold(criteria), approach });
  }
  if (!targets.length) {
    return { ...stop("stop", deckLiveness && !failures.size ? "deck liveness failed without slide targets; revise inert bands" : "stalled", { journal, stopped }), round };
  }
  const start = {
    run, phase: "rank", status: "started", revision, round: nextRound,
    rank: { slides: targets.map(item => ({ position: item.position, ...(item.slot !== item.position && { slot: item.slot }), approach: item.approach })) },
  };
  try {
    validateGenerationEvent(settled, start);
  } catch (error) {
    return { ...stop("stop", `journal rejects the next round: ${error.message}`, { journal, stopped }), round };
  }
  journal.start = start;
  const ids = targets.map(item => item.id);
  return {
    ...base,
    round: nextRound,
    decision: "refine",
    reason: verdict?.reason ?? "gate-miss",
    targets,
    stopped,
    journal,
    refresh: {
      receipts: ids,
      mosaic: ids,
      fullDeckExtract: true,
      independentReview: true,
      minReviewers: 2,
      reviewIds: unique([...ids, ...invalidation.rejudge]),
      finale: finaleId,
      context: "resume the band reviewer ids that found each defect; send current-revision paths only",
    },
    nextAction: "accept-journal-start-then-resume-producers",
  };
}

function changedFiles(root, from, to) {
  return execFileSync("git", ["-C", root, "diff", "--name-only", `${from}..${to}`], { encoding: "utf8" })
    .split("\n").filter(Boolean);
}

if (isMain(import.meta.url)) {
  try {
    const [command, ...args] = process.argv.slice(2);
    const { values } = parseArgs({ args, options: {
      journal: { type: "string" }, run: { type: "string" }, current: { type: "string" }, previous: { type: "string" },
      reviews: { type: "string" }, rows: { type: "string" }, deck: { type: "string" }, root: { type: "string" },
      scores: { type: "string" }, author: { type: "string" }, reviewers: { type: "string" }, metaphors: { type: "string" },
      slots: { type: "string" }, help: { type: "boolean" },
    } });
    if (values.help) {
      console.log(USAGE);
    } else {
      if (command !== "plan" || !values.journal || !values.run || !values.current) throw new Error(USAGE);
      const current = loadBundle(values.current);
      const previous = values.previous ? loadBundle(values.previous) : null;
      if (values.scores ? (!values.author || !values.reviewers || values.reviews || values.rows)
        : (values.author || values.reviewers || values.metaphors)) throw new Error(USAGE);
      const root = values.root ?? current.manifest.inputs?.root ?? process.cwd();
      const top = execFileSync("git", ["-C", root, "rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
      const files = previous ? changedFiles(top, previous.manifest.requestedSha, current.manifest.requestedSha) : [];
      const deck = values.deck ?? relative(top, loadLayout(root).deck);
      const slots = Object.fromEntries((values.slots ?? "").split(",").filter(Boolean).map(pair => {
        const [id, slot] = pair.split(":");
        if (!id || !/^[1-9]\d*$/.test(slot ?? "")) throw new Error("--slots expects id:slot pairs");
        return [id, Number(slot)];
      }));
      const history = readGenerationLog(values.journal);
      const run = values.run.toLowerCase();
      let report = values.reviews ? readJson(values.reviews) : null;
      const rowsFile = values.rows ?? report?.path;
      let rows = rowsFile ? readJson(rowsFile) : null;
      if (values.scores) {
        if (execFileSync("git", ["-C", top, "rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== current.manifest.requestedSha)
          throw new Error("--scores requires the audited revision at HEAD");
        ({ report, rows } = await rankBundle({ ...values, run, history, current, previous,
          dir: values.current, slides: loadLayout(root).slides }));
      }
      const plan = planRefinement({ run, history, previous, current, report, rows, files, deck, slots });
      console.log(JSON.stringify(plan, null, 2));
      if (!["refine", "gates-met", "review", "verify"].includes(plan.decision)) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
