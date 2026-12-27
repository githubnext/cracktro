#!/usr/bin/env node
// Schema-backed story dossier & slides.md generator/reference CLI.
// Eliminates vocabulary typos and canonical slides.md field-order retry loops.
import { isMain } from "../is-main.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  ANALYTICAL_INTENTS,
  ANIMATIONS,
  ARCHETYPES,
  COMPOSITIONS,
  CONCEPT_SCORES,
  DEVICES,
  LEVELS,
  MECHANICS,
  NARRATIVE_PATTERNS,
  PATTERNS,
  REVIEW_SCORES,
  SLIDE_TYPES,
  SPATIAL_RECIPES,
  STRUCTURES,
  TECHNIQUES,
  VISUAL_ENGINES,
  VISUAL_SCORES,
  VISUAL_TECHNIQUES,
  VISUALIZATION_MODES,
  checkDossier,
} from "./check.mjs";
import { CRITERIA } from "../build/rank.js";

export const SLIDES_MD_FIELD_ORDER = [
  "Frozen",
  "Notes",
  "Summary",
  "Keywords",
  "Captions",
  "Steps",
  "Reading",
  "Learning",
  "Visualization",
  "Evidence",
  "Rank",
];

export const HELP = `Usage:
  node <skill-dir>/story/dossier.mjs vocab [--json]
  node <skill-dir>/story/dossier.mjs init <slide-id> [--band <id>] [--status measured|illustrative] [--visual] [--out <file>]
  node <skill-dir>/story/dossier.mjs slide-md <slide-id> --title "<Action title>" [--steps <n>] [--illustrative] [--out <file>]

Commands:
  vocab       Print every canonical story dossier enum, visualization vocabulary,
              ranking criterion, and slides.md field order directly from the validators.
  init        Emit a schema-valid starter story dossier JSON for <slide-id> that
              already passes checkDossier() structural checks.
  slide-md    Emit a canonical slides.md section for <slide-id> with fields in the
              exact parser-required order, What:/Why:/When: speaker-note cues, and
              matching Steps bullets.
`;

export function vocabularyCatalog() {
  return {
    dossier: {
      status: ["measured", "illustrative"],
      intentSources: ["frontmatter", "prompt", "inferred"],
      evidenceLevels: LEVELS,
      spatialRecipes: SPATIAL_RECIPES,
      narrativePatterns: PATTERNS,
      narrativeStructures: STRUCTURES,
      narrativeTechniques: TECHNIQUES,
      conceptStars: [5, 7, 9, 11],
      conceptScores: CONCEPT_SCORES,
      metaphorMechanics: MECHANICS,
      layouts: ARCHETYPES,
      reviewScores: REVIEW_SCORES,
      reviewStages: ["plan", "slide"],
      reviewers: ["editor", "self"],
      reviewTests: ["removal", "substitution", "causality"],
      visualReviewTests: ["diversity", "encoding"],
    },
    visualization: {
      modes: VISUALIZATION_MODES,
      slideTypes: SLIDE_TYPES,
      analyticalIntents: ANALYTICAL_INTENTS,
      narrativePatterns: NARRATIVE_PATTERNS,
      techniques: VISUAL_TECHNIQUES,
      engines: VISUAL_ENGINES,
      compositions: COMPOSITIONS,
      animations: ANIMATIONS,
      devices: DEVICES,
      scores: VISUAL_SCORES,
    },
    slidesMd: {
      fieldOrder: SLIDES_MD_FIELD_ORDER,
      notesCues: ["What:", "Why:", "When:"],
    },
    rankCriteria: Object.keys(CRITERIA),
  };
}

export function buildStarterDossier({
  id,
  band = "main",
  role = "advances the band question with concrete evidence",
  status = "measured",
  workflows = ["primary-workflow"],
  visual = true,
} = {}) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id || ""))) {
    throw new Error(`id "${id ?? ""}" must be a kebab-case slide id`);
  }
  if (status !== "measured" && status !== "illustrative") {
    throw new Error('status must be "measured" or "illustrative"');
  }
  const conceptScoreSet = val => Object.fromEntries(CONCEPT_SCORES.map(k => [k, val]));
  const visualScoreSet = val => Object.fromEntries(VISUAL_SCORES.map(k => [k, val]));
  const reviewScoreSet = val => Object.fromEntries(REVIEW_SCORES.map(k => [k, val]));

  const dossier = {
    id,
    workflows,
    status,
    spatial: { candidate: false, reason: "TODO: run the six spatial checks and explain the choice of medium" },
    engines: {
      considered: ["animation-graph", "viz"],
      reason: "TODO: name the runtime engines that compute, paint or time this slide (engine-first.md); justify any remaining hand-drawn SVG or Canvas",
    },
    intent: {
      source: "inferred",
      provenance: ["slides.md", "repository sources"],
      problem: "TODO: state the specific operational problem the audience faces",
      outcome: "TODO: state the concrete outcome the audience gets",
      mechanism: "TODO: explain how the mechanism works under the hood",
      beneficiaries: "TODO: name who benefits and when",
      success: ["TODO: measurable or observable success criterion"],
      questions: ["TODO: question the slide's evidence must answer"],
      evolution: [{ when: new Date().toISOString().slice(0, 10), change: "Initial story dossier scaffolded" }],
    },
    evidence: [
      {
        id: "ev-mechanism",
        level: "mechanism",
        claim: "TODO: mechanism claim backed by code or configuration",
        source: "TODO: path/to/source:line",
      },
      {
        id: "ev-outcome",
        level: "outcome",
        claim: "TODO: observed activity or outcome claim",
        source: "TODO: query, command, or fixture path",
        ...(status === "measured"
          ? { value: "TODO: measured value", window: "TODO: time window", snapshot: new Date().toISOString().slice(0, 10) }
          : {}),
      },
    ],
    narrative: {
      patterns: ["transformation"],
      thesis: "TODO: active-verb assertion under 220 characters without unsupported causal claims",
      structure: "recognition",
      techniques: ["juxtaposition", "specificity"],
      limits: ["TODO: name scope boundary, uncertainty, or failure case"],
      beats: [
        {
          assertion: "TODO: beat 1 setup assertion",
          visual: "TODO: what appears or highlights on stage at step 0",
          evidence: ["ev-mechanism"],
        },
        {
          assertion: "TODO: beat 2 resolution assertion",
          visual: "TODO: what changes on stage at step 1",
          evidence: ["ev-outcome"],
        },
      ],
    },
    concepts: [
      {
        stars: 5,
        name: "Direct inspection board",
        metaphor: "workshop bench",
        mechanics: "Side-by-side comparison stepping from raw input to verified output",
        scores: conceptScoreSet(2),
        ...(visual
          ? {
              visual: {
                techniques: ["flow-diagram"],
                composition: "juxtaposed",
                animation: "progressive-reveal",
                scores: visualScoreSet(2),
              },
            }
          : {}),
      },
      {
        stars: 7,
        selected: true,
        name: "Instrumented control loop",
        metaphor: "flight recorder",
        mechanics: "Stepped trace highlighting each gate as evidence locks in",
        rationale: "Balances immediate legibility with memorable state transitions without obscuring the data.",
        scores: conceptScoreSet(3),
        ...(visual
          ? {
              visual: {
                techniques: ["timeline", "big-number"],
                composition: "single",
                animation: "staged-transition",
                scores: visualScoreSet(3),
              },
            }
          : {}),
      },
      {
        stars: 9,
        name: "Switchyard dispatch",
        metaphor: "rail switchyard",
        mechanics: "Animated routing of items across tracks into verified vs quarantined sidings",
        scores: conceptScoreSet(2),
        ...(visual
          ? {
              visual: {
                techniques: ["sankey"],
                composition: "panels",
                animation: "morph",
                scores: visualScoreSet(2),
              },
            }
          : {}),
      },
    ],
    metaphor: {
      world: "flight recorder",
      mapping: [
        { source: "black-box channel", target: "workflow execution trace" },
        { source: "threshold marker", target: "policy check boundary" },
        { source: "locked frame", target: "verified output artifact" },
      ],
      mechanics: [
        "revelation: each step advances one recorded event and locks its badge",
        "composition: focal trace sits beside the quantified outcome callout",
      ],
    },
    layout: `${ARCHETYPES[0]}: stepped trace`,
    interaction: "After the final step, clicking any stage marker focuses its evidence detail.",
    band: { id: band, role },
    reconsider: ["Reopen if the underlying workflow steps or measured outcome window changes."],
    ...(visual
      ? {
          visualization: {
            takeaway: "TODO: the one sentence a viewer should remember",
            audience: "TODO: who reads this slide and what they already know",
            data: "TODO: data shape, fields, scale, and window",
            intent: ["flow", "temporal"],
            patterns: ["reveal"],
            engines: { considered: ["flow"], reason: "TODO: compare relevant engine candidates with a direct reading" },
            inventory: "TODO: note neighboring slides' visual techniques so the band stays diverse",
          },
        }
      : {}),
    review: {
      stage: "plan",
      reviewer: "self",
      scores: reviewScoreSet(2),
      tests: {
        removal: "PASS (placeholder): replace after reviewing real beats",
        substitution: "PASS (placeholder): replace after verifying specificity to this workflow",
        causality: "PASS (placeholder): replace after verifying no unsupported causal claims",
        ...(visual
          ? {
              diversity: "PASS (placeholder): replace after checking band visual inventory",
              encoding: "PASS (placeholder): replace after checking marks match data scale",
            }
          : {}),
      },
    },
  };

  const errors = checkDossier(dossier, id);
  if (errors.length) {
    throw new Error(`internal starter dossier validation failed: ${errors.join("; ")}`);
  }
  return dossier;
}

export function renderSlideMarkdown({
  id,
  title,
  steps = 2,
  illustrative = false,
} = {}) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id || ""))) {
    throw new Error(`id "${id ?? ""}" must be a kebab-case slide id`);
  }
  if (!String(title || "").trim()) {
    throw new Error("--title is required and should be an active-verb assertion");
  }
  if (!Number.isInteger(steps) || steps < 0 || steps > 20) {
    throw new Error("--steps must be an integer from 0 to 20");
  }
  const lines = [`### ${title.trim()} {#${id}}`];
  if (illustrative) {
    lines.push("", "#### Notes", "", "illustrative");
  }
  lines.push(
    "",
    "#### Summary",
    "",
    `${title.trim()}.`,
    "",
    "#### Keywords",
    "",
    id.split("-").join(", "),
    "",
    "#### Captions",
    "",
    "- Spoken setup line that complements rather than repeats the slide text.",
    "- Spoken takeaway line naming what changed and why it matters."
  );
  if (steps > 0) {
    lines.push("", "#### Steps", "");
    for (let i = 1; i <= steps; i++) {
      lines.push(`- Step ${i} reveal description.`);
    }
  }
  lines.push(
    "",
    "#### Visualization",
    "",
    "slide-type: data",
    "analytical-intent: flow",
    "narrative-pattern: reveal",
    "techniques: timeline",
    "composition: single",
    `animation: ${steps > 0 ? "progressive-reveal" : "none"}`,
    ""
  );
  return lines.join("\n");
}

function formatVocabText(cat) {
  const lines = [
    "# Story Dossier & slides.md Canonical Vocabulary",
    "",
    "## Dossier enums (story/check.mjs)",
    `- status: ${cat.dossier.status.join(", ")}`,
    `- intent.source: ${cat.dossier.intentSources.join(", ")}`,
    `- evidence[].level: ${cat.dossier.evidenceLevels.join(", ")}`,
    `- narrative.patterns[]: ${cat.dossier.narrativePatterns.join(", ")}`,
    `- narrative.structure: ${cat.dossier.narrativeStructures.join(", ")}`,
    `- narrative.techniques[]: ${cat.dossier.narrativeTechniques.join(", ")}`,
    `- concepts[].stars: ${cat.dossier.conceptStars.join(", ")}`,
    `- concepts[].scores: ${cat.dossier.conceptScores.join(", ")} (integers 0-3)`,
    `- metaphor.mechanics[] prefixes: ${cat.dossier.metaphorMechanics.join(", ")} (write "<kind>: how")`,
    `- layout archetypes: ${cat.dossier.layouts.join(" | ")}`,
    `- review.scores: ${cat.dossier.reviewScores.join(", ")} (integers 0-3; honesty & grounding >= 2)`,
    `- review.tests: ${cat.dossier.reviewTests.join(", ")} (+ ${cat.dossier.visualReviewTests.join(", ")} when visualization is set)`,
    "",
    "## Visualization vocabulary (build/visualization.js)",
    `- modes: ${cat.visualization.modes.join(", ")}`,
    `- type: ${cat.visualization.slideTypes.join(", ")}`,
    `- intent: ${cat.visualization.analyticalIntents.join(", ")}`,
    `- pattern: ${cat.visualization.narrativePatterns.join(", ")}`,
    `- technique: ${cat.visualization.techniques.join(", ")}`,
    `- engines.considered: ${cat.visualization.engines.join(", ")}`,
    `- composition: ${cat.visualization.compositions.join(", ")}`,
    `- animation: ${cat.visualization.animations.join(", ")}`,
    `- visual scores: ${cat.visualization.scores.join(", ")} (integers 0-3; selected accuracy >= 2)`,
    "",
    "## slides.md section rules (build/slides.js & build/lint.js)",
    `- Exact field order: ${cat.slidesMd.fieldOrder.join(" -> ")}`,
    `- Notes cues: include ${cat.slidesMd.notesCues.join(", ")} in speaker notes`,
    `- Step sync: #### Steps bullet count must equal stepper(N) / steps() total in JS`,
    `- Illustrative parity: if stage/notes/slides.md marks illustrative/synthetic/simulated, mirror across all three`,
  ];
  return lines.join("\n");
}

export function main(argv = process.argv.slice(2), log = console.log) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === "--help" || cmd === "-h") {
    log(HELP);
    return 0;
  }
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      json: { type: "boolean" },
      band: { type: "string", default: "main" },
      role: { type: "string" },
      status: { type: "string", default: "measured" },
      visual: { type: "boolean", default: true },
      "no-visual": { type: "boolean" },
      title: { type: "string" },
      steps: { type: "string", default: "2" },
      illustrative: { type: "boolean" },
      out: { type: "string" },
    },
  });
  if (values.help) {
    log(HELP);
    return 0;
  }
  if (cmd === "vocab") {
    const cat = vocabularyCatalog();
    log(values.json ? JSON.stringify(cat, null, 2) : formatVocabText(cat));
    return 0;
  }
  if (cmd === "init") {
    if (positionals.length !== 1) throw new Error("init requires exactly one <slide-id>.");
    const dossier = buildStarterDossier({
      id: positionals[0],
      band: values.band,
      ...(values.role ? { role: values.role } : {}),
      status: values.status,
      visual: !values["no-visual"] && values.visual,
    });
    const text = JSON.stringify(dossier, null, 2) + "\n";
    if (values.out) {
      const target = resolve(values.out);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, text);
      log(`wrote starter dossier for #${dossier.id} to ${target}`);
    } else {
      log(text.trimEnd());
    }
    return 0;
  }
  if (cmd === "slide-md") {
    if (positionals.length !== 1) throw new Error("slide-md requires exactly one <slide-id>.");
    const md = renderSlideMarkdown({
      id: positionals[0],
      title: values.title,
      steps: Number(values.steps),
      illustrative: !!values.illustrative,
    });
    if (values.out) {
      const target = resolve(values.out);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, md);
      log(`wrote slides.md section for #${positionals[0]} to ${target}`);
    } else {
      log(md.trimEnd());
    }
    return 0;
  }
  throw new Error(`Unknown command "${cmd}" (expected vocab, init, or slide-md).`);
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`cracktro dossier: ${error.message}`);
    process.exitCode = 1;
  }
}
