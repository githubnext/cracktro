#!/usr/bin/env node
// Validates cracktro story dossiers (storytelling.md) and the deck-wide story inventory.
// Usage: node <skill-dir>/story/check.mjs [--deck DIR] [--inventory] [--slides FILE] [--tours FILE] [--mode MODE] [--json] [dir-or-file ...];
// include deck.json for deck-wide checks. Empty default directories fall through to scratch dossiers.
//   --deck DIR       deck directory (default: the host layout's `deck`)
//   --inventory      print the dossier inventory table, the visualization inventory of the slides file, then the slide staleness inventory
//   --visuals        print only the visualization inventory (no dossiers are loaded)
//   --slides FILE    slides file for the visualization inventory (default: the layout's `slides`)
//   --tours FILE     JSON { "<tour>": ["slide-id", ...] } (export: CracktroDeck.deck().tourSlides(name) per tours() entry)
//   --mode MODE      analytical, editorial or experimental (default: the layout's `visualization`, else editorial)
//   --json           print the visualization inventory as JSON instead of Markdown; stdout holds only that JSON
//                    (the dossier table and summary go to stderr)
// Visualization inventory warnings print as "warning: visual: ..." and never fail the run.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { RANK_FLOOR, RANK_TARGET, RUBRIC, boringness, summarizeRanks, total as rankTotal } from "../build/rank.js";
import { loadSlides } from "../build/slides.js";
import { inspectBands } from "../build/deck.js";
import { tokenizeJS } from "../build/lint.js";
import CracktroViz from "../engine/viz.js";
import { isMain } from "../is-main.mjs";
import { engineRecordErrors } from "./engines.mjs";
import { inventory as staleInventory, loadConfig as loadStalenessConfig, table as stalenessTable } from "../staleness/staleness.mjs";
import {
  ANALYTICAL_INTENTS,
  CUSTOM_KEYS,
  NARRATIVE_PATTERNS,
  SPATIAL_RECIPES,
  TECHNIQUES as VISUAL_TECHNIQUES,
  VISUAL_SCORES,
  VISUALIZATION_MODES,
  VOCABULARY,
  isDefinition,
  renderVisualInventory,
  visualInventory,
  vocabularyError,
} from "../build/visualization.js";

export { ANALYTICAL_INTENTS, NARRATIVE_PATTERNS, SPATIAL_RECIPES, VISUAL_TECHNIQUES, VISUAL_SCORES, VISUALIZATION_MODES };
export { ANIMATIONS, COMPOSITIONS, DEVICES, SLIDE_TYPES } from "../build/visualization.js";
export const VISUAL_ENGINES = CracktroViz.engines;

export const PATTERNS = ["transformation", "accumulation", "discovery", "struggle", "breakthrough", "prevention", "evolution", "irony", "trade-off", "unfinished"];
export const STRUCTURES = ["aristotelian", "reversal", "recognition", "tension", "labov", "in-medias-res", "nonlinear", "parallel"];
export const TECHNIQUES = ["extended-metaphor", "personification", "juxtaposition", "foreshadowing", "motif", "callback", "defamiliarization", "irony", "metonymy", "specificity"];
export const LEVELS = ["mechanism", "context", "activity", "outcome", "impact"];
export const MECHANICS = ["composition", "typography", "animation", "transition", "visualization", "interaction", "revelation", "pacing", "evidence", "audio"];
export const CONCEPT_SCORES = ["intent", "mapping", "evidence", "surprise", "comprehension", "originality", "feasibility"];
export const REVIEW_SCORES = ["intent", "mechanism", "grounding", "significance", "metaphor", "delight", "visual", "originality", "honesty", "coherence"];
const CAUSAL = /\b(because|caus(?:ed|es|ing)|prevent(?:ed|s)|led to|leads to|thanks to|saved|resulted in|due to|therefore|drove)\b/i;
// Match causal uses of common connectors without treating date-based "since" or "once per" as causal.
const IMPLIED_CAUSAL = [
  /\b(?:more|less|fewer|higher|lower|increased|decreased|rose|fell|improved|worsened|grew|shrank)\b.{0,80}\bas\b/i,
  /\bsince\s+(?!\d{1,4}\b|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b)/i,
  /\bso\s+(?=(?:more|less|fewer|higher|lower|increased|decreased|rose|fell|improved|worsened|grew|shrank)\b)/i,
  /\bonce\b(?!\s+per\b)(?=.{0,100}\b(?:then|,|so|more|less|fewer|higher|lower|increased|decreased|rose|fell|improved|worsened|grew|shrank)\b)/i,
];
const causal = text => CAUSAL.test(text) || IMPLIED_CAUSAL.some(pattern => pattern.test(text));
const STARS = [5, 7, 9, 11];
const STATUSES = ["measured", "illustrative"];
const INTENT_SOURCES = ["frontmatter", "prompt", "inferred"];
const REVIEW_STAGES = ["plan", "slide"];
const REVIEWERS = ["editor", "self"];
// Layout vocabulary: slide-patterns-archetypes.md "## Archetypes" headings, the two house styles, or "custom".
export const ARCHETYPES = (() => {
  const md = readFileSync(fileURLToPath(new URL("../slide-patterns-archetypes.md", import.meta.url)), "utf8");
  const section = md.split(/^## Archetypes\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  return [...section.matchAll(/^### (.+)$/gm)].map(m => m[1].trim()).concat(["Concept manifesto", "Guide board", "custom"]);
})();
export const archetypeOf = layout => ARCHETYPES.find(a => norm(layout) === norm(a) || norm(layout).startsWith(`${norm(a)}:`)) ?? null;
// Pattern compared for band diversity: the archetype, or "custom: <name>" for custom layouts, so custom slides cannot bypass the check.
export const patternOf = layout => {
  const a = archetypeOf(layout);
  if (a !== "custom") return a;
  const name = String(layout).replace(/^\s*custom\s*:?/i, "").trim();
  return name ? `custom: ${name}` : null;
};

const str = v => typeof v === "string" && v.trim().length > 0;
const arr = v => Array.isArray(v) && v.length > 0;
const norm = v =>
  String(v ?? "")
    .trim()
    .toLowerCase();
const score = v => Number.isInteger(v) && v >= 0 && v <= 3;
const kind = x => String(x).split(":")[0].trim();

// A concept's visual signature: its technique set and composition; colour or styling changes do not change it.
const signature = visual => `${[...visual.techniques].sort().join("+")}|${visual.composition}`;
const VISUAL = { takeaway: "the one sentence a viewer should remember", audience: "who reads it and what they know", data: "the data shape (fields, scale, window)", inventory: "what the visualization inventory showed" };

// Visualization exploration: `visualization` plus `concepts[].visual`. Opt-in: without a top-level
// `visualization` only malformed `visual` blocks are reported.
function checkVisualization(d, err, legacy, publish) {
  const cs = Array.isArray(d.concepts) ? d.concepts : [];
  const valid = [];
  for (const [i, c] of cs.entries()) {
    const v = c?.visual;
    if (v === undefined) continue;
    const at = `concepts[${i}].visual`;
    if (!v || typeof v !== "object" || Array.isArray(v)) {
      err(`${at} must be an object { techniques[], composition, animation, scores }`);
      continue;
    }
    const problems = [];
    if (!arr(v.techniques)) problems.push(`${at}.techniques[] needs at least one technique id`);
    else {
      if (new Set(v.techniques).size !== v.techniques.length) problems.push(`${at}.techniques[] must not repeat a technique`);
      for (const t of v.techniques) problems.push(vocabularyError("techniques", t, ` in ${at}`));
    }
    for (const k of ["composition", "animation"]) problems.push(typeof v[k] === "string" ? vocabularyError(k, v[k], ` in ${at}`) : `${at}.${k} must be one id (string)`);
    for (const k of VISUAL_SCORES) if (!score(v.scores?.[k])) problems.push(`${at}: scores.${k} must be 0-3`);
    const found = problems.filter(Boolean);
    found.forEach(err);
    if (!found.length) valid.push(v);
  }
  const vz = d.visualization;
  if (vz === undefined) return;
  if (!vz || typeof vz !== "object" || Array.isArray(vz)) return err("visualization must be an object { takeaway, audience, data, intent[], patterns[], inventory, engines }");
  for (const [k, what] of Object.entries(VISUAL)) if (!str(vz[k])) err(`visualization.${k} is required (${what})`);
  if (!legacy || vz.engines !== undefined) {
    const { considered, reason } = vz.engines ?? {};
    if (!arr(considered) || !considered.every(id => VISUAL_ENGINES.includes(id)) || new Set(considered).size !== considered.length)
      err(`visualization.engines.considered[] needs distinct candidates from: ${VISUAL_ENGINES.join(", ")}`);
    if (!str(reason) || (publish && /^\s*TODO\b/i.test(reason)))
      err("visualization.engines.reason must explain the choice or rejection of the candidates");
  }
  if (!arr(vz.intent) || !vz.intent.every(x => ANALYTICAL_INTENTS.includes(x))) err(`visualization.intent[] must be from: ${ANALYTICAL_INTENTS.join(", ")}`);
  if (!arr(vz.patterns) || !vz.patterns.every(x => NARRATIVE_PATTERNS.includes(x))) err(`visualization.patterns[] must be from: ${NARRATIVE_PATTERNS.join(", ")}`);
  if (cs.filter(c => c?.visual !== undefined).length < 3) err("concepts[] need a visual block on at least three concepts (techniques, composition, animation, scores)");
  if (new Set(valid.map(signature)).size < 3) err("concepts[] need three materially different visualization concepts (technique set or composition); colour or styling changes do not count");
  const pick = cs.find(c => c?.selected === true);
  if (pick) {
    if (pick.visual === undefined) err("selected concept needs a visual block");
    else if (pick.visual && typeof pick.visual === "object") {
      if (VISUAL_SCORES.some(k => pick.visual.scores?.[k] === 0)) err("selected concept's visual scores 0 on a criterion");
      if (score(pick.visual.scores?.accuracy) && pick.visual.scores.accuracy < 2) err("selected concept's visual scores.accuracy must be at least 2");
    }
  }
  for (const k of ["diversity", "encoding"]) if (!str(d.review?.tests?.[k])) err(`review.tests.${k} must record the check and verdict (visualization exploration)`);
}

const techniqueOf = (ids, prefix) => Array.isArray(ids) ? ids.find(id => typeof id === "string" && id.startsWith(prefix)) : undefined;
const spatialTechnique = ids => techniqueOf(ids, "3d:");
const hybridTechnique = ids => techniqueOf(ids, "hybrid:");
const universal = /\b(?:cracktro)?3d(?:\s+(?:visualizations?|graphics|charts|scenes))?\s+(?:inherently|always|automatically|necessarily|universally)\s+(?:improves?|increases?|boosts?|enhances?|guarantees?|aids?|makes?)\b[^.!?]{0,60}\b(?:comprehension|understanding|understand|easier|clearer)\b/i;
const unqualified = /\b(?:cracktro)?3d(?:\s+(?:visualizations?|graphics|charts|scenes))?\s+(?:improves?|increases?|boosts?|enhances?|guarantees?)\s+(?:comprehension|understanding)\s*(?:[.!]|$)/i;
const inherent = text => universal.test(text) || unqualified.test(text);

function checkSpatial(d, err) {
  const s = d.spatial;
  const concepts = Array.isArray(d.concepts) ? d.concepts : [];
  const selected = concepts.find(c => c?.selected)?.visual;
  const technique = spatialTechnique(selected?.techniques);
  if (typeof s?.candidate !== "boolean" || !str(s.reason)) err("spatial needs a boolean candidate and a reason for the decision");
  if (s?.candidate === false && concepts.some(c => spatialTechnique(c?.visual?.techniques)))
    err("record spatial.candidate: true even when the 3D alternative loses");
  if (concepts.some(c => hybridTechnique(c?.visual?.techniques) && !spatialTechnique(c.visual.techniques)))
    err("pair a hybrid transition with its 3d:<recipe> scene technique");
  const claims = [s?.reason, s?.["camera-purpose"], s?.description, d.narrative?.thesis, d.visualization?.takeaway,
    ...concepts.map(c => c?.rationale), ...(Array.isArray(d.evidence) ? d.evidence.map(e => e?.claim) : [])];
  if (claims.some(inherent)) err("do not claim 3D inherently improves comprehension; name the relationship revealed");
  if (s?.candidate) {
    if (!SPATIAL_RECIPES.includes(s.recipe)) err("spatial.recipe must name a recognized 3D recipe");
    if (!str(s["camera-purpose"])) err("spatial.camera-purpose must explain the reveal or fixed view");
    if (d.visualization && !concepts.some(c => Array.isArray(c?.visual?.techniques) && c.visual.techniques.includes(`3d:${s.recipe}`)))
      err("include the spatial recipe among the visual alternatives");
  }
  if (technique) {
    if (selected.animation !== "staged-transition") err("a 3D concept needs animation: staged-transition");
    checkSceneRecord(s, technique, err);
  }
}

function checkSceneRecord(s, technique, err) {
  if (s?.candidate !== true || `3d:${s.recipe}` !== technique) err(`spatial decision must match ${technique}`);
  if (!Array.isArray(s?.beats) || s.beats.length < 3 || s.beats.length > 5 || !s.beats.every(str))
    err("spatial.beats needs a three-to-five-beat camera sheet");
  if (!str(s?.description)) err("spatial.description needs the complete accessible HTML conclusion");
  if (!str(s?.still)) err("spatial.still needs a deterministic final step and pose");
}

export function checkSpatialSlides(dossiers, slides, deck) {
  const errors = [];
  const byId = new Map(dossiers.map(({ story }) => [story?.id, story]));
  for (const { id, visualization, summary, heading, captions = [] } of slides) {
    const err = message => errors.push(`#${id}: ${message}`);
    const technique = spatialTechnique(visualization?.techniques);
    const file = deck && join(deck, "deck", `${id}.js`);
    const story = byId.get(id);
    if ([heading, summary, ...captions].some(inherent)) err("do not claim 3D inherently improves comprehension");
    const selected = Array.isArray(story?.concepts) && story.concepts.find(c => c?.selected)?.visual;
    const hybrid = hybridTechnique(visualization?.techniques);
    if (hybrid && !technique) err("pair a hybrid transition with its 3d:<recipe> scene technique");
    if (selected && hybridTechnique(selected.techniques) !== hybrid)
      err("selected concept and slide must agree on the hybrid transition");
    if (selected && spatialTechnique(selected.techniques) !== technique)
      err("selected concept and slide must agree on the 3D recipe");
    if (!technique) {
      if (file && existsSync(file)) {
        const source = readFileSync(file, "utf8");
        const tokens = source.includes("scene3D") ? tokenizeJS(source) : [];
        if (tokens.some((t, i) => (t.text === "scene3D" && tokens[i + 1]?.text === "(") ||
          ((t.value ?? t.text) === "scene3D" && tokens[i + 1]?.text === ":")))
          err("scene3D needs a standard 3d:<recipe> technique in Visualization");
      }
      continue;
    }
    if (visualization.animation?.[0] !== "staged-transition") err("scene3D needs animation: staged-transition");
    if (story) checkSceneRecord(story.spatial, technique, err);
    else err("scene3D needs a slide dossier recording its spatial purpose and final still");
  }
  return errors;
}

export function checkDossier(d, where = d?.id ?? "?", { legacy = false, publish = false } = {}) {
  const errors = [];
  const err = msg => errors.push(`${where}: ${msg}`);
  if (!d || typeof d !== "object" || Array.isArray(d)) return [`${where}: dossier must be an object`];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id ?? "")) err("id must be a kebab-case slide id");
  if (!arr(d.workflows) || !d.workflows.every(str)) err("workflows[] must list workflow ids");
  if (!STATUSES.includes(d.status)) err('status must be "measured" or "illustrative"');

  const it = d.intent ?? {};
  if (!INTENT_SOURCES.includes(it.source)) err('intent.source must be "frontmatter", "prompt" or "inferred"');
  if (!(str(it.provenance) || (arr(it.provenance) && it.provenance.every(str)))) err("intent.provenance must name the sources used");
  for (const k of ["problem", "outcome", "mechanism", "beneficiaries"]) if (!str(it[k])) err(`intent.${k} is required`);
  if (!arr(it.success)) err("intent.success[] needs at least one criterion");
  if (!arr(it.questions)) err("intent.questions[] needs the questions evidence must answer");
  if (!Array.isArray(it.evolution) || !it.evolution.every(e => str(e?.when) && str(e?.change))) err("intent.evolution[] entries need when and change");

  const ev = Array.isArray(d.evidence) ? d.evidence : [];
  if (!ev.length) err("evidence[] ledger is empty");
  const ids = new Map();
  for (const [i, e] of ev.entries()) {
    const at = `evidence[${i}]${e?.id ? ` (${e.id})` : ""}`;
    if (!str(e?.id)) err(`${at}: id is required`);
    else if (ids.has(e.id)) err(`${at}: duplicate id`);
    else ids.set(e.id, e);
    if (!LEVELS.includes(e?.level)) err(`${at}: level must be one of ${LEVELS.join(", ")}`);
    if (!str(e?.claim)) err(`${at}: claim is required`);
    if (!str(e?.source)) err(`${at}: source (query, refresh skill or file) is required`);
    if (e?.value !== undefined && (!str(e.window) || !str(e.snapshot))) err(`${at}: a value needs window and snapshot`);
    if (e?.level === "impact" && !str(e.attribution)) err(`${at}: impact needs attribution (how the link to the workflow is established)`);
  }
  if (d.status === "measured" && !ev.some(e => e?.value !== undefined && e.level !== "mechanism")) err("measured dossier needs at least one measured activity, outcome or impact value");
  const hasImpact = ev.some(e => e?.level === "impact");

  const n = d.narrative ?? {};
  if (!arr(n.patterns) || !n.patterns.every(p => PATTERNS.includes(p))) err(`narrative.patterns must be from: ${PATTERNS.join(", ")}`);
  if (!str(n.thesis)) err("narrative.thesis is required");
  else {
    if (n.thesis.length > 220) err("narrative.thesis must be at most 220 characters");
    if (causal(n.thesis) && !hasImpact) err("narrative.thesis makes a causal claim without impact evidence");
  }
  if (!STRUCTURES.includes(n.structure)) err(`narrative.structure must be one of: ${STRUCTURES.join(", ")}`);
  if (!arr(n.techniques) || !n.techniques.every(t => TECHNIQUES.includes(t))) err(`narrative.techniques must be from: ${TECHNIQUES.join(", ")}`);
  if (!arr(n.limits) || !n.limits.every(str)) err("narrative.limits[] must name failures, uncertainty or contradicting evidence");
  const beats = Array.isArray(n.beats) ? n.beats : [];
  if (beats.length < 2 || beats.length > 5) err("narrative.beats[] needs 2 to 5 assertion-evidence beats");
  for (const [i, b] of beats.entries()) {
    if (!str(b?.assertion)) err(`beats[${i}]: assertion is required`);
    if (!str(b?.visual)) err(`beats[${i}]: visual is required`);
    if (!arr(b?.evidence)) err(`beats[${i}]: cite at least one evidence id`);
    else for (const id of b.evidence) if (!ids.has(id)) err(`beats[${i}]: unknown evidence id ${id}`);
    const beatEvidence = Array.isArray(b?.evidence) ? b.evidence : [];
    if (str(b?.assertion) && causal(b.assertion) && !beatEvidence.some(id => ids.get(id)?.level === "impact")) err(`beats[${i}]: causal assertion must cite impact evidence`);
  }

  const cs = Array.isArray(d.concepts) ? d.concepts : [];
  if (cs.length < 3) err("concepts[] needs at least three creative concepts");
  const selected = cs.filter(c => c?.selected === true);
  if (selected.length !== 1) err("exactly one concept must be selected");
  if (new Set(cs.map(c => c?.stars)).size < 3) err("concepts[] must cover at least three star levels");
  const worlds = cs.map(c => norm(c?.metaphor)).filter(w => w && w !== "none");
  if (new Set(worlds).size !== worlds.length) err("concepts[] must use distinct metaphor worlds");
  for (const [i, c] of cs.entries()) {
    if (!STARS.includes(c?.stars)) err(`concepts[${i}]: stars must be 5, 7, 9 or 11`);
    for (const k of ["name", "metaphor", "mechanics"]) if (!str(c?.[k])) err(`concepts[${i}]: ${k} is required`);
    for (const k of CONCEPT_SCORES) if (!score(c?.scores?.[k])) err(`concepts[${i}]: scores.${k} must be 0-3`);
  }
  const pick = selected[0];
  if (pick) {
    if (!str(pick.rationale)) err("selected concept needs a rationale (why it beat the runner-up)");
    if (CONCEPT_SCORES.some(k => pick.scores?.[k] === 0)) err("selected concept scores 0 on a criterion");
  }

  const m = d.metaphor ?? {};
  if (!str(m.world)) err('metaphor.world is required ("none" for a plain assertion-evidence slide)');
  else {
    if (pick && norm(pick.metaphor) !== norm(m.world)) err("metaphor.world must match the selected concept's metaphor");
  }
  if (str(m.world) && norm(m.world) !== "none") {
    const map = Array.isArray(m.mapping) ? m.mapping : [];
    if (map.length < 3 || !map.every(p => str(p?.source) && str(p?.target))) err("metaphor.mapping[] needs at least three source/target pairs");
    const mech = Array.isArray(m.mechanics) ? m.mechanics : [];
    if (new Set(mech.map(kind)).size < 2 || !mech.every(x => MECHANICS.includes(kind(x)))) err(`metaphor.mechanics[] needs at least two of: ${MECHANICS.join(", ")} (as "<kind>: how")`);
  }
  if (!archetypeOf(d.layout)) err(`layout must be "<archetype>" or "<archetype>: detail" with an archetype from: ${ARCHETYPES.join(", ")}`);
  else if (!patternOf(d.layout)) err('custom layout needs a pattern name: "custom: <name>" (the structure, not the content)');
  if (!str(d.interaction)) err("interaction (optional exploration after the stepped story) is required");
  if (!str(d.band?.id) || !str(d.band?.role)) err("band.id and band.role are required");
  if (!arr(d.reconsider) || !d.reconsider.every(str)) err("reconsider[] must list conditions that reopen the narrative on refresh");

  const r = d.review ?? {};
  for (const k of REVIEW_SCORES) if (!score(r.scores?.[k])) err(`review.scores.${k} must be 0-3`);
  if (REVIEW_SCORES.some(k => r.scores?.[k] === 0)) err("review blocks publication: a criterion scored 0");
  for (const k of ["honesty", "grounding"]) if (score(r.scores?.[k]) && r.scores[k] < 2) err(`review.scores.${k} must be at least 2`);
  for (const k of ["removal", "substitution", "causality"]) if (!str(r.tests?.[k])) err(`review.tests.${k} must record the check and verdict`);
  if (!REVIEW_STAGES.includes(r.stage)) err('review.stage must be "plan" (before production) or "slide" (reviewed on captures)');
  else if (publish && r.stage !== "slide") err('publication needs review.stage "slide" (reviewed on the shipped slide)');
  if (!REVIEWERS.includes(r.reviewer)) err('review.reviewer must be "editor" (fresh context) or "self"');
  checkVisualization(d, err, legacy, publish);
  engineRecordErrors(d.engines, { publish }).forEach(err);
  checkSpatial(d, err);
  if (publish && /^\s*TODO\b/i.test(d.spatial?.reason)) err("replace the spatial decision placeholder before publication");
  return errors;
}

export function checkStories(dossiers, deck = null, { publish = false, legacyStories = [] } = {}) {
  const errors = [];
  const warnings = [];
  const seen = new Map();
  const archive = new Map(legacyStories.map(entry => [entry.story?.id, entry]));
  if (!dossiers.length) errors.push("no story dossiers loaded");
  for (const { story, where, persisted } of dossiers) {
    // A refresh fence says where a story lives, not when the concepts were written.
    const old = archive.get(story?.id);
    const legacy = old && old.where !== where && isDeepStrictEqual(old.story?.visualization, story?.visualization) &&
      isDeepStrictEqual(old.story?.concepts, story?.concepts);
    errors.push(...checkDossier(story, where, { legacy, publish }));
    if (persisted && story?.review?.reviewer === "self") warnings.push(`${where}: review was not done by a fresh editor context`);
    if (persisted && story?.review?.stage === "plan") warnings.push(`${where}: plan review is not publication-ready; rerun with --publish after slide review`);
    // Older persisted dossiers without `visualization` keep passing until reworked.
    if (story?.status === "measured" && story.visualization === undefined) warnings.push(`${where}: no visualization exploration recorded (see story-delight.md)`);
    if (legacy && story?.visualization && story.visualization.engines === undefined)
      warnings.push(`${where}: consider visualization engines when revising this exploration (see visualization-engines.md)`);
    if (story?.id) {
      if (seen.has(story.id)) errors.push(`${where}: duplicate slide id ${story.id} (also in ${seen.get(story.id)})`);
      else seen.set(story.id, where);
    }
  }
  const stories = dossiers.map(d => d.story).filter(s => s && typeof s === "object" && !Array.isArray(s));
  const motifs = new Set((deck?.motifs ?? []).map(norm));
  const byWorld = new Map();
  for (const s of stories) {
    const w = norm(s.metaphor?.world);
    if (!w || w === "none") continue;
    if (byWorld.has(w) && !motifs.has(w)) errors.push(`${s.id}: metaphor world "${s.metaphor.world}" already used by ${byWorld.get(w)}; vary it or name it a deck motif`);
    else if (!byWorld.has(w)) byWorld.set(w, s.id);
  }
  const bandLayouts = new Map();
  const planned = new Map((Array.isArray(deck?.bands) ? deck.bands : []).map(b => [b?.id, b]));
  for (const s of stories) {
    const a = patternOf(s.layout);
    if (!a || !str(s.band?.id)) continue;
    const key = `${s.band.id}\n${norm(a)}`;
    if (!bandLayouts.has(key)) {
      bandLayouts.set(key, s.id);
      continue;
    }
    // Strict when deck.json plans the band (generated decks) unless it justifies the repeat; dossier-only checks warn.
    const band = planned.get(s.band.id);
    const excused = Object.entries(band?.layoutRepeats ?? {}).some(([k, why]) => norm(k) === norm(a) && str(why));
    if (!excused) (band ? errors : warnings).push(`${s.id}: layout archetype "${a}" already used by ${bandLayouts.get(key)} in band ${s.band.id}; pick another archetype or justify it in deck.json layoutRepeats`);
  }
  const pairs = new Map();
  for (const s of stories) {
    const key = `${s.narrative?.structure} + ${archetypeOf(s.layout) ?? s.layout}`;
    pairs.set(key, [...(pairs.get(key) ?? []), s.id]);
  }
  for (const [key, ids] of pairs) if (ids.length > 2) warnings.push(`structure + layout "${key}" repeats on ${ids.join(", ")}`);

  if (deck) {
    if (!str(deck.thesis)) errors.push("deck.json: thesis is required");
    const bands = Array.isArray(deck.bands) ? deck.bands : [];
    if (!bands.length) errors.push("deck.json: bands[] is required");
    const byId = new Map(stories.map(s => [s.id, s]));
    for (const b of bands) {
      if (!str(b?.id) || !str(b?.arc)) errors.push(`deck.json: band ${b?.id ?? "?"} needs id and arc`);
      if (!Array.isArray(b?.slides)) {
        errors.push(`deck.json: band ${b?.id ?? "?"} slides[] is required`);
        continue;
      }
      if (["title", "finale"].includes(b.id) && (b.solo !== true || b.slides.length !== 1)) {
        errors.push(`deck.json: band ${b.id} must contain exactly one slide and set solo: true`);
      }
      const order = [];
      for (const id of b.slides) {
        if (!str(id)) {
          errors.push(`deck.json: band ${b?.id ?? "?"} contains an invalid slide id`);
          continue;
        }
        const story = byId.get(id);
        if (!story) {
          warnings.push(`band ${b.id}: slide ${id} has no story dossier; retained as a non-dossier slide`);
          order.push(null);
          continue;
        }
        if (story.band?.id !== b.id) errors.push(`${id}: listed in deck.json band ${b.id} but its dossier belongs to band ${story.band?.id ?? "?"}`);
        order.push(story);
      }
      for (let i = 1; i < order.length; i++) {
        const [a, c] = [order[i - 1], order[i]];
        if (!a || !c) continue;
        const p = a.narrative?.patterns?.[0];
        if (p && p === c.narrative?.patterns?.[0]) warnings.push(`band ${b.id}: adjacent ${a.id} and ${c.id} share primary pattern ${p}`);
      }
    }
    for (const s of stories) {
      const band = bands.find(b => b?.id === s.band?.id);
      if (!band) errors.push(`${s.id}: band ${s.band?.id} is not in deck.json`);
      else if (!(band.slides ?? []).includes(s.id)) errors.push(`${s.id}: not listed in deck.json band ${band.id} slides`);
    }
  }
  const inventory = stories.map(s => ({
    slide: s.id,
    band: s.band?.id ?? "",
    patterns: Array.isArray(s.narrative?.patterns) ? s.narrative.patterns.join(" ") : "",
    structure: s.narrative?.structure ?? "",
    metaphor: s.metaphor?.world ?? "",
    layout: archetypeOf(s.layout) ?? s.layout ?? "",
    interaction: s.interaction ?? "",
  }));
  return { errors, warnings, inventory };
}

// Dossiers persisted in Markdown use a fence with info string `json story` (refresh/<slug>.md `## Story`).
export function extractStories(markdown) {
  return [...markdown.matchAll(/^```json story[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm)].map(m => m[1]);
}

export function load(paths) {
  const dossiers = [];
  const errors = [];
  const warnings = [];
  let deck = null;
  const files = [];
  for (const p of paths) {
    if (!existsSync(p)) {
      const guidance = /\.(?:json|md)$/i.test(basename(p))
        ? `Create the dossier file at ${p}, or pass an existing dossier path.`
        : `Create the stories directory with mkdir -p "${p}" and seed its dossiers.`;
      throw new Error(`Story source does not exist: ${p}. ${guidance}`);
    }
    if (statSync(p).isDirectory()) {
      const refreshDirectory = basename(p) === "refresh";
      for (const f of readdirSync(p).sort()) {
        if (refreshDirectory) {
          if (f === "deck.json" || (f.endsWith(".md") && extractStories(readFileSync(join(p, f), "utf8")).length)) files.push(join(p, f));
        } else if (/\.(json|md)$/.test(f)) files.push(join(p, f));
      }
    } else files.push(p);
  }
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    const blocks = f.endsWith(".md") ? extractStories(text) : [text];
    blocks.forEach((b, i) => {
      const where = blocks.length > 1 ? `${f}#${i + 1}` : f;
      try {
        const v = JSON.parse(b);
        if (basename(f) === "deck.json") deck = v;
        else dossiers.push({ story: v, where, persisted: f.endsWith(".md") });
      } catch (e) {
        errors.push(`${where}: invalid JSON: ${e.message}`);
      }
    });
  }
  const sourceKind = dossier => {
    const parts = dossier.where.replace(/#\d+$/, "").split(/[\\/]/);
    const filename = parts.at(-1);
    if (dossier.persisted && parts.at(-2) === "refresh" && filename.endsWith(".md")) return "refresh";
    if (!dossier.persisted && parts.at(-3) === ".cracktro-work" && parts.at(-2) === "stories" && filename.endsWith(".json")) return "scratch";
    return "";
  };
  const refreshIds = new Set(dossiers
    .filter(dossier => sourceKind(dossier) === "refresh")
    .map(dossier => dossier.story?.id)
    .filter(Boolean));
  const currentDossiers = dossiers.filter(dossier => {
    if (sourceKind(dossier) !== "scratch" || !refreshIds.has(dossier.story?.id)) return true;
    warnings.push(`stale scratch dossier ${dossier.where}; delete it`);
    return false;
  });
  return { dossiers: currentDossiers, deck, errors, warnings };
}

export function defaultPaths(root = findLayoutRoot(process.cwd()), deck = "") {
  if (!root && !deck) return [];
  const layout = root ? loadLayout(root) : null;
  const deckDir = deck ? resolve(deck) : layout.deck;
  const configured = layout?.stories && (!deck || deckDir === layout.deck) ? layout.stories : "";
  const candidates = [configured, join(deckDir, "stories"), join(root || dirname(deckDir), ".cracktro-work", "stories")].filter(Boolean);
  const refresh = join(deckDir, "refresh");
  const includeRefresh = paths => {
    if (existsSync(refresh) && statSync(refresh).isDirectory() &&
      readdirSync(refresh).some(f => f.endsWith(".md") && extractStories(readFileSync(join(refresh, f), "utf8")).length)
    ) return [...new Set([...paths, refresh])];
    return paths;
  };
  for (const target of new Set(candidates)) {
    if (!existsSync(target)) {
      if (target === configured) return [target];
      continue;
    }
    if (statSync(target).isFile()) {
      const inventory = join(dirname(target), "deck.json");
      return basename(target) !== "deck.json" && existsSync(inventory) ? [target, inventory] : [target];
    }
    const refreshDirectory = basename(target) === "refresh";
    const populated = readdirSync(target).some(f =>
      statSync(join(target, f)).isFile() &&
      (refreshDirectory
        ? f.endsWith(".md") && extractStories(readFileSync(join(target, f), "utf8")).length
        : (f.endsWith(".json") && f !== "deck.json") || (f.endsWith(".md") && extractStories(readFileSync(join(target, f), "utf8")).length))
    );
    if (populated) return includeRefresh([target]);
  }
  return includeRefresh(configured ? [configured] : []);
}

export function checkBandSlides(deck, slides) {
  const errors = [], warnings = [];
  const bands = Array.isArray(deck?.bands) ? deck.bands : [];
  const ids = new Set(slides.map(s => s.id));
  for (const band of bands) {
    for (const id of Array.isArray(band?.slides) ? band.slides : []) {
      if (!ids.has(id)) warnings.push(`deck.json: band ${band.id} names unknown slide id: ${id}`);
    }
  }
  const bookends = slides.filter((s, i) => i === 0 || i === slides.length - 1 || /^finale(?:-|$)/.test(s.id));
  for (const slide of bookends) {
    const membership = bands.filter(b => Array.isArray(b?.slides) && b.slides.includes(slide.id));
    if (membership.length !== 1 || membership[0].solo !== true || membership[0].slides.length !== 1) {
      errors.push(`deck.json: ${slide.id} must be the only slide in its own solo: true band`);
    }
  }
  return { errors, warnings };
}

// The ledger owns excerpt and measurement provenance. Never publish its contents with a citation.
export function checkCitationLinks(dossiers, slides) {
  const errors = [];
  const byId = new Map(slides.map(slide => [slide.id, slide]));
  for (const { story, where } of dossiers) {
    if (!Array.isArray(story?.evidence)) continue;
    const slide = byId.get(story.id);
    const ledger = new Map(story.evidence.map(item => [item?.id, item]));
    for (const item of story.evidence) {
      if (item?.references === undefined) continue;
      if (!Array.isArray(item.references) || !item.references.every(str)) {
        errors.push(`${where}: evidence ${item.id} references must be a list of reference ids`);
        continue;
      }
      for (const ref of item.references) {
        if (!slide?.bibliography?.some(c => c.ref === ref && (c.evidence === item.id || c.measurement === item.id)))
          errors.push(`${where}: #${story.id} missing citation ${ref} for evidence ${item.id}`);
      }
    }
    for (const citation of slide?.bibliography || []) {
      if (citation.evidence && !ledger.has(citation.evidence))
        errors.push(`${where}: ${citation.ref} cites unknown evidence ${citation.evidence}`);
      if (citation.measurement && ledger.get(citation.measurement)?.value === undefined)
        errors.push(`${where}: ${citation.ref} cites missing measurement ${citation.measurement}`);
    }
  }
  return errors;
}

const AUTHORITATIVE = "slides.md Visualization is authoritative for the implemented slide; update it or the dossier";

// Dossiers with a top-level `visualization` against the slides file: the selected concept's visual must match the slide's
// Visualization metadata (technique set, primary composition and, when both record one, primary animation). Slides not yet in the list are skipped unless persisted.
export function checkVisualConsistency(dossiers, slides) {
  const warnings = [];
  const byId = new Map(slides.map(s => [s.id, s]));
  const set = list => [...list].sort().join("+");
  for (const { story, where, persisted } of dossiers) {
    if (!story || typeof story !== "object" || Array.isArray(story) || story.visualization === undefined) continue;
    const slide = byId.get(story.id);
    if (!slide) {
      if (persisted) warnings.push(`${where}: slide #${story.id} is not in the slides file; ${AUTHORITATIVE}`);
      continue;
    }
    const visual = (Array.isArray(story.concepts) ? story.concepts : []).find(c => c?.selected === true)?.visual;
    if (!visual || !Array.isArray(visual.techniques)) continue;
    const v = slide.visualization;
    if (!v) {
      warnings.push(`${where}: slide #${story.id} has no Visualization field; ${AUTHORITATIVE}`);
      continue;
    }
    const diffs = [];
    if (set(v.techniques ?? []) !== set(visual.techniques)) diffs.push(`techniques ${set(v.techniques ?? []) || "(none)"} vs ${set(visual.techniques)}`);
    if (v.composition?.[0] !== visual.composition) diffs.push(`composition ${v.composition?.[0] ?? "(none)"} vs ${visual.composition}`);
    if (v.animation?.length && typeof visual.animation === "string" && v.animation[0] !== visual.animation) diffs.push(`animation ${v.animation[0]} vs ${visual.animation}`);
    if (diffs.length) warnings.push(`${where}: selected concept's visual disagrees with slide #${story.id} (slide vs dossier: ${diffs.join("; ")}); ${AUTHORITATIVE}`);
  }
  return warnings;
}

const VALUE_FLAGS = ["--root", "--deck", "--slides", "--tours", "--mode", "--legacy-stories"];

function parseArgs(argv) {
  const opts = { inventory: false, visuals: false, json: false, noRank: false, publish: false, root: "", deck: "", slides: "", tours: "", mode: "", paths: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--") {
      opts.paths.push(...argv.slice(i + 1));
      break;
    }
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--inventory" || a === "--visuals" || a === "--json" || a === "--publish") opts[a.slice(2)] = true;
    else if (a === "--no-rank") opts.noRank = true;
    else if (VALUE_FLAGS.includes(a)) {
      const value = argv[++i];
      if (!value || value.startsWith("--")) throw new Error(`${a} needs a value`);
      opts[a.slice(2)] = value;
    } else if (a.startsWith("-")) {
      throw new Error(`unknown option: ${a}; see --help`);
    } else opts.paths.push(a);
  }
  if (opts.mode && !VISUALIZATION_MODES.includes(opts.mode)) throw new Error(`--mode "${opts.mode}" is not one of ${VISUALIZATION_MODES.join(", ")}`);
  return opts;
}

function readTours(file) {
  const tours = JSON.parse(readFileSync(file, "utf8"));
  const ok = tours && typeof tours === "object" && !Array.isArray(tours) && Object.values(tours).every(ids => Array.isArray(ids) && ids.every(str));
  if (!ok) throw new Error(`${file}: tours must be a JSON object { "<tour>": ["slide-id", ...] }`);
  return tours;
}

// Slides and mode for the visualization inventory: --slides, else the layout's slides; --mode, else the layout's preference.
// Returns { slides } on success or { skip } when no slides file is available.
function visualSource(opts) {
  let layout = null;
  let missing = "";
  const searchFrom = opts.root ? resolve(opts.root) : opts.deck ? resolve(opts.deck) : process.cwd();
  try {
    const root = findLayoutRoot(searchFrom);
    if (root) layout = loadLayout(root);
    else missing = opts.root ? `no .github/cracktro.md above ${searchFrom}` : "no .github/cracktro.md above the working directory";
  } catch (e) {
    missing = e.message;
  }
  if (!opts.slides && !opts.deck && !layout) return { skip: missing };
  const file = opts.slides ? resolve(opts.slides) : opts.deck ? join(resolve(opts.deck), "slides.md") : layout.slides;
  const deck = opts.deck ? resolve(opts.deck) : opts.slides ? undefined : layout?.deck;
  if (!opts.slides && !opts.deck && !existsSync(file)) return { skip: `slides file not found: ${file}` };
  return { file, slides: loadSlides(file), mode: opts.mode || layout?.visualization || "editorial", deck, root: layout?.root, staleness: layout?.staleness };
}

export function checkRanks(slides) {
  const errors = [];
  for (const slide of slides) {
    if (slide.frozen) continue;
    if (isDefinition(slide)) {
      if (slide.rank) errors.push(`#${slide.id}: definition slides are exempt from Story Rank; remove the Rank field`);
      continue;
    }
    const rank = slide.rank;
    if (!rank) {
      errors.push(`#${slide.id}: missing Rank (run story/rank.mjs and store a score of at least ${RANK_FLOOR})`);
      continue;
    }
    if (rank.rubric !== RUBRIC) {
      errors.push(`#${slide.id}: stale Rank rubric ${rank.rubric} (current rubric is ${RUBRIC})`);
      continue;
    }
    const score = rankTotal(rank.scores);
    if (boringness(rank.scores) >= 2) errors.push(`#${slide.id}: boringness ${boringness(rank.scores)}/3 exceeds 1; redesign the visual and re-rank`);
    else if (score < RANK_FLOOR) errors.push(`#${slide.id}: Rank ${score} is below the required ${RANK_FLOOR}`);
  }
  const summary = rankSummary(slides);
  if (summary.min !== null && !summary.distributionPass) {
    const ranked = slides.filter(slide => !slide.frozen && !isDefinition(slide) && slide.rank?.rubric === RUBRIC).length;
    errors.push(`Story Rank target distribution: ${summary.targetCount}/${ranked} slides score at least ${RANK_TARGET}; need ${summary.targetRequired}/${ranked} (80%)`);
  }
  return errors;
}

export function publicDataWarnings(dossiers, visibility, refreshPlans) {
  if (visibility !== "PUBLIC" || !dossiers.length || refreshPlans.length) return [];
  if (!dossiers.every(({ story }) => story?.status === "illustrative")) return [];
  return ["PUBLIC deck is entirely ILLUSTRATIVE and has no refresh/*.md plan; include measured data or confirm the deck remains private"];
}

function repositoryVisibility(root) {
  try {
    execFileSync("git", ["remote", "get-url", "origin"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return { visibility: null };
  }
  try {
    const visibility = execFileSync("gh", ["repo", "view", "--json", "visibility", "--jq", ".visibility"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return { visibility };
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message;
    return { visibility: null, warning: `public-deck check skipped: cannot read repository visibility (${detail})` };
  }
}

function refreshPlans(root) {
  const dir = join(root, "refresh");
  return existsSync(dir) && statSync(dir).isDirectory() ? readdirSync(dir).filter(file => file.endsWith(".md")) : [];
}

export function rankSummary(slides) {
  return summarizeRanks(slides.filter(slide => !slide.frozen && !isDefinition(slide) && slide.rank?.rubric === RUBRIC)
    .map(slide => ({ id: slide.id, total: rankTotal(slide.rank.scores), boringness: boringness(slide.rank.scores) })));
}

// Slide staleness inventory (../staleness.md): stalest first, independent of Story Rank. Never fails the run.
function printStaleness(source, info) {
  try {
    const rows = staleInventory({ slides: source.slides, file: source.file, deck: source.deck, config: loadStalenessConfig(source.staleness) });
    if (!rows) return info("note: staleness inventory skipped (slides file is not in a git work tree)");
    info("");
    info(`## Slide staleness\n\nScores run from 0 (fresh) to 1 (stale), stalest first; independent of Story Rank (staleness.md).\n\n${stalenessTable(rows)}`);
  } catch (e) {
    console.warn(`warning: staleness: ${e.message}`);
  }
}

function printVisuals(source, opts) {
  const inv = visualInventory(source.slides, { tours: opts.tours ? readTours(resolve(opts.tours)) : {}, mode: source.mode });
  console.log(opts.json ? JSON.stringify(inv, null, 2) : renderVisualInventory(inv).trimEnd());
  for (const w of inv.warnings) console.warn(`warning: visual: ${w}`);
}

function main(argv) {
  let opts;
  try {
    if (argv.includes("--print-schema")) {
      if (argv.length !== 1) throw new Error("--print-schema must be used alone; it does not validate a deck");
      console.log(JSON.stringify({
        dossier: {
          status: STATUSES, "intent.source": INTENT_SOURCES, "evidence[].level": LEVELS,
          "spatial.recipe": SPATIAL_RECIPES,
          "visualization.engines.considered": VISUAL_ENGINES,
          "narrative.patterns": PATTERNS, "narrative.structure": STRUCTURES, "narrative.techniques": TECHNIQUES,
          "concepts[].stars": STARS, "concepts[].scores": CONCEPT_SCORES, "concepts[].visual.scores": VISUAL_SCORES,
          "metaphor.mechanics": MECHANICS, layout: ARCHETYPES,
          "review.stage": REVIEW_STAGES, "review.reviewer": REVIEWERS, "review.scores": REVIEW_SCORES,
        },
        visualization: VOCABULARY,
        customKeys: CUSTOM_KEYS,
        example: JSON.parse(readFileSync(new URL("./examples/visual-exploration.json", import.meta.url), "utf8")),
      }));
      return 0;
    }
    opts = parseArgs(argv);
  } catch (e) {
    console.error(`error: ${e.message}`);
    return 1;
  }
  if (opts.help) {
    console.log(`Usage: node <skill-dir>/story/check.mjs [options] [dir-or-file ...]

Validate story dossiers; include deck.json for deck-wide checks.
Without paths, discover host dossiers from the layout, deck/stories or scratch stories.

  --root DIR       Layout root or working directory for discovering .github/cracktro.md
  --deck DIR       Deck directory (default: the host layout's deck)
  --print-schema   Print compact JSON vocabularies and a filled illustrative dossier; use alone
  --inventory      Print dossier, visualization and slide staleness inventories
  --visuals        Print only the visualization inventory (no dossiers loaded)
  --slides FILE    Visualization slides file (default: the layout's slides)
  --tours FILE     JSON object mapping tour names to arrays of slide ids
  --mode MODE      analytical, editorial or experimental (default: layout or editorial)
  --legacy-stories PATH  Compare with pre-upgrade dossiers; unchanged explorations may omit engines
  --publish        Require every story to have slide-stage review before publication
  --no-rank        Skip the default Rank >= ${RANK_FLOOR} gate (prints an explicit notice)
  --json           Print visualization inventory as JSON; other output goes to stderr
  -h, --help       Show this help without reading a deck layout

Explicit dossier paths, --root DIR and --deck DIR work without a host layout in process.cwd().
Visualization warnings never fail the run. See storytelling.md for dossier format.`);
    return 0;
  }
  if (opts.visuals) {
    try {
      const source = visualSource(opts);
      if (source.skip) {
        console.error(`error: --visuals needs --slides FILE or a deck layout: ${source.skip}`);
        return 1;
      }
      printVisuals(source, opts);
    } catch (e) {
      console.error(`error: ${e.message}`);
      return 1;
    }
    return 0;
  }
  let paths, loaded, legacyStories;
  try {
    const searchFrom = opts.root ? resolve(opts.root) : opts.deck ? resolve(opts.deck) : process.cwd();
    const layoutRoot = findLayoutRoot(searchFrom);
    if (opts.root && !layoutRoot && !opts.deck && !opts.slides && !opts.paths.length) {
      throw new Error(`no .github/cracktro.md above ${resolve(opts.root)}`);
    }
    paths = (opts.paths.length ? opts.paths : defaultPaths(layoutRoot, opts.deck)).map(p => resolve(p));
    if (paths.length) (opts.json ? console.error : console.log)(`story sources: ${paths.join(", ")}`);
    loaded = load(paths);
    if (opts["legacy-stories"]) {
      const archive = load([resolve(opts["legacy-stories"])]);
      loaded.errors.push(...archive.errors);
      legacyStories = archive.dossiers;
    }
  } catch (e) {
    console.error(`error: ${e.message}`);
    return 1;
  }
  const res = paths.length ? checkStories(loaded.dossiers, loaded.deck, { publish: opts.publish, legacyStories }) : { errors: [], warnings: [], inventory: [] };
  res.warnings.push(...loaded.warnings);
  const errors = [...loaded.errors, ...res.errors];
  const checkBands = loaded.deck && (!opts.paths.length || opts.deck || opts.slides);
  if (paths.length && !loaded.dossiers.length) {
    const index = errors.indexOf("no story dossiers loaded");
    if (index >= 0) errors[index] += ` (sources: ${paths.join(", ")})`;
  }
  // A deck inventory also checks band membership and the title/finale against the canonical slides.
  let source = null;
  try {
    source = visualSource(opts);
    if (source.skip) {
      if (opts.inventory) console.warn(`note: visualization inventory skipped (no slides file): ${source.skip}`);
      source = null;
    } else {
      errors.push(...inspectBands(source.deck, source.slides).titleErrors);
    }
  } catch (e) {
    if (source || opts.slides || opts.inventory || opts.deck || !opts.paths.length) errors.push(e.message);
    else console.warn(`note: slide checks skipped: ${e.message}`);
    source = null;
  }
  const info = opts.json ? console.error : console.log;
  let ranks;
  if (source) {
    const ids = new Set(loaded.dossiers.map(d => d.story?.id));
    const checked = opts.paths.length && !loaded.deck ? source.slides.filter(s => ids.has(s.id)) : source.slides;
    errors.push(...checkSpatialSlides(loaded.dossiers, checked, source.deck ?? dirname(source.file)));
    errors.push(...checkCitationLinks(loaded.dossiers, source.slides));
    res.warnings.push(...checkVisualConsistency(loaded.dossiers, source.slides));
    if (!opts.noRank) {
      errors.push(...checkRanks(source.slides));
      ranks = rankSummary(source.slides);
    }
    if (source.root && loaded.dossiers.length) {
      const { visibility, warning } = repositoryVisibility(source.root);
      if (warning) console.warn(`warning: ${warning}`);
      res.warnings.push(...publicDataWarnings(loaded.dossiers, visibility, refreshPlans(source.root)));
    }
    if (checkBands) {
      const bands = checkBandSlides(loaded.deck, source.slides);
      errors.push(...bands.errors);
      res.warnings.push(...bands.warnings);
    }
  }
  // With --json, stdout holds only the visualization inventory JSON; everything else goes to stderr.
  if (opts.noRank) info("notice: Rank gate disabled by --no-rank");
  if (ranks || opts.noRank) {
    const unranked = source?.slides.filter(slide => !slide.frozen && !isDefinition(slide) && !(slide.rank?.rubric === RUBRIC)).length ?? 0;
    if (!ranks || ranks.min === null) info(`story ranks: min n/a, median n/a, unranked ${unranked}`);
    else {
      const ids = list => list.map(id => `#${id}`).join(", ") || "none";
      info(`story ranks: min ${ranks.min}, median ${ranks.median}, sub-${RANK_FLOOR} ${ids(ranks.below)}, sub-${RANK_TARGET} ${ids(ranks.belowTarget)}, target ${ranks.targetCount}/${ranks.targetRequired} required (${Math.round(ranks.targetShare * 100)}%), boringness failures ${ids(ranks.boringnessFailures)}, unranked ${unranked}`);
    }
  }
  if (!paths.length) info("note: no host story dossiers configured; set layout `stories` or pass dossier paths (bundled examples are not checked)");
  else if (!loaded.deck) info("note: deck-wide checks skipped (no deck.json supplied)");
  if (opts.inventory && res.inventory.length) {
    const cols = Object.keys(res.inventory[0]);
    info(`| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|`);
    for (const row of res.inventory) info(`| ${cols.map(c => row[c]).join(" | ")} |`);
  }
  if (opts.inventory && source) {
    try {
      info("");
      printVisuals(source, opts);
    } catch (e) {
      errors.push(e.message);
    }
    printStaleness(source, info);
  }
  for (const w of res.warnings) console.warn(`warning: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);
  info(`story check: ${loaded.dossiers.length} dossier(s), ${errors.length} error(s), ${res.warnings.length} warning(s)`);
  return errors.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
