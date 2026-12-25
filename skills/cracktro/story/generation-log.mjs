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

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { deck: { type: "string" } } });
    if (!values.deck?.trim()) throw new Error("Usage: node generation-log.mjs --deck DIR < event.json");
    let event;
    try {
      event = JSON.parse(readFileSync(0, "utf8"));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error("Expected one generation event as JSON on stdin");
    }
    appendGenerationEvent(values.deck, event);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
