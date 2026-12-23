#!/usr/bin/env node
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

export const generationLogPath = ".github/cracktro-generation.jsonl";

const phases = ["discovery", "synthesis", "story", "design", "production", "integration", "verification", "rank", "pages-staging", "publishing", "completion"];
const statuses = ["started", "passed", "incomplete", "blocked", "skipped"];
const reasons = ["missing-evidence", "gate-miss", "stalled", "budget-exhausted", "check-failed", "not-requested", "not-applicable"];
const criteria = ["floor", "target", "boringness", "finale", "requested-minimum", "liveness", "missing", "stale"];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const sha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const shape = (value, keys) => value && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).every(key => keys.includes(key));
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
const optional = (value, check) => value === undefined || check(value);
const score = value => Number.isFinite(value) && value >= 0 && value <= 100;
const slide = value => shape(value, ["position", "score", "criteria", "approach"]) && integer(value.position, 1) &&
  optional(value.score, score) &&
  optional(value.criteria, list => Array.isArray(list) && list.every(item => criteria.includes(item))) &&
  optional(value.approach, item => ["targeted", "remake", "concept-reset"].includes(item));
const rank = value => shape(value, ["min", "median", "ranked", "targetCount", "targetRequired", "liveness", "slides"]) &&
  ["min", "median"].every(key => optional(value[key], score)) &&
  ["ranked", "targetCount", "targetRequired"].every(key => optional(value[key], item => integer(item, 0))) &&
  optional(value.liveness, item => typeof item === "boolean") &&
  optional(value.slides, list => Array.isArray(list) && list.every(slide));

export function appendGenerationEvent(deckRoot, event) {
  if (!shape(event, ["run", "phase", "status", "reason", "revision", "round", "rank"]) ||
      typeof event.run !== "string" || !uuid.test(event.run) ||
      !phases.includes(event.phase) || !statuses.includes(event.status) ||
      !optional(event.reason, item => reasons.includes(item)) ||
      !optional(event.revision, item => typeof item === "string" && sha.test(item)) ||
      (event.phase === "rank" ? !integer(event.round, 0, 3) || !optional(event.rank, rank)
        : event.round !== undefined || event.rank !== undefined)) {
    throw new Error("Invalid generation event; use only the documented fields and privacy-safe values");
  }
  const file = join(deckRoot, generationLogPath);
  const run = event.run.toLowerCase();
  if (event.phase === "rank") {
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const previous = text.trim().split("\n").filter(Boolean).map(line => JSON.parse(line))
      .filter(row => row.run === run && row.phase === "rank").at(-1);
    const expected = !previous ? event.round === 0 && event.status !== "started"
      : previous.status === "started" ? event.round === previous.round && event.status !== "started"
        : previous.status === "incomplete" && previous.reason !== "budget-exhausted" &&
          event.round === previous.round + 1 && event.status === "started";
    if (!expected) throw new Error("Rank events require a baseline, then a start and verdict per round, without retrying a stopped run");
  }
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify({ version: 1, ...event, run })}\n`, "utf8");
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
