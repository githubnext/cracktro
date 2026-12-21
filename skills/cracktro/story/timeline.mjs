import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";

const behaviors = ["static", "decorative", "reveal", "evidence", "computation", "exploration"];
const dispositions = ["exploited", "alternative", "rejected", "missed", "infeasible", "unknown"];
const text = value => typeof value === "string" && value.trim().length > 0;
const boolean = value => typeof value === "boolean";
const seconds = value => Number.isFinite(value) && value >= 0;

function only(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !fields.includes(key))) throw new Error("Unexpected timeline field or record");
}

function counts(values) {
  return Object.fromEntries(Object.entries(Object.groupBy(values, value => value))
    .map(([key, entries]) => [key, entries.length]));
}

function runs(rows, classify) {
  const groups = [];
  let previous;
  for (const row of rows) {
    const key = classify(row);
    if (key) {
      if (key !== previous) groups.push({ key, ids: [], seconds: 0 });
      groups.at(-1).ids.push(row.id);
      groups.at(-1).seconds += row.seconds;
    }
    previous = key;
  }
  return groups.filter(group => group.ids.length > 1);
}

export function timeline(rows) {
  const ids = new Set();
  const discoveries = [], switches = [];
  let elapsed = 0, lastDiscovery, lastMode;
  for (const row of rows) {
    only(row, ["id", "role", "activity", "purpose", "mechanic", "significance", "payoff", "evidence",
      "seconds", "cognitive", "visual", "interaction", "content", "progress", "discovery", "bridge",
      "alternative", "behavior", "mode"]);
    if (!["id", "role", "activity", "purpose", "mechanic", "significance", "payoff", "evidence"]
      .every(key => text(row[key])) || ids.has(row.id) || !seconds(row.seconds) ||
      !["cognitive", "visual", "interaction"].every(key => [0, 1, 2, 3].includes(row[key])) ||
      !["content", "progress", "discovery", "bridge", "alternative"].every(key => boolean(row[key])) ||
      !behaviors.includes(row.behavior) || !["explain", "explore", "other"].includes(row.mode))
      throw new Error(`Invalid timeline scene: ${row.id}`);
    ids.add(row.id);
    if (row.mode !== "other") {
      if (lastMode && lastMode !== row.mode) switches.push(row.id);
      lastMode = row.mode;
    }
    elapsed += row.seconds;
    if (row.discovery) {
      discoveries.push({ id: row.id, end: elapsed, gap: lastDiscovery == null ? null : elapsed - lastDiscovery });
      lastDiscovery = elapsed;
    }
  }
  const content = rows.filter(row => row.content);
  const intensity = row => Math.max(row.cognitive, row.visual, row.interaction);
  const categories = counts(content.map(row => JSON.stringify([row.activity, row.purpose])));
  return {
    rows, seconds: elapsed, discoveries, switches,
    missingBridges: rows.slice(1).filter(row => !row.bridge).map(row => row.id),
    intensity: counts(rows.map(intensity)),
    high: runs(rows, row => intensity(row) === 3 && "high"),
    demanding: runs(rows, row => row.cognitive === 3 && "demanding"),
    stalled: runs(rows, row => !row.progress && "stalled"),
    repeated: runs(rows, row => row.content && row.mechanic),
    similar: runs(rows, row => row.content && JSON.stringify([row.activity, row.purpose])),
    categories, mechanics: counts(content.map(row => row.mechanic)),
    alternatives: content.filter(row => row.alternative).map(row => row.id),
    entropyBits: content.length ? Object.values(categories).reduce((sum, count) => {
      const p = count / content.length;
      return sum - p * Math.log2(p);
    }, 0) : null,
    semantic: { distribution: counts(content.map(row => row.behavior)),
      meaningful: content.filter(row => behaviors.indexOf(row.behavior) >= 2).length, applicable: content.length },
  };
}

export function opportunities(inventory, decisions) {
  if (!Array.isArray(inventory) || !decisions || typeof decisions !== "object" || Array.isArray(decisions))
    throw new Error("Invalid opportunity inventory or decisions");
  const ids = new Set();
  const rows = inventory.map(item => {
    only(item, ["id", "band", "benefit", "engine", "reviewer"]);
    if (![item.id, item.band, item.benefit, item.engine, item.reviewer].every(text) || ids.has(item.id))
      throw new Error("Invalid opportunity inventory");
    ids.add(item.id);
    const decision = Object.hasOwn(decisions, item.id) ? decisions[item.id] : { status: "unknown" };
    only(decision, ["status", "reason"]);
    const pending = decision.status === "unknown" && decision.reason === undefined;
    if (!dispositions.includes(decision.status) || (!pending && !text(decision.reason)))
      throw new Error(`Invalid decision: ${item.id}`);
    return { ...item, status: decision.status, reason: decision.reason };
  });
  if (Object.keys(decisions).some(id => !ids.has(id))) throw new Error("Opportunity outside inventory");
  const pin = createHash("sha256").update(JSON.stringify(rows.map(
    ({ id, band, benefit, engine, reviewer, status }) => [id, band, benefit, engine, reviewer,
      ["unknown", "infeasible"].includes(status) ? status : "feasible"]))).digest("hex");
  return { pin, rows, distribution: counts(rows.map(row => row.status)),
    addressed: rows.filter(row => ["exploited", "alternative"].includes(row.status)).length,
    feasible: rows.filter(row => !["unknown", "infeasible"].includes(row.status)).length };
}

export function diagnose(input) {
  only(input, ["version", "revision", "channel", "bands", "inventory", "decisions", "pin"]);
  const { version, revision, channel, bands, inventory, decisions, pin } = input;
  if (version !== 1 || !text(revision) || !["plan", "agent", "human-observation", "human-report"].includes(channel) ||
      !Array.isArray(bands) || !bands.length || new Set(bands.map(b => b.id)).size !== bands.length ||
      bands.some(b => !text(b.id) || !Array.isArray(b.rows) || !b.rows.length))
    throw new Error("Invalid experience scope");
  for (const band of bands) {
    only(band, ["id", "rows", "attempts"]);
    if (band.attempts !== undefined && !Array.isArray(band.attempts)) throw new Error("Invalid attempts");
  }
  const coverage = opportunities(inventory, decisions);
  if (pin !== undefined && pin !== coverage.pin) throw new Error("Changed opportunity inventory");
  if (inventory.some(item => !bands.some(b => b.id === item.band))) throw new Error("Unknown opportunity band");
  if (channel === "plan" && bands.some(b => b.attempts?.length)) throw new Error("Observed attempts in plan");
  return { version, revision, channel, coverage,
    bands: bands.map(({ id, rows, attempts = [] }) => ({ id, ...timeline(rows), outcomes: observations(attempts) })),
    deck: timeline(bands.flatMap(b => b.rows)), outcomes: observations(bands.flatMap(b => b.attempts ?? [])) };
}

// One channel and scope per call. No participant identifiers or free-text responses.
export function observations(attempts) {
  const probes = ["perceived", "predict", "alternatives", "hypothesis", "boundary", "consequence",
    "question", "resolution", "support", "limits", "transfer", "coherence", "journey", "synthesis",
    "curious", "appeal", "progression", "rushed", "slow", "friction", "fatigue", "monotony", "overload",
    "weakTransition", "satisfying", "continue", "motifUseful", "staticLoss"];
  const actions = ["unaided", "help", "recovered", "reset", "alternate"];
  const interactive = attempts.filter(a => a.interactive);
  function summarize(rows, fields) {
    return Object.fromEntries(fields.map(key => {
      const measured = rows.filter(row => row[key] != null);
      if (!measured.every(row => boolean(row[key]))) throw new Error(`Invalid observation: ${key}`);
      return [key, { yes: measured.filter(row => row[key]).length, measured: measured.length,
        missing: rows.length - measured.length }];
    }));
  }

  for (const a of attempts) {
    only(a, [...probes, ...actions, "interactive", "discovery", "firstSeconds", "errors", "correct",
      "assisted", "grader", "task"]);
    if (!boolean(a.interactive) || !boolean(a.discovery) ||
      (a.task != null && !text(a.task)) || (a.grader != null && !text(a.grader)) ||
      (!a.interactive && [...actions, "firstSeconds", "errors"].some(key => a[key] != null)) ||
      (a.firstSeconds != null && !seconds(a.firstSeconds)) ||
      (a.errors != null && (!Number.isSafeInteger(a.errors) || a.errors < 0)) ||
      (a.correct != null && (!a.discovery || !boolean(a.correct) || !text(a.grader))) ||
      (a.assisted != null && !boolean(a.assisted))) throw new Error("Invalid attempt");
  }
  const tasks = attempts.filter(a => a.discovery);
  const graded = tasks.filter(a => boolean(a.correct));
  return {
    discovery: { attempted: tasks.length, correct: graded.filter(a => a.correct).length,
      incorrect: graded.filter(a => !a.correct).length, unmeasured: tasks.length - graded.length,
      byHelp: counts(graded.map(a => `${a.correct ? "correct" : "incorrect"}:${a.assisted ?? "unknown"}`)) },
    probes: summarize(attempts, probes),
    interaction: { applicable: interactive.length, ...summarize(interactive, actions),
      firstSeconds: interactive.map(a => a.firstSeconds ?? null), errors: interactive.map(a => a.errors ?? null) },
  };
}

if (isMain(import.meta.url)) {
  const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
  console.log(JSON.stringify(diagnose(input), null, 2));
}
