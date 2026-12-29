#!/usr/bin/env node
// Static inventory of runtime engines and hand-drawn primitives in slide scripts (engine-first.md).
// Usage: node <skill-dir>/story/engines.mjs [--deck DIR] [--min-svg N] [--json] [id ...]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { tokenizeJS } from "../build/lint.js";
import { isMain } from "../is-main.mjs";

/** Hand-drawn primitives (SVG node or Canvas path call sites) at which a slide with no engine needs a recorded decision. */
export const SVG_BUDGET = 20;

// Patterns match the token stream produced by `code()` below: tokens joined by one space,
// short identifier-like strings kept as "value", other strings collapsed to "S".
// `detect` reads the raw tokens where nesting matters.
/** @type {Record<string, { job: string, guide: string, patterns: RegExp[], detect?: (tokens: ReturnType<typeof tokenizeJS>) => boolean }>} */
export const RUNTIME_ENGINES = {
  "animation-graph": { job: "Timing shared by marks, sound, shaders, 3D and simulations", guide: "animation-graph.md",
    patterns: [/\bgraph : (?:\d|\{[^}]*?\b(?:signals|tracks|operators|render|shader|scene3D|sim|cycleMs) :)/] },
  viz: { job: "Computed chart and layout geometry (plot, matrix, field, dynamics, flow, hierarchy, multivariate, sets, math, decision, CracktroD3)",
    guide: "visualization-engines.md", patterns: [/\bCracktro(?:Viz|D3) \. /] },
  plot: { job: "Scales, axes and statistical marks", guide: "data-story-apis.md", patterns: [/\bCracktroPlot \. /] },
  diagram: { job: "Routed architecture, workflow, lifecycle, sequence and tree diagrams", guide: "technical-diagrams.md",
    patterns: [/\bCracktroDiagram \. /] },
  aw: { job: "Workflow nodes and wires", guide: "slide-patterns-timeline.md", patterns: [/\baw \. [a-zA-Z]+ \(/] },
  icons: { job: "Semantic technology and role icons", guide: "icons.md", patterns: [/\bicon : "[a-z0-9-]+\.[a-z0-9.-]+"/, /\bCracktroIconRegistry\b/] },
  sim: { job: "Seeded simulations and statistical workers", guide: "simulator.md",
    patterns: [/\bCracktroSim \. /, /\bsim(?:Band|Panel) \(/, /\bsims : \{/] },
  dynamics: { job: "State-space trajectories, fields and basins", guide: "dynamics.md", patterns: [/\bCracktroDynamics \. /] },
  physics: { job: "Rigid-body motion and collisions", guide: "simulator-physics.md", patterns: [/\bPhysics2D\b/, /\bcreateWorld \(/] },
  sketch: { job: "Hand-drawn explanations, predictions and annotations", guide: "sketch.md", patterns: [/\bCracktroSketch \. /] },
  "3d": { job: "Depth, interiors, scale and camera beats", guide: "cracktro3d.md",
    patterns: [/\bCracktro3D \. /, /\bscene3D [:(]/, /\blazyEngine \( "3d"/] },
  cad: { job: "Mechanical parts, housings, blueprints and exploded assemblies", guide: "cracktrocad.md",
    patterns: [/\bCracktroCAD \. /, /\blazyEngine \( "cad"/], detect: declaresCad },
  shaders: { job: "GPU fields, flows and material effects", guide: "shaders.md",
    patterns: [/\bCracktroShaders \. /, /\bshader [:(]/, /\blazyEngine \( "shader"/] },
  voxels: { job: "Bounded volumes, sections and propagation", guide: "voxels.md", patterns: [/\bCracktroVoxels \. /] },
  "graph-viewer": { job: "Large node-link graphs and tours", guide: "graph.md",
    patterns: [/\bCracktroGraph \. /, /\blazyEngine \( "graph"/] },
  kinetic: { job: "Animated code and text", guide: "kinetic.md", patterns: [/\bCracktroKinetic \. /, /\blazyEngine \( "kinetic"/] },
  treemap: { job: "Weighted trees", guide: "treemap.md", patterns: [/\bCracktroTreemap \. /] },
};
export const RUNTIME_ENGINE_IDS = Object.keys(RUNTIME_ENGINES);

/** Whether a `scene3D: { ... }` literal has its own `cad` key, in any property order. */
function declaresCad(tokens) {
  const open = []; // one entry per open bracket: is it a scene3D literal?
  for (const [i, t] of tokens.entries()) {
    if (["{", "[", "("].includes(t.text)) open.push(t.text === "{" && tokens[i - 1]?.text === ":" && tokens[i - 2]?.text === "scene3D");
    else if (["}", "]", ")"].includes(t.text)) open.pop();
    else if (open.at(-1) && (t.value ?? t.text) === "cad" && ["{", ","].includes(tokens[i - 1].text) &&
      (tokens[i + 1]?.text === ":" || (!t.string && [",", "}"].includes(tokens[i + 1]?.text)))) return true;
  }
  return false;
}

function code(tokens) {
  return tokens.map(t => {
    if (!t.string) return t.text;
    return typeof t.value === "string" && /^[\w.-]{1,40}$/.test(t.value) ? `"${t.value}"` : '"S"';
  }).join(" ");
}

/**
 * Inventory one slide script.
 * @param {string} source
 * @returns {{ engines: string[], svg: number }}
 */
export function scanSource(source) {
  const tokens = tokenizeJS(source);
  const text = code(tokens);
  const engines = RUNTIME_ENGINE_IDS.filter(id => RUNTIME_ENGINES[id].patterns.some(p => p.test(text)) || RUNTIME_ENGINES[id].detect?.(tokens));
  // Call sites, not rendered nodes: kit `s("tag", ...)`, createElementNS and Canvas path or text calls.
  const svg = (text.match(/(?<!\. )\bs \( "/g) ?? []).length +
    (text.match(/\bcreateElementNS \(/g) ?? []).length +
    (text.match(/\. (?:arc|ellipse|lineTo|moveTo|bezierCurveTo|quadraticCurveTo|fillRect|strokeRect|rect|fillText|strokeText) \(/g) ?? []).length;
  return { engines, svg };
}

/**
 * A slide needs a recorded engine decision when it hand-draws many primitives without any engine.
 * @param {{ engines: string[], svg: number }} scan
 * @param {number} [budget]
 */
export function needsDecision(scan, budget = SVG_BUDGET) {
  return scan.svg >= budget && !scan.engines.some(id => id !== "icons");
}

/**
 * Validate an optional dossier `engines` record.
 * @param {unknown} value
 * @param {{ publish?: boolean }} [options] publication rejects TODO placeholders
 * @returns {string[]}
 */
export function engineRecordErrors(value, { publish = false } = {}) {
  if (value === undefined) return [];
  const record = /** @type {{ considered?: unknown, reason?: unknown }} */ (value);
  const errors = [];
  const { considered, reason } = record && typeof record === "object" && !Array.isArray(record) ? record : {};
  if (!Array.isArray(considered) || !considered.length || new Set(considered).size !== considered.length ||
      !considered.every(id => RUNTIME_ENGINE_IDS.includes(/** @type {string} */ (id))))
    errors.push(`engines.considered[] needs distinct runtime engines from: ${RUNTIME_ENGINE_IDS.join(", ")}`);
  if (typeof reason !== "string" || !reason.trim() || (publish && /^\s*TODO\b/i.test(reason)))
    errors.push("engines.reason must explain which engines paint, compute or time this slide and why hand-drawn primitives remain");
  return errors;
}

/**
 * Gate one slide: engines in use, or a dossier decision explaining the bespoke drawing.
 * @param {{ engines: string[], svg: number }} scan
 * @param {unknown} record dossier `engines`
 * @param {number} [budget]
 * @returns {{ ok: boolean, message: string }}
 */
export function engineGate(scan, record, budget = SVG_BUDGET) {
  const used = scan.engines.length ? scan.engines.join(", ") : "none";
  const summary = `${used}; ${scan.svg} hand-drawn primitives`;
  if (!needsDecision(scan, budget)) return { ok: true, message: summary };
  const errors = record === undefined ? ["no dossier engines record"] : engineRecordErrors(record, { publish: true });
  if (!errors.length && /** @type {{ considered: string[] }} */ (record).considered.length >= 2)
    return { ok: true, message: `${summary}; bespoke drawing justified in dossier engines` };
  return { ok: false, message: `${summary} (budget ${budget}) and ${errors[0] ?? "fewer than two engines considered"}; ` +
    "adopt an engine from engine-first.md or record engines.considered (≥2) and engines.reason" };
}

function slideFile(deck, id) {
  const file = join(deck, "deck", `${id}.js`);
  return existsSync(file) ? file : undefined;
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      deck: { type: "string" }, "min-svg": { type: "string" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(`Usage: node <skill-dir>/story/engines.mjs [--deck DIR] [--min-svg N] [--json] [id ...]
List runtime engines and hand-drawn SVG or Canvas call sites per slide. Flags slides with at least N (default ${SVG_BUDGET})
hand-drawn primitives and no engine. Static heuristic: review indirect helpers by hand.`);
    return 0;
  }
  const budget = values["min-svg"] === undefined ? SVG_BUDGET : Number(values["min-svg"]);
  if (!Number.isInteger(budget) || budget < 1) throw new Error("--min-svg must be a positive integer");
  const layout = loadLayout(findLayoutRoot(process.cwd()));
  const deck = values.deck ?? layout.deck;
  const ids = positionals.length ? positionals : loadSlides(layout.slides).map(s => s.id);
  const rows = ids.map(id => {
    const file = slideFile(deck, id);
    if (!file) return { id, file: null, engines: [], svg: 0, flagged: false };
    const scan = scanSource(readFileSync(file, "utf8"));
    return { id, file, ...scan, flagged: needsDecision(scan, budget) };
  });
  if (values.json) console.log(JSON.stringify(rows, null, 2));
  else {
    console.log("| Slide | Engines | Hand-drawn | Flag |\n|---|---|---|---|");
    for (const r of rows) console.log(`| ${r.id} | ${r.file ? r.engines.join(", ") || "none" : "(no slide file)"} | ${r.svg} | ${r.flagged ? "engine-free" : ""} |`);
    const withEngine = rows.filter(r => r.engines.some(id => id !== "icons")).length;
    const flagged = rows.filter(r => r.flagged).length;
    console.log(`\n${withEngine} of ${rows.length} slides use a runtime engine; ${flagged} engine-free slides exceed ${budget} hand-drawn primitives.`);
  }
  return 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  }
}
