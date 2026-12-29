#!/usr/bin/env node
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { isDefinition } from "../build/visualization.js";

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

function checkRankProgress(history, event) {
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
    const history = text.trim().split("\n").filter(Boolean).map(line => JSON.parse(line))
      .filter(row => row.run === run && row.phase === "rank");
    const previous = history.at(-1);
    const expected = !previous ? event.round === 0 && event.status !== "started"
      : previous.status === "started" ? event.round === previous.round && event.status !== "started"
        : previous.status === "incomplete" && !["budget-exhausted", "stalled"].includes(previous.reason) &&
          event.round === previous.round + 1 && event.status === "started";
    if (!expected) throw new Error("Rank events require a baseline, then a start and verdict per round, without retrying a stopped run");
    checkRankProgress(history, event);
  }
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify({ version: 1, ...event, run })}\n`, "utf8");
}

/**
 * Builds a Rank verdict event from `rank.mjs rank --summary` output and its `--json` rows.
 * Positions follow the canonical slide list; `slots` maps moved IDs to their baseline slot.
 * Requested minimums are not derived: add `requested-minimum` to an item's criteria yourself.
 */
export function rankVerdict({ run, round, revision, summary, ranked, slides, ids, slots = {} }) {
  const order = slides.map(slide => slide.id);
  const finale = slides.filter(slide => !isDefinition(slide)).at(-1)?.id;
  const rows = new Map(ranked.filter(row => !row.frozen).map(row => [row.id, row]));
  const finaleMiss = rows.get(finale)?.total < 90;
  const quiet = summary.liveness?.pass === false ? summary.liveness.longestQuiet : [];
  const attempted = ids?.length ? ids : [...rows.keys()];
  const has = (list, id) => (list ?? []).some(item => (item?.id ?? item) === id);
  const items = attempted.map(id => {
    const position = order.indexOf(id) + 1;
    if (!position) throw new Error(`Rank slide ${id} is not in the slide list`);
    const slot = slots[id];
    const row = rows.get(id);
    const base = slot && slot !== position ? { position, slot } : { position };
    if (!row || has(summary.missing, id)) return { ...base, criteria: ["missing"] };
    const criteria = [
      has(summary.below, id) && "floor",
      !summary.distributionPass && has(summary.belowTarget, id) && "target",
      has(summary.boringnessFailures, id) && "boringness",
      id === finale && finaleMiss && "finale",
      (has(summary.liveness?.chartFailures, id) || has(quiet, id)) && "liveness",
    ].filter(Boolean);
    return { ...base, score: row.total, criteria };
  });
  const gaps = items.some(item => item.criteria.includes("missing"));
  const pass = !gaps && !finaleMiss && !summary.below?.length && summary.distributionPass && !summary.boringnessFailures?.length &&
    !summary.missing?.length && summary.liveness?.pass === true && items.every(item => !item.criteria.length);
  const rank = Object.fromEntries(["min", "median", "ranked", "targetCount", "targetRequired"]
    .filter(key => Number.isFinite(summary[key])).map(key => [key, summary[key]]));
  if (typeof summary.liveness?.pass === "boolean") rank.liveness = summary.liveness.pass;
  rank.slides = items;
  return {
    run, phase: "rank", status: pass ? "passed" : gaps ? "blocked" : "incomplete",
    ...(pass ? {} : { reason: gaps ? "missing-evidence" : "gate-miss" }),
    ...(revision ? { revision } : {}), round, rank,
  };
}

const usage = `Usage: node <skill-dir>/story/generation-log.mjs --deck DIR < event.json
       node <skill-dir>/story/generation-log.mjs --deck DIR --rank-verdict --run UUID --round N
         --summary FILE --ranked FILE [--ids ID,...] [--slot ID=N ...] [--revision SHA] [--slides FILE] [--dry-run]

Append one generation event to DIR/${generationLogPath} (sole writer; validates rounds and stalls).

--rank-verdict builds the Rank verdict from rank.mjs output instead of stdin:
  --summary FILE  JSON line printed by \`rank.mjs rank --summary\`
  --ranked FILE   Rows written by that command's --json FILE
  --ids LIST      Attempted slides this round (default: every ranked slide, for the baseline)
  --slot ID=N     Baseline slot of a slide that has moved (repeatable)
  --slides FILE   Canonical slide list (default: DIR's .github/cracktro.md layout)
  --dry-run       Print the event without appending it
Status is passed, incomplete (gate-miss) or blocked (missing-evidence). Requested
minimums are not derived; edit a --dry-run event and pipe it in instead.`;

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      deck: { type: "string" }, help: { type: "boolean", short: "h" }, "rank-verdict": { type: "boolean" },
      run: { type: "string" }, round: { type: "string" }, summary: { type: "string" }, ranked: { type: "string" },
      ids: { type: "string" }, slot: { type: "string", multiple: true }, revision: { type: "string" },
      slides: { type: "string" }, "dry-run": { type: "boolean" },
    } });
    if (values.help) {
      console.log(usage);
    } else {
      if (!values.deck?.trim()) throw new Error(usage);
      let event;
      if (values["rank-verdict"]) {
        if (!values.run || values.round === undefined || !values.summary || !values.ranked)
          throw new Error("--rank-verdict needs --run, --round, --summary and --ranked");
        const json = file => JSON.parse(readFileSync(file, "utf8"));
        const summaryText = readFileSync(values.summary, "utf8").trim().split("\n").filter(Boolean).at(-1);
        const slots = Object.fromEntries((values.slot ?? []).map(pair => {
          const [id, slot] = pair.split("=");
          if (!id || !/^[1-9]\d*$/.test(slot ?? "")) throw new Error(`--slot must be ID=N: ${pair}`);
          return [id, Number(slot)];
        }));
        event = rankVerdict({
          run: values.run, round: Number(values.round), revision: values.revision,
          summary: JSON.parse(summaryText), ranked: json(values.ranked),
          slides: loadSlides(values.slides ?? loadLayout(values.deck).slides),
          ids: values.ids?.split(",").map(id => id.trim()).filter(Boolean), slots,
        });
      } else {
        try {
          event = JSON.parse(readFileSync(0, "utf8"));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          throw new Error("Expected one generation event as JSON on stdin");
        }
      }
      if (values["dry-run"]) console.log(JSON.stringify(event));
      else appendGenerationEvent(values.deck, event);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
