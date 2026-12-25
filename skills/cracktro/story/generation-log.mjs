#!/usr/bin/env node
import { mkdirSync, readFileSync } from "node:fs";
import { appendJsonLine } from "../append-jsonl.mjs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

export const generationLogPath = ".github/cracktro-generation.jsonl";

const phases = ["discovery", "synthesis", "story", "design", "production", "integration", "verification", "rank", "pages-staging", "publishing", "completion"];
const statuses = ["started", "passed", "incomplete", "blocked", "skipped"];
const reasons = ["missing-evidence", "gate-miss", "stalled", "budget-exhausted", "check-failed", "not-requested", "not-applicable"];
const criteria = ["floor", "target", "boringness", "finale", "requested-minimum", "liveness", "missing", "stale"];
const qualityCriteria = ["boringness", "liveness"];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const sha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const shape = (value, keys) => value && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).every(key => keys.includes(key));
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
const optional = (value, check) => value === undefined || check(value);
const score = value => Number.isFinite(value) && value >= 0 && value <= 100;
const slideSlot = item => item.slot ?? item.position;
const slide = value => shape(value, ["position", "slot", "score", "criteria", "approach"]) && integer(value.position, 1) &&
  optional(value.slot, item => integer(item, 1)) &&
  optional(value.score, score) &&
  optional(value.criteria, list => Array.isArray(list) && list.every(item => criteria.includes(item))) &&
  optional(value.approach, item => ["targeted", "remake", "concept-reset"].includes(item));
const rank = value => shape(value, ["min", "median", "ranked", "targetCount", "targetRequired", "liveness", "slides"]) &&
  ["min", "median"].every(key => optional(value[key], score)) &&
  ["ranked", "targetCount", "targetRequired"].every(key => optional(value[key], item => integer(item, 0))) &&
  optional(value.liveness, item => typeof item === "boolean") &&
  optional(value.slides, list => Array.isArray(list) && list.every(slide) &&
    new Set(list.map(slideSlot)).size === list.length &&
    new Set(list.map(item => item.position)).size === list.length);
const reviewed = item => Number.isFinite(item?.score) && Array.isArray(item.criteria) &&
  !item.criteria.some(criterion => criterion === "missing" || criterion === "stale");

export function rankSlotStates(history) {
  const states = new Map();
  let attempts = [];
  for (const row of history) {
    const slides = row.rank?.slides ?? [];
    if (row.status === "started") {
      attempts = slides;
      continue;
    }
    const approaches = new Map(attempts.map(item => [slideSlot(item), item.approach]));
    for (const item of slides) {
      const slot = slideSlot(item);
      const prior = states.get(slot);
      const approach = approaches.get(slot);
      const stalled = approach && reviewed(item) && item.criteria.length > 0 &&
        (item.score <= prior?.best || qualityCriteria.some(criterion =>
          prior?.current.criteria?.includes(criterion) && item.criteria.includes(criterion)));
      states.set(slot, {
        current: item,
        best: Math.max(prior?.best ?? -Infinity, reviewed(item) ? item.score : -Infinity),
        needsReset: approach ? stalled : prior?.needsReset,
        stopped: prior?.stopped || (stalled && approach === "concept-reset"),
      });
    }
    attempts = [];
  }
  return { states, attempts };
}

function checkRankProgress(history, event) {
  const { states, attempts } = rankSlotStates(history);
  const slides = event.rank?.slides ?? [];
  if (event.status === "started") {
    if (!slides.length || slides.some(item => !item.approach || item.score !== undefined || item.criteria !== undefined)) {
      throw new Error("A Rank round start must name each attempted slide and its approach, without verdicts");
    }
    for (const item of slides) {
      const slot = slideSlot(item);
      const state = states.get(slot);
      if (!reviewed(state?.current) || !state.current.criteria.length)
        throw new Error(`Rank slide slot ${slot} needs a current failing review before refinement`);
      if (state.stopped) throw new Error(`Rank slide slot ${slot} stalled after a concept reset; stop refining it`);
      if (state.needsReset && item.approach !== "concept-reset")
        throw new Error(`Rank slide slot ${slot} stalled; the next attempt must be a concept reset`);
    }
  } else {
    if (slides.some(item => item.approach))
      throw new Error("Record refinement approaches on round starts, not verdicts");
    if (event.status === "incomplete" || event.status === "passed") {
      const results = new Map(slides.map(item => [slideSlot(item), item]));
      for (const item of attempts) {
        const slot = slideSlot(item);
        if (!reviewed(results.get(slot)))
          throw new Error(`Rank slide slot ${slot} needs a current score and criteria; record a blocked verdict if evidence is missing`);
      }
    }
  }
}

export function readGenerationLog(file) {
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (text && !text.endsWith("\n")) throw new Error("Generation log has an unterminated tail; inspect it before appending");
  return text.split("\n").filter(Boolean).map(line => JSON.parse(line));
}

// Throws when appending the event would be rejected; never writes.
export function validateGenerationEvent(rows, event) {
  if (!shape(event, ["run", "phase", "status", "reason", "revision", "round", "rank"]) ||
      typeof event.run !== "string" || !uuid.test(event.run) ||
      !phases.includes(event.phase) || !statuses.includes(event.status) ||
      !optional(event.reason, item => reasons.includes(item)) ||
      !optional(event.revision, item => typeof item === "string" && sha.test(item)) ||
      (event.phase === "rank" ? !integer(event.round, 0, 3) || !optional(event.rank, rank)
        : event.round !== undefined || event.rank !== undefined)) {
    throw new Error("Invalid generation event; use only the documented fields and privacy-safe values");
  }
  const run = event.run.toLowerCase();
  if (event.phase === "rank") {
    const history = rows.filter(row => row.run === run && row.phase === "rank");
    const previous = history.at(-1);
    const expected = !previous ? event.round === 0 && event.status !== "started"
      : previous.status === "started" ? event.round === previous.round && event.status !== "started"
        : previous.status === "incomplete" && !["budget-exhausted", "stalled"].includes(previous.reason) &&
          event.round === previous.round + 1 && event.status === "started";
    if (!expected) throw new Error("Rank events require a baseline, then a start and verdict per round, without retrying a stopped run");
    checkRankProgress(history, event);
  }
}

export function appendGenerationEvent(deckRoot, event) {
  const file = join(deckRoot, generationLogPath);
  validateGenerationEvent(event?.phase === "rank" ? readGenerationLog(file) : [], event);
  const run = event.run.toLowerCase();
  mkdirSync(dirname(file), { recursive: true });
  appendJsonLine(file, { version: 1, ...event, run });
}

const label = { discovery: "Discovery", synthesis: "Synthesis", story: "Story", design: "Design", production: "Production",
  integration: "Integration", verification: "Verification", rank: "Rank", "pages-staging": "Pages staging",
  publishing: "Publishing", completion: "Completion" };

// Privacy-safe milestones from the tracked log: only whitelisted fields, short run and revision.
export function summarizeGenerationLog(rows, { run } = {}) {
  const valid = rows.filter(row => row && typeof row.run === "string" && uuid.test(row.run) &&
    phases.includes(row.phase) && statuses.includes(row.status));
  const id = (run ?? valid.at(-1)?.run)?.toLowerCase();
  if (!id) return { run: null, events: 0, phases: [], blocked: [], rank: null, next: "start: no generation events" };
  const seen = new Set();
  const events = valid.filter(row => row.run === id).filter(row => {
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const latest = new Map();
  const revisions = new Map();
  for (const row of events) {
    latest.set(row.phase, row);
    if (row.revision) revisions.set(row.phase, row.revision.toLowerCase());
  }
  const summary = {
    run: id.slice(0, 8),
    events: events.length,
    duplicates: valid.filter(row => row.run === id).length - events.length,
    phases: phases.filter(phase => latest.has(phase)).map(phase => {
      const row = latest.get(phase);
      return { phase, status: row.status, ...(row.reason && { reason: row.reason }), ...(row.revision && { revision: row.revision.slice(0, 12) }) };
    }),
    blocked: phases.filter(phase => latest.get(phase)?.status === "blocked"),
    rank: null,
    warnings: [],
  };
  const rankRows = events.filter(row => row.phase === "rank");
  if (rankRows.length) {
    const last = rankRows.at(-1);
    const verdict = rankRows.filter(row => row.status !== "started").at(-1);
    const rank = verdict?.rank ?? {};
    const failing = (rank.slides ?? []).filter(item => item.criteria?.length)
      .map(item => ({ position: item.position, ...(item.score !== undefined && { score: item.score }), criteria: item.criteria }));
    summary.rank = {
      round: last.round,
      status: last.status,
      ...(last.reason && { reason: last.reason }),
      ...Object.fromEntries(["min", "median", "ranked", "targetCount", "targetRequired", "liveness"]
        .filter(key => rank[key] !== undefined).map(key => [key, rank[key]])),
      failing,
      ...(last.status === "started" && { attempts: (last.rank?.slides ?? []).map(item => ({ position: item.position, approach: item.approach })) }),
    };
    if (verdict && verdict.status !== "blocked" && rank.min === undefined) summary.warnings.push("rank verdict lacks scores");
    const verified = revisions.get("verification");
    if (verdict?.revision && verified && verdict.revision.toLowerCase() !== verified) {
      summary.warnings.push("rank verdict revision differs from the latest verification");
    }
  }
  const completion = latest.get("completion");
  const rank = summary.rank;
  summary.next = completion?.status === "passed" ? "done"
    : summary.blocked.length ? `resolve blocker: ${summary.blocked.map(phase => label[phase]).join(", ")}`
      : !rank ? `continue after ${label[events.at(-1).phase]}`
        : rank.status === "started" ? `review round ${rank.round}, then record its verdict`
          : rank.status === "passed" ? "final gates and handoff"
            : ["budget-exhausted", "stalled"].includes(rank.reason) || rank.round >= 3 ? "stop: report incomplete Rank"
              : rank.status === "incomplete" ? `refine round ${rank.round + 1} of 3` : `continue after ${label.rank}`;
  return summary;
}

export function formatGenerationSummary(summary) {
  if (!summary.run) return summary.next;
  const lines = [`Run ${summary.run}${summary.rank ? ` · ${summary.rank.round ? `Refinement ${summary.rank.round}` : "Baseline"}` : ""}`];
  lines.push(`Phases: ${summary.phases.map(item => `${label[item.phase]} ${item.status}${item.reason ? ` (${item.reason})` : ""}`).join(" · ")}`);
  const rank = summary.rank;
  if (rank) {
    const parts = [`round ${rank.round} ${rank.status}${rank.reason ? ` (${rank.reason})` : ""}`];
    if (rank.min !== undefined) parts.push(`min ${rank.min}`);
    if (rank.median !== undefined) parts.push(`median ${rank.median}`);
    if (rank.targetCount !== undefined && rank.targetRequired !== undefined) parts.push(`85+ ${rank.targetCount}/${rank.targetRequired} required`);
    if (rank.liveness !== undefined) parts.push(`liveness ${rank.liveness ? "pass" : "fail"}`);
    lines.push(`Rank: ${parts.join(" · ")}`);
    if (rank.failing.length) {
      lines.push(`Remaining: ${rank.failing.map(item => `#${item.position}${item.score !== undefined ? ` ${item.score}` : ""} (${item.criteria.join(", ")})`).join("; ")}`);
    }
  }
  for (const warning of summary.warnings) lines.push(`Warning: ${warning}`);
  lines.push(`Next: ${summary.next}`);
  return lines.join("\n");
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      deck: { type: "string" }, journal: { type: "string" }, run: { type: "string" }, json: { type: "boolean" },
    } });
    if (positionals[0] === "summary") {
      if (positionals.length !== 1 || (!values.journal && !values.deck)) {
        throw new Error("Usage: node generation-log.mjs summary (--journal FILE | --deck DIR) [--run UUID] [--json]");
      }
      if (values.run && !uuid.test(values.run)) throw new Error("--run must be the run UUID");
      const summary = summarizeGenerationLog(readGenerationLog(values.journal ?? join(values.deck, generationLogPath)), { run: values.run });
      console.log(values.json ? JSON.stringify(summary) : formatGenerationSummary(summary));
    } else {
      if (positionals.length || !values.deck?.trim() || values.journal || values.run || values.json) {
        throw new Error("Usage: node generation-log.mjs --deck DIR < event.json");
      }
      let event;
      try {
        event = JSON.parse(readFileSync(0, "utf8"));
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        throw new Error("Expected one generation event as JSON on stdin");
      }
      appendGenerationEvent(values.deck, event);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
