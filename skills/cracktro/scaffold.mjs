#!/usr/bin/env node
import { isMain } from "./is-main.mjs";
import { publishThumbnails } from "./thumbnails.mjs";
// Starts a cracktro deck in the current repository, wherever this skill is installed (`gh skill install`).
// Run from the root of your checkout:
//   node <skill-dir>/scaffold.mjs [--root DIR] [--dir DIR] [--title TEXT] [--voice DIR] [--with LIST] [--minimal | --scheme auto|dark|light [--skin NAME] | --reading [--only ID] | --validate-sources | --version]
// Engine files (engine/: runtime.js, runtime.d.ts, fonts, mascot avatars) are copied from this skill's folder, so the
// installed skill version is the engine version; rerun after `gh skill update` to update them. Optional modules
// (OPTIONAL_ENGINE: simulator models, kinetic, treemap, repotown, graph, uas, room, Cracktro3D, voxels and the #feature-* demo assets) are copied only when the deck's
// index.html, deck.js or deck/<id>.js reference their globals or files, or --with names them. runtime.js is stamped
// with the release tag from the installer's SKILL.md metadata (CracktroDeck.release); --version prints that identity. Talk files (index.html,
// deck.js, deck/<id>.js, slides.md and slides/<id>.md) are seeded once from the self-teaching tutorial in
// starter/ (a cracktro about cracktro: shared deck.js plus one deck/<id>.js file per slide), or a small single-file
// authoring skeleton with --minimal. --scheme auto (the default) writes a dark-authored starter with
// create({ scheme: "auto" }); the tutorial defaults to the GitHub skin.
// --scheme dark keeps it dark for every viewer; --scheme light writes a light skeleton instead: deck.js sets
// create({ scheme: "light" }) and index.html paints a light loader; the tutorial is dark or auto.
// A new index.html loads sim.js, plot.js and measurements.js when used after runtime.js and every deck/<id>.js in slide-list order before deck.js;
// each run warns about slide files index.html does not load.
// captions.json is seeded from the canonical slide list only when missing; a docs build generates captions.js.
// A deck README.md with update instructions is written only when missing; fresh tutorials also document their examples.
// --voice DIR (default: the layout's `voice` key) names a recorded voice track (index.json plus <id>.webm, built by
// tts/voice.mjs) kept outside the deck; every run copies its new or changed files into <deck>/voice/. A new
// index.html loads voice/index.js before the slide files whenever the deck has one.
// --validate-sources checks required existing talk files, symlinks and slide fields without scaffolding.
// The layout's `people` (mascots|github) and `engines` (workflow|random) modes are mirrored into index.html's
// cracktro-people and cracktro-engines metas on every run.
// Paths come from the repository's deck layout, LAYOUT front matter (`deck`, `slides`, `serve`), written on first
// run per setup.md; --dir overrides `deck` (slides.md then sits beside it) and, like `deck`, must stay inside the
// repository root or the OS temp folder. No layout and no --dir is an error:
// the layout differs per repository, so it is discovered, never assumed.
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { iconBundle } from "./icons/bundle.mjs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createBuild } from "./build/index.js";
import { parseLegacyData, renderData, renderLegacyData } from "./build/data.js";
import { noScriptLanding, syncNoScript } from "./build/slides.js";
import { aggregateBibliography, registryDirectory, registryFiles, writeBibliography } from "./build/bibliography.js";
import { inspectBands, syncPreviewRoutes } from "./build/deck.js";
import { parseListElements, parseObjectLiteral, tokenizeWithSpans } from "./build/split.js";
import { checkImages, renderImages } from "./build/images.js";
import { checkpointsMode, enginesMode, findLayoutRoot, findWorkspace, LAYOUT, layoutSource, ONTOLOGY, ontologyFile, peopleMode, readLayout, runtimeDirectory, thumbnailMode } from "./build/layout.js";
import { checkOntologyAssets, loadOntology, syncOntology } from "./build/ontology.js";
import { acceptLocalizations, checkLocalizations } from "./build/localization-files.js";
import { describeRelease, installedRelease, RELEASE_TAG, stampRuntime } from "./release.mjs";
import { bindPageUrl, captionsData, createSlidesFile, loadSlides, missingReading, parseSlides, readingData, readSlideOrder, readSlidesMarkdown, renderCaptions, renderReading, serializeJsonLd, slideSourceFiles, syncPageUrl } from "./build/slides.js";
import { parseRemote, repo as repositorySlug, repoRoot } from "./refresh/repo.mjs";
import { installedTsc, tscCommand, tscOnPath } from "./lsp/typescript.mjs";
import createDebug from "./debug.mjs";

export { LAYOUT, readLayout };

const HERE = dirname(fileURLToPath(import.meta.url));
const log = createDebug("cracktro:scaffold");
const logRuntime = log.extend("runtime");
export const ENGINE_DIR = join(HERE, "engine");

const within = (base, path) => {
  const rel = relative(base, path);
  return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`);
};
// The deck directory the scaffold writes to: --dir (or the layout's `deck`), relative to the repository root unless
// absolute, and only inside that root or the OS temp folder, so a mistyped path cannot write anywhere else.
export function deckDirIn(root, dir, tmp = tmpdir()) {
  const path = resolve(root, dir);
  const bases = [resolve(root), resolve(tmp)];
  try {
    bases.push(realpathSync(tmp));
  } catch {}
  if (!bases.some(base => within(base, path))) throw new Error(`deck directory ${path} is outside the repository (${resolve(root)}) and the temp folder (${resolve(tmp)})`);
  return path;
}

export function validateDeckSources(root, deckDir, slidesFile, { localization = true } = {}) {
  const repo = resolve(root);
  const deck = resolve(repo, deckDir);
  const slides = resolve(repo, slidesFile);
  const sourceFiles = [join(deck, "index.html"), join(deck, "deck.js"), slides];
  const checked = new Set();
  const checkPath = target => {
    const path = resolve(target);
    const rel = relative(repo, path);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)) {
      throw new Error(`Cracktro source is outside the repository: ${target}`);
    }
    let current = repo;
    for (const part of rel.split(sep).filter(Boolean)) {
      current = join(current, part);
      if (checked.has(current)) continue;
      checked.add(current);
      let stat;
      try {
        stat = lstatSync(current);
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return;
        throw error;
      }
      if (stat.isSymbolicLink()) {
        throw new Error(`Cracktro source contains symbolic links: ${relative(repo, current)}`);
      }
    }
  };
  for (const file of sourceFiles) {
    checkPath(file);
    let stat;
    try {
      stat = lstatSync(file);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        throw new Error(`Missing required cracktro source: ${relative(repo, file)}`);
      }
      throw error;
    }
    if (!stat.isFile()) {
      throw new Error(`Required cracktro source is not a regular file: ${relative(repo, file)}`);
    }
  }
  for (const part of slideSourceFiles(slides).slice(1)) {
    checkPath(part);
    if (!lstatSync(part).isFile()) throw new Error(`Required cracktro source is not a regular file: ${relative(repo, part)}`);
  }
  const scan = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        throw new Error(`Cracktro source contains symbolic links: ${relative(repo, path)}`);
      }
      if (entry.isDirectory()) scan(path);
    }
  };
  scan(deck);
  if (localization) checkLocalizations(deck);
}

// Core engine files, copied into each runtime directory at the same path as under engine/.
export const CORE_ENGINE = [
  "runtime.js",
  "runtime.d.ts",
  "reactive.js",
  "reactive.d.ts",
  "viz.d.ts", "sketch.d.ts", "cracktrocad.d.ts",
  "localization.js",
  "slide-worker.js",
  "animation.js",
  "soundtrack.js",
  "applier.js",
  "protocol.js",
  "migrations/index.js",
  "operators/index.js",
  "operators/StepRise.js",
  "operators/PointCloud.js",
  "operators/Ambient.js",
  "worker/index.js",
  "worker/runtime.js",
  "worker/validate.js",
  "worker/expression.js",
  "worker/signals.js",
  "worker/tracks.js",
  // Only spatial viewers and exports fetch this file.
  "spatial.js",
  // Loaded only for language-tagged source listings.
  "syntax-worker.js",
  // PDF export (share dialog, PDF tab): loaded by runtime.js from beside it on first use.
  "pdf.js",
  // Diagnostic logging (window.CracktroDebug): loaded by runtime.js only when ?debug= or localStorage "debug" is set.
  "debug.js",
  // Presentation-aware diagnostics for agents (verify/diagnose.mjs): loaded by runtime.js only on controller.diagnose().
  "diagnose.js",
  "fonts/MonaspaceNeonVF.woff",
  "fonts/MonaspaceNeonVF.pdf.json",
  "fonts/Monaspace-LICENSE.txt",
  "fonts/MonaSansVF.woff2",
  "fonts/MonaSansVF.pdf.json",
  "fonts/MonaSans-LICENSE.txt",
];

// The compiler and browser ship the same dependency-free localization implementation.
export const engineSource = file => file === "localization.js"
  ? fileURLToPath(new URL("./build/localization.js", import.meta.url))
  : join(ENGINE_DIR, file);

// Keep the complete release module graph, including the module worker, out of decks that don't use RepoTown.
const repotown = JSON.parse(readFileSync(join(ENGINE_DIR, "repotown/release.json"), "utf8"));
const repotownFiles = Object.keys(repotown.files).filter(name => !name.startsWith("phone.")).map(name => `repotown/${name}`);

// Optional engine modules and demo assets, copied only when the deck's index.html, deck.js or deck/<id>.js mention
// one of `uses` (a global or file name) or `--with <name>` asks for them; `needs` names modules they depend on.
// The demo assets are Cracktro's own #feature-* data: only a deck that still loads them by path receives them.
const shaderFiles = ["shader-program.js", "shader-graph.js", "shader-presets.js"];
const phaseCore = ["phase", "phase-models", "phase-analysis"];
const phaseScripts = [...phaseCore, "phase-observations", "phase-render", "phase-playback"];
// Worker imports are files, not page dependencies. Even --with viz-plot only installs the Viz host.
const contours = ["viz-contours.js", "viz-contours.d.ts"];
const visualizationHelpers = {
  plot: [], matrix: ["viz-plot.js"], field: contours,
  dynamics: ["viz-plot.js", "sim.js", ...contours, ...phaseCore.map(name => `${name}.js`)],
  flow: [], hierarchy: [], multivariate: ["viz-plot.js"], sets: [],
  math: ["viz-plot.js", ...contours], decision: ["viz-plot.js", ...contours],
};
const visualizationModules = Object.fromEntries(Object.entries(visualizationHelpers).map(([engine, helpers]) => {
  const name = `viz-${engine}`;
  return [name, { files: [`${name}.js`, `${name}.d.ts`, ...helpers], uses: [], needs: ["viz"] }];
}));
export const OPTIONAL_ENGINE = {
  // Mascot avatars (mona, ducky and the RepoTown residents) drawn for people: aw person nodes, aw.who, aw.crew and aw.history faces, graph `mascot`
  // nodes and anonymous room members.
  avatars: { files: ["mona", "ducky", "waypoint", "tusk", "pip", "patch", "beacon", "howl"].map(m => `assets/avatars/${m}.jpg`),
    uses: ["aw.person", "aw.developer", "aw.maintainer", "aw.contributor", "aw.who", "aw.crew", "aw.avatars", "who:", "mascot", "avatar", "avatars", "assets/avatars/"] },
  // Artwork for the GitHub skin's opt-in slide templates (mona, floatingMona).
  "github-skin": { files: ["assets/github-skin/universe-mona.webp", "assets/github-skin/mona-full.png", "assets/github-skin/LICENSE.txt"],
    uses: ["github.slideTemplates", "slideTemplates.mona", "floatingMona", "assets/github-skin/"] },
  // Micro-simulators (window.CracktroSim, simulator.md): idle until a slide attaches one, which runs it in a Worker.
  // Hardware-style controls (window.CracktroKnobs) are loaded by CracktroSim.knobs() from beside sim.js on first use.
  sim: { files: ["sim.js", "knobs.js"], uses: ["CracktroSim", "CracktroKnobs", "sim.js", "knobs.js"] },
  pipeline: { files: ["pipeline.js"], uses: ["CracktroSim.pipeline", "pipeline.js"], needs: ["sim"] },
  agents: { files: ["agents.js"], uses: ["CracktroSim.agents", "agents.js"], needs: ["sim"] },
  dynamics: { files: ["dynamics.js"], uses: ["CracktroSim.dynamics", "dynamics.js"], needs: ["sim"] },
  "monte-carlo": { files: ["monte-carlo.js"], uses: ["CracktroSim.monteCarlo", "monte-carlo.js"], needs: ["sim"] },
  population: { files: ["population.js"], uses: ["CracktroSim.population", "population.js"], needs: ["sim"] },
  inference: { files: ["inference.js"], uses: ["CracktroSim.inference", "inference.js"], needs: ["sim"] },
  bayes: { files: ["bayes.js"], uses: ["CracktroSim.bayes", "bayes.js"], needs: ["sim"] },
  regression: { files: ["regression.js"], uses: ["CracktroSim.regression", "regression.js"], needs: ["sim"] },
  causal: { files: ["causal.js"], uses: ["CracktroSim.causal", "causal.js"], needs: ["sim"] },
  statistics: { files: [], uses: [], needs: ["monte-carlo", "population", "inference", "bayes", "regression", "causal"] },
  pde1d: { files: ["pde1d.js"], uses: ["CracktroSim.pde1d", "pde1d.js"], needs: ["sim"] },
  variational: { files: ["variational.js"], uses: ["CracktroSim.variational", "variational.js"], needs: ["sim"] },
  physics2d: { files: ["physics2d.js"], uses: ["CracktroPhysics2D", "physics2d.js"], needs: ["sim"] },
  // Kinetic code storytelling (window.CracktroKinetic, kinetic.md): idle until a slide calls CracktroKinetic.slide().
  kinetic: { files: ["kinetic.js"], uses: ["CracktroKinetic", "kinetic.js"] },
  "3d": { files: ["cracktro3d.js", ...shaderFiles], uses: ["Cracktro3D", "cracktro3d.js", "scene3D"] },
  // Parametric mechanical models (cracktrocad.md): compiled in the browser into one Cracktro3D scene.
  // Only the annotation half of Sketch: an authored deck/sketch.js helper stays untouched.
  cad: { files: ["cracktrocad.js", "sketch-value.js", "sketch-geometry.js", "sketch-annotations.js"], uses: ["CracktroCAD", "cracktrocad.js"], needs: ["3d"] },
  voxels: { files: ["voxels.js", "voxel-bricks.js", "voxel-worker.js", "voxel-patches.js", "voxel-writer.js",
    ...["raycast.vert", "raycast.frag", "write.vert", "write.frag", "city.glsl", "replace.glsl"].map(file => `assets/voxels/${file}`)],
    uses: ["CracktroVoxels", "voxels.js"], needs: ["3d"] },
  "art-direction": { files: ["art-direction.js", "art-direction.d.ts"], uses: ["CracktroArt", "art-direction.js"] },
  sketch: { files: ["sketch.js", "sketch-value.js", "sketch-geometry.js", "sketch-annotations.js",
    "sketch-illustrations.js", "sketch-prediction.js"], uses: ["CracktroSketch", "sketch.js"] },
  plot: { files: ["plot.js"], uses: ["CracktroPlot", "plot.js"] },
  viz: { files: ["viz.js", "viz-worker.js"], uses: ["viz.js"] },
  ...visualizationModules,
  // D3-shaped authoring compiled to Viz scenes (d3.md). Code use only: prose that names CracktroD3 copies nothing.
  d3: { files: ["cracktro-d3.js", "cracktro-d3.d.ts"], uses: ["cracktro-d3.js"], needs: ["viz"] },
  phase: { files: [...phaseScripts.map(name => `${name}.js`), "phase-sim.js", "phase-worker.js",
    "phase.d.ts", "phase-observations.d.ts", "phase-render.d.ts"],
    uses: ["CracktroDynamics", ...phaseScripts.map(name => `${name}.js`), "phase-sim.js"], needs: ["sim", "plot"] },
  scenes: { files: ["scenes.js"], uses: ["CracktroScenes", "scenes.js"] },
  shaders: { files: ["shaders.js", ...shaderFiles], uses: ["shaders.js", "CracktroDeck.shader"] },
  // Hierarchical treemaps (window.CracktroTreemap, treemap.md): loaded only by an exploring slide.
  treemap: { files: ["treemap.js"], uses: ["CracktroTreemap", "treemap.js"] },
  diagram: { files: ["diagram.js"], uses: ["CracktroDiagram", "diagram.js"] },
  measurements: { files: ["measurements.js"], uses: ["CracktroMeasurements", "measurements.js"] },
  // Deck lifecycle adapter and immutable upstream release, never rebuilt from local game sources.
  repotown: { files: ["repotown.js", "repotown/release.json", ...repotownFiles],
    uses: ["CracktroRepotown", "repotown.js"], needs: ["room"] },
  // Graphs (window.CracktroGraph, graph.md): graph.js is loaded by a slide that shows a graph; its dedicated layout
  // worker imports the vendored MSAGL layout core (msagl.js, written by graph/vendor.mjs) from beside it.
  graph: { files: ["graph.js", "msagl.js", "msagl-LICENSE.txt"], uses: ["CracktroGraph", "graph.js", "msagl.js"] },
  ontology: { files: ["ontology.js"], uses: [], needs: ["graph"] },
  // Automatic checkpoint slides (checkpoints.md): loaded lazily by the runtime when the page carries the layout's
  // `checkpoints: on` meta, which is also how rescans and update.mjs find it.
  checkpoint: { files: ["checkpoint.js"], uses: ['cracktro-checkpoints" content="on"'], needs: ["quiz"] },
  // Live audience room client (window.CracktroRoom, room.md): presence pill and join dialog; idle unless the deck was
  // opened from `serve.mjs --room` with its presenter token.
  room: { files: ["room.js"], uses: ["CracktroRoom", "room.js"], needs: ["avatars"] },
  // Live quiz, vote and leaderboard slides (window.CracktroQuiz, room-activities.md "Activities"): a local countdown standalone,
  // the room's authoritative activity with room.js.
  quiz: { files: ["quiz.js"], uses: ["CracktroQuiz", "quiz.js"], needs: ["room"] },
  // UAS explorer (uas-explorer.md): sim.js hosts the replay worker, uas.js is both the parser and the worker model,
  // uas-modules.js registers the views.
  uas: { files: ["uas.js", "uas-explorer.js", "uas-modules.js"], uses: ["CracktroUAS", "uas.js", "uas-explorer.js", "uas-modules.js"], needs: ["sim"] },
  // gh-aw's real Go dependency graph shown by #feature-graph, with its layout and tour precomputed (written by graph/gh-aw-go.mjs).
  "graph-demo": { files: ["assets/graph/gh-aw-go.layout.cgl", "assets/graph/gh-aw-go.tour.json"], uses: ["assets/graph/gh-aw-go."], needs: ["graph"] },
  // Synthetic five-agent recording replayed by #feature-uas-explorer (written by uas/synthetic.mjs).
  "uas-demo": { files: ["assets/uas/synthetic-fan-out.jsonl"], uses: ["assets/uas/synthetic-fan-out.jsonl"], needs: ["uas"] },
  // Factory burst fragment shader drawn by #feature-shaders.
  "shader-demo": { files: ["assets/shaders/factory-burst.frag"], uses: ["assets/shaders/factory-burst.frag"], needs: ["shaders"] },
  "relief-demo": { files: ["assets/shaders/land.vert", "assets/shaders/land.frag"], uses: ["assets/shaders/land."], needs: ["3d"] },
  // Preserve the explicit demo selector; the starter now uses the pipeline.
  "sim-demo": { files: [], uses: [], needs: ["pipeline"] },
};

// Every engine file the skill ships (core and optional), at the same path under engine/.
export const ENGINE = [...new Set([...CORE_ENGINE, ...Object.values(OPTIONAL_ENGINE).flatMap(module => module.files)])];

const mentions = (text, use) => {
  const escaped = use.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w-])${escaped}${/\w$/.test(use) ? "(?!\\w)" : ""}`).test(text);
};

function detectGraphOutputs(sources, add) {
  if (!/\b(?:diagram|sketch)\b/.test(sources)) return;
  // deckSources prepends index.html; quotes in HTML prose aren't JS string delimiters.
  const tokens = tokenizeWithSpans(sources.replace(/^\s*<[\s\S]*?<\/html\s*>/i, ""));
  tokens.forEach((key, i) => {
    if ((key.staticText ?? key.text) !== "graph" || ![":", "="].includes(tokens[i + 1]?.text)) return;
    const props = parseObjectLiteral(tokens, i + 2)?.props;
    for (const name of ["diagram", "sketch"]) if (props?.has(name)) add(name);
  });
}

// With a worker binding, copy the layout engine but don't inject it into the page.
function detectVisualizations(sources, add) {
  if (!/\b(?:CracktroViz|viz)\b/.test(sources)) return;
  const worker = engine => {
    add("viz");
    if (Object.hasOwn(visualizationHelpers, engine)) add(`viz-${engine}`);
  };
  const tokens = tokenizeWithSpans(sources.replace(/^\s*<[\s\S]*?<\/html\s*>/i, ""));
  const binding = (start, needsHost) => {
    const props = parseObjectLiteral(tokens, start)?.props;
    if (!props || (needsHost && !props.has("host"))) return;
    if (props.has("states") || props.has("scenes")) worker(props.get("engine")?.tokens[0]?.staticText);
  };
  tokens.forEach((token, i) => {
    for (const inner of token.expressions ?? []) detectVisualizations(inner, add);
    if (token.text === "CracktroViz") add("viz");
    if (token.text === "CracktroViz" && [".", "?."].includes(tokens[i + 1]?.text) && tokens[i + 3]?.text === "(") {
      const method = tokens[i + 2].text;
      if (["compute", "story", "transform"].includes(method)) worker(tokens[i + 4]?.staticText);
      if (method === "mount") binding(parseListElements(tokens, i + 3)?.elements[1]?.startTok, false);
    }
    if ((token.staticText ?? token.text) !== "viz" || ![":", "="].includes(tokens[i + 1]?.text)) return;
    if (tokens[i + 2]?.text !== "[") return binding(i + 2, true);
    for (const { startTok } of parseListElements(tokens, i + 2)?.elements ?? []) binding(startTok, true);
  });
}

// Only a member access (`CracktroD3.story`, `CracktroD3?.compile`) in deck code counts; HTML and comments don't.
function detectD3(sources, add) {
  if (!/\bCracktroD3\b/.test(sources)) return;
  const tokens = tokenizeWithSpans(sources.replace(/^\s*<[\s\S]*?<\/html\s*>/i, ""));
  tokens.forEach((token, i) => {
    for (const inner of token.expressions ?? []) detectD3(inner, add);
    if (token.text === "CracktroD3" && [".", "?."].includes(tokens[i + 1]?.text)) add("d3");
  });
}

// Optional module names a deck uses: those its sources mention plus `selected`, with their dependencies.
export function optionalModules(sources = "", selected = []) {
  const unknown = selected.filter(name => !Object.hasOwn(OPTIONAL_ENGINE, name));
  if (unknown.length) throw new Error(`cracktro: unknown optional module ${unknown.join(", ")}; choose from ${Object.keys(OPTIONAL_ENGINE).join(", ")}`);
  const names = new Set();
  const add = name => {
    if (names.has(name)) return;
    names.add(name);
    for (const need of OPTIONAL_ENGINE[name].needs ?? []) add(need);
  };
  for (const [name, { uses }] of Object.entries(OPTIONAL_ENGINE)) if (uses.some(use => mentions(sources, use))) add(name);
  detectVisualizations(sources, add);
  detectD3(sources, add);
  if (/\bvisual["']?\s*:\s*["']voxels["']/.test(sources)) add("voxels");
  if (/\bscene3D\b/.test(sources) && /\bcad["']?\s*:|[{,]\s*cad\s*[,}]/.test(sources)) add("cad");
  if (/\bgraph\b/.test(sources)) {
    detectGraphOutputs(sources, add);
    if (/\bshader["']?\s*:|[{,]\s*shader\s*[,}]/.test(sources)) add("shaders");
    if (/\bsim["']?\s*:|[{,]\s*sim\s*[,}]/.test(sources)) add("sim");
  }
  // RepoTown is also a common slide title. Match the game global, not prose.
  if (/\b(?:window|globalThis|self)\s*\??\.\s*RepoTown\b|\bRepoTown\s*(?:\??\.[\w$]|\[|\?\.\[)/.test(sources)) add("repotown");
  for (const match of sources.matchAll(/\blazyEngine\s*\(\s*(["'`])(3d|cad|graph|ontology|kinetic|repotown|uas|shader)\1/g)) add(match[2] === "shader" ? "shaders" : match[2]);
  for (const name of selected) add(name);
  return Object.keys(OPTIONAL_ENGINE).filter(name => names.has(name));
}

// Engine files a deck receives: the core files plus its optional modules' files.
export const engineFiles = (sources = "", selected = []) => [...new Set([...CORE_ENGINE, ...optionalModules(sources, selected).flatMap(name => OPTIONAL_ENGINE[name].files)])];

export function copyOntologyAssets(dir) {
  copyRuntime(dir, ["ontology"], { optionalOnly: true });
}

const pageModules = ["sim", "plot", "phase", "viz", "d3", "measurements", "art-direction", "voxels", "diagram", "sketch"];
const scriptPrefix = html => /<script\b[^>]*?\ssrc=["'](\.\.?\/(?:[^"']+\/)?)runtime\.js["']/i.exec(html)?.[1];

// These page script names can also belong to authored helpers.
export function localEngineScript(file, dir) {
  if (!["scenes.js", "viz.js", "sketch.js"].includes(file)) return ENGINE.includes(file);
  if (!dir) return false;
  const local = join(dir, file);
  checkNoSymlinkAncestors(dir, local);
  if (!existsSync(local)) return true;
  if (file === "viz.js" || file === "sketch.js") {
    const host = readFileSync(local, "utf8").replaceAll("\r\n", "\n");
    // Only the exact unmarked preview predating the ownership header is safe to upgrade.
    return host.startsWith(`// cracktro-runtime: ${file}\n`) ||
      (file === "viz.js" && createHash("sha256").update(host).digest("hex") === "7f07b8c1292647a00afeba7eda88996aa55fd506be9390948948a2b734c9f9dd");
  }
  return readFileSync(local).equals(readFileSync(join(ENGINE_DIR, file)));
}

function requireEngineHost(dir, file) {
  if (!localEngineScript(file, dir))
    throw new Error(`cracktro: refusing to overwrite authored ${join(dir, file)}; rename the helper before installing ${file === "viz.js" ? "CracktroViz" : "CracktroSketch"}`);
}

function moduleSources(file, dir) {
  // Ignore references to authored helpers in script tags and literal imports alike.
  const helpers = /(["'`])((?:[^"'`?#\r\n]*\/)?(?:scenes|viz|sketch)\.js)(?=["'`?#])/g;
  return readFileSync(file, "utf8").replace(helpers, (ref, quote, path) => {
    const name = relative(dir, resolve(dirname(file), path));
    if (name.startsWith(`deck${sep}`)) return quote;
    return ENGINE.includes(name) && !localEngineScript(name, dir) ? quote : ref;
  });
}

// The deck's authored sources that decide its optional modules: index.html, deck.js and deck/<id>.js.
const deckSourceFiles = dir =>
  [join(dir, "index.html"), join(dir, "deck.js"), ...(existsSync(join(dir, "deck")) ? readdirSync(join(dir, "deck")).filter(file => file.endsWith(".js")).map(file => join(dir, "deck", file)) : [])]
    .filter(file => existsSync(file));

const compiler = installedTsc(process.env.CRACKTRO_LSP_TOOLS);

function typecheckDeck(dir, selected) {
  const files = deckSourceFiles(dir).filter(file => file.endsWith(".js"));
  if (!files.length) throw new Error(`no deck JavaScript found in ${dir}`);
  const declarations = engineFiles(deckSources(dir), selected).filter(f => f.endsWith(".d.ts")).map(engineSource);
  const bin = compiler ?? tscOnPath();
  if (!bin) throw new Error("--typecheck requires TypeScript 7 (tsc on PATH or CRACKTRO_LSP_TOOLS)");
  const { command, args } = tscCommand(bin, ["--ignoreConfig", "--strict", "false", "--noEmit", "--allowJs", "--checkJs", "--target", "ES2022", "--module", "ESNext",
    "--lib", "ES2022,DOM,DOM.Iterable", ...declarations, ...files]);
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`JavaScript type check failed for ${dir}`);
}

export const deckSources = dir => deckSourceFiles(dir).map(file => moduleSources(file, dir)).join("\n");

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// One argument for a copy-paste command line: bare when it has no shell metacharacters, otherwise single-quoted so
// $, backticks and backslashes stay literal (POSIX shells: ' becomes '\''; PowerShell on Windows: ' becomes '').
export const shellQuote = (arg, platform = process.platform) => {
  const s = String(arg);
  if (/^[\w@%+=:,./-]+$/.test(s) || (platform === "win32" && /^[\w@+=:,./\\-]+$/.test(s))) return s;
  return platform === "win32" ? `'${s.replaceAll("'", "''")}'` : `'${s.replaceAll("'", `'\\''`)}'`;
};

// First-paint loader (#cracktro-loader): inline HTML and CSS painted before any script runs; runtime.js fades it out.
// gh-aw's index.html embeds the same block (test-enforced); a deck's own index.html may restyle it freely.
export const loaderHead = String.raw`    <!-- Loader: painted from this inline HTML and CSS before deferred scripts run (system fonts, optional cover, transform-only
      animation); runtime.js fades it out after the deck's first frame. Theme it with the --ld-* variables below (each
      skin's are saved by the runtime in localStorage aw-loader and applied by the inline script) and configure it with
      create({ loader }). -->
    <style>
      html { background: #0d1117; }
      #cracktro-loader {
        --ld-bg: #0d1117; --ld-fg: #f0f6fc; --ld-muted: #9198a1; --ld-accent: #3fb950; --ld-track: #ffffff1f;
        --ld-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
        --ld-size: clamp(40px, 7vw, 120px); --ld-fade: 0.4s;
        position: fixed; inset: 0; z-index: 2147483646; display: flex; flex-direction: column; align-items: center;
        justify-content: center; gap: 24px; padding: 24px; box-sizing: border-box; text-align: center;
        background: var(--ld-bg); color: var(--ld-fg); font: 16px/1.4 var(--ld-font); transition: opacity var(--ld-fade) ease;
        pointer-events: none;
      }
      #cracktro-loader p { margin: 0; }
      #cracktro-loader .ld-kicker { color: var(--ld-muted); font-size: 14px; letter-spacing: 0.12em; text-transform: uppercase; }
      #cracktro-loader .ld-title { max-width: 14ch; font-size: var(--ld-size); font-weight: 700; line-height: 1.05; letter-spacing: -0.02em; }
      #cracktro-loader .ld-bar { position: relative; width: min(320px, 60vw); height: 4px; overflow: hidden; border-radius: 2px; background: var(--ld-track); }
      #cracktro-loader .ld-bar i { position: absolute; inset: 0; width: 40%; border-radius: inherit; background: var(--ld-accent); animation: ld-run 1.2s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
      #cracktro-loader .ld-note { color: var(--ld-muted); font-size: 14px; }
      #cracktro-loader .ld-error { display: none; color: var(--ld-muted); }
      #cracktro-loader a { color: var(--ld-accent); }
      #cracktro-loader[data-state="error"] .ld-bar, #cracktro-loader[data-state="error"] .ld-note { display: none; }
      #cracktro-loader[data-state="error"] { pointer-events: auto; }
      #cracktro-loader[data-state="error"] .ld-error { display: block; }
      #cracktro-loader[data-state="done"] { opacity: 0; pointer-events: none; }
      #cracktro-loader[data-motion="off"] .ld-bar i { animation: none; width: 100%; opacity: 0.5; }
      @media (prefers-reduced-motion: reduce) { #cracktro-loader .ld-bar i { animation: none; width: 100%; opacity: 0.5; } }
      @keyframes ld-run { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
    </style>
    <noscript><style>#cracktro-loader { display: none; }</style></noscript>`;
const loaderStorageKey = String.raw`var data = document.documentElement?.dataset;
        if (!data?.cracktroStorageScope && /^(?:localhost|127(?:\.\d+){3}|\[::1\])$/i.test(location.hostname)) {
          var identity = location.pathname.replace(/\/index\.html$/, "/") + "\n" + document.title, hash = 2166136261;
          for (var c of identity) hash = Math.imul(hash ^ c.codePointAt(0), 16777619);
          data.cracktroStorageScope = "local/" + (hash >>> 0).toString(16);
        }
        var r = data?.cracktroStorageScope ? "/" + data.cracktroStorageScope + "/" : location.pathname.replace(/[^/]*$/, "");
        var q = function (n) { return r && r !== "/" ? n + "@" + r : n; };`;

export const loaderBody = (title, home = "") => String.raw`    <div id="cracktro-loader" role="status" aria-live="polite">
      <p class="ld-kicker">An interactive talk</p>
      <p class="ld-title">${esc(title)}</p>
      <div class="ld-bar"><i></i></div>
      <p class="ld-note">Loading the talk…</p>
      <p class="ld-error">The talk could not start.${home ? ` <a href="${esc(home)}">Read the documentation instead.</a>` : " Reload the page to try again."}</p>
    </div>
    <script type="module">
      (function () {
        var l = document.getElementById("cracktro-loader");
        var p = function (k) {
          var v = new URLSearchParams(location.hash.slice(1)).get(k);
          return v != null ? v : new URLSearchParams(location.search).get(k);
        };
        ${loaderStorageKey}
        try {
          var m = JSON.parse(localStorage.getItem(q("aw-loader")) || "null"), s = m && m.skins;
          var t = (s && (s[p("skin")] || s[localStorage.getItem(q("aw-skin"))] || s[m.default])) || {};
          for (var k in t) if (/^--ld-[\w-]+$/.test(k)) l.style.setProperty(k, String(t[k]));
          var mo = p("motion");
          if (mo != null ? /^(0|off|false|no)$/i.test(mo) : localStorage.getItem(q("aw-motion")) === "off") l.dataset.motion = "off";
        } catch (e) {}
        addEventListener("load", function () {
          var d = window.CracktroDeck;
          if (l.isConnected && !(d && d.deck && d.deck())) l.dataset.state = "error";
        });
      })();
    </script>`;

const LOADER_THUMBNAIL = /(<div id="cracktro-loader"[^>]*>)(\s*)(?:<p class="ld-kicker">An interactive talk<\/p>\s*<p class="ld-title">([^<]*)<\/p>|<img class="ld-thumbnail" src="[^"]*" alt="([^"]*)"[^>]*>)(?=\s*<div class="ld-bar">)/;

export function loaderThumbnailState(html) {
  if (!/<div id="cracktro-loader"[^>]*>/.test(html)) return "absent";
  const match = LOADER_THUMBNAIL.exec(html);
  if (!match) return "custom";
  return match[3] !== undefined || match[0].includes("data-cracktro-loader-thumbnail") ? "stock" : "supported";
}

// Only replace the scaffold's title block, not a host's custom loading screen.
export function syncLoaderThumbnail(html, src) {
  return html.replace(LOADER_THUMBNAIL,
    (match, open, gap, title, previous) => {
      if (!src) return title !== undefined ? match : `${open}${gap}<p class="ld-kicker">An interactive talk</p>${gap}<p class="ld-title">${previous}</p>`;
      const alt = (title ?? previous).replaceAll('"', "&quot;");
      const marker = title !== undefined || match.includes("data-cracktro-loader-thumbnail") ? " data-cracktro-loader-thumbnail" : "";
      return `${open}${gap}<img class="ld-thumbnail" src="${esc(src)}" alt="${alt}"${marker} decoding="async" style="width:min(90vw,1200px,125vh);height:auto;max-height:66vh;object-fit:contain;border-radius:12px">`;
    });
}

export function syncStorageScope(html, scope) {
  return html.replace(/<html\b[^>]*>/i, tag =>
    tag.replace(/\s+data-cracktro-storage-scope(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=\s|>)/gi, "")
      .replace(/>$/, ` data-cracktro-storage-scope="${esc(scope)}">`));
}

// One deferred tag per slide file (deck/<id>.js), in slide order; they register before deck.js calls create().
export const slideScripts = ids => ids.map(id => `    <script type="module" src="./deck/${esc(id)}.js"></script>\n`).join("");

// Starter schemes: the author picks one. Only "auto" follows the viewer's prefers-color-scheme (a dark deck whose light
// mode the runtime derives); "dark" and "light" never switch.
export const SCHEMES = ["dark", "light", "auto"];
// Light decks: a light first paint after loaderHead (kept byte-identical to gh-aw's); a saved skin's --ld-* still win.
export const loaderLight = String.raw`    <style>
      html { background: #f6f8fa; color-scheme: light; }
      #cracktro-loader { --ld-bg: #f6f8fa; --ld-fg: #1f2328; --ld-muted: #59636e; --ld-accent: #1a7f37; --ld-track: #1f232826; }
    </style>`;

// Auto decks: the light first paint while the viewer picks light (aw-scheme, from the slide map's switch) or, without a
// pick, prefers it; then the viewer's saved loader map (aw-loader-<scheme>, written by the runtime) copied into
// aw-loader before the loader script reads it. Keys use the same deck directory or preview scope as runtime.js.
export const loaderAuto = String.raw`    <style>
      html[data-scheme="light"] { background: #f6f8fa; color-scheme: light; }
      html[data-scheme="dark"] { color-scheme: dark; }
      html[data-scheme="light"] #cracktro-loader { --ld-bg: #f6f8fa; --ld-fg: #1f2328; --ld-muted: #59636e; --ld-accent: #1a7f37; --ld-track: #1f232826; }
    </style>
    <script type="module">
      (function () {
        var s = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
        ${loaderStorageKey}
        try {
          var p = localStorage.getItem(q("aw-scheme"));
          if (p === "light" || p === "dark") s = p;
          var m = localStorage.getItem(q("aw-loader-" + s));
          if (m) localStorage.setItem(q("aw-loader"), m);
        } catch (e) {}
        document.documentElement.dataset.scheme = s;
      })();
    </script>`;

export const validatePreviewUrl = (value, key) => {
  if (!value) return;
  const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1];
  if (!authority || authority.includes("@") || /[\x00-\x20\x7f\\#]/.test(value) || !URL.canParse(value)) {
    throw new Error(`cracktro: layout ${key} must be an absolute HTTP(S) URL without credentials, whitespace, or a fragment`);
  }
};

export function socialCardTags(image, alt, info) {
  const tags = { "twitter:card": image ? "summary_large_image" : "summary" };
  if (image) {
    tags["og:image"] = image;
    if (info) {
      tags["og:image:type"] = `image/${info.format}`;
      tags["og:image:width"] = String(info.width);
      tags["og:image:height"] = String(info.height);
    }
    if (alt) tags["og:image:alt"] = alt;
    tags["twitter:image"] = image;
    if (alt) tags["twitter:image:alt"] = alt;
  }
  return Object.entries(tags).map(([key, value]) => {
    const attr = key.startsWith("og:") ? "property" : "name";
    return { key, value, html: `<meta ${attr}="${key}" content="${esc(value)}">` };
  });
}

export const starterIndex = (title, people = "mascots", engines = "workflow", url = "", slides = [], scheme = "auto", voice = false, social = {}, sim = true, plot = false, measurements = false, images = false) => {
  if (!SCHEMES.includes(scheme)) throw new Error(`cracktro: scheme must be ${SCHEMES.join(", ")}, not ${JSON.stringify(scheme)}`);
  const { "social-title": socialTitle = title, "social-description": description = `An interactive presentation: ${title}.`, "social-image": image = "", "social-image-alt": imageAlt = "", "short-url": shortUrl = "" } = social;
  validatePreviewUrl(url, "url");
  validatePreviewUrl(image, "social-image");
  validatePreviewUrl(shortUrl, "short-url");
  const document = {
    "@context": "https://schema.org",
    "@type": "PresentationDigitalDocument",
    name: String(title),
    description,
    inLanguage: "en",
    url: String(url),
    ...(shortUrl ? { sameAs: shortUrl } : {}),
    hasPart: [],
  };
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
${scheme === "dark" ? "" : `    <meta name="color-scheme" content="${scheme === "light" ? "light" : "dark light"}">
`}    <meta name="cracktro-people" content="${esc(people)}">
    <meta name="cracktro-engines" content="${esc(engines)}">
    <title>${esc(title)}</title>
    <link rel="icon" href="./favicon.svg" type="image/svg+xml">
    <meta name="description" content="${esc(description)}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${esc(socialTitle)}">
    <meta property="og:description" content="${esc(description)}">
    <meta name="twitter:title" content="${esc(socialTitle)}">
    <meta name="twitter:description" content="${esc(description)}">
    ${socialCardTags(image, imageAlt).map(tag => tag.html).join("\n    ")}
${url ? `    <link rel="canonical" href="${esc(url)}">
    <meta property="og:url" content="${esc(url)}">
    <meta name="twitter:url" content="${esc(url)}">
` : ""}${shortUrl ? `    <link rel="shortlink" href="${esc(shortUrl)}">
` : ""}    <script type="application/ld+json">${serializeJsonLd(document)}</script>
${loaderHead}
${scheme === "dark" ? "" : `${scheme === "light" ? loaderLight : loaderAuto}
`}  </head>
  <body>
    <!-- AGENT GUIDE
      Talk content: deck.js (shared styles, themes, sound and the slide kit) and deck/<id>.js (one slide each, loaded
      by the tags below in slide order). The slides.md index (or the layout's slides path) links to slides/<id>.md.
      Update code and Markdown together; preserve stable slide ids. Runtime and fonts are refreshed by scaffold.mjs.
      The docs build fills the slide index below and JSON-LD hasPart from the canonical slide list.

      Keyboard (outside dialogs and text fields):
      Right / Space / Enter: next step, then slide. Left / Backspace: previous step, then slide.
      Meta+Right/Left or Alt+Right/Left: change slide, skipping steps.
      Up/Down: column or band navigation. Shift+Up/Down and PageUp/PageDown: change band. U: parent slide.
      Home / End: first / last slide. Shift+Home: start of band. Digits then Enter: jump by number.
      / or Ctrl+K / Meta+K: search. G: slide map. S: share and export. N: notes. F: fullscreen.
      K: kiosk. C: captions. V: voice. P: presenter window (kiosk only).
      M: sound. Q: motion. T / Shift+T: next / previous skin (when available).
      X: exit filtered view. B: return to tour after a jump (when available).
      Ctrl+1: zoom (+/- adjusts). Ctrl+2: draw. Ctrl+3: break timer.
      In draw mode: R/G/B/O/Y/P selects ink, Ctrl+Z undoes, E erases.
      Ctrl+drag: box. Ctrl+Shift+drag: arrow. Escape: dismiss active tool, notes or kiosk.
      In the slide map, use its keyboard manual for map-specific shortcuts.

      @slide-index-begin
      @slide-index-end
    -->
    ${noScriptLanding(esc(title))}
${loaderBody(title)}
    <script type="module" src="./runtime.js"></script>
${sim ? `    <script type="module" src="./sim.js"></script>
` : ""}${plot ? `    <script type="module" src="./plot.js"></script>
` : ""}${measurements ? `    <script type="module" src="./measurements.js"></script>
` : ""}    <script type="module" src="./captions.js"></script>
${voice ? `    <script type="module" src="./voice/index.js"></script>
` : ""}${images ? `    <script type="module" src="./images.js"></script>
` : ""}${slideScripts(slides)}    <script type="module" src="./deck.js"></script>
  </body>
</html>
`;
};

// Mirrors a layout mode into a deck page: replaces its cracktro-<name> meta, else adds one after the charset.
export const syncMeta = (html, name, value) => {
  const tag = `<meta name="cracktro-${name}" content="${esc(value)}">`;
  const re = new RegExp(`<meta\\s+name="cracktro-${name}"\\s+content="[^"]*"\\s*\\/?>`);
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/(<meta\s+charset="[^"]*"\s*\/?>)(\r?\n?)(\s*)/i, (_, m, nl, ind) => `${m}${nl || "\n"}${ind}${tag}${nl || "\n"}${ind}`);
};
export const syncPeopleMeta = (html, people) => syncMeta(html, "people", people);
// Mirrors the layout's `checkpoints` mode. Pages without it stay byte-identical: `off` removes the tag.
export const syncCheckpointsMeta = (html, mode) => mode === "on" ? syncMeta(html, "checkpoints", "on")
  : html.replace(/[ \t]*<meta\s+name="cracktro-checkpoints"\s+content="[^"]*"\s*\/?>\r?\n?/, "");

// Room must read the presenter token before deck.js starts navigation. Keep an authored room tag untouched.
export function syncCheckpointRoom(html, mode, prefix = "./") {
  const auto = /[ \t]*<script type="module" data-cracktro-checkpoint-room src="[^"]*"><\/script>\r?\n?/;
  if (mode !== "on") return html.replace(auto, "");
  html = html.replace(auto, "");
  if (/<script\b[^>]*\ssrc=["'][^"']*\/room\.js["']/i.test(html)) return html;
  return html.replace(/(<script\b[^>]*\ssrc=["'][^"']*\/runtime\.js["'][^>]*><\/script>)(\r?\n?)([ \t]*)/i,
    (_, runtime, nl, indent) => `${runtime}${nl || "\n"}${indent}<script type="module" data-cracktro-checkpoint-room src="${prefix || "./"}room.js"></script>${nl || "\n"}${indent}`);
}

// Tutorial by default; starter/minimal/ supplies a title, one band and content slide, and a finale; starter/light/ is
// the same skeleton for scheme "light" (with or without minimal: the tutorial is dark or auto). Schemes "auto" and
// "dark" reuse the dark-authored starters, naming the scheme in create({ scheme }).
const STARTER = join(HERE, "starter");

// A deck-local badge, not a shared runtime asset. Vary the dial even when
// several talks use the same product mark. Embed the icon as an inert image.
function syncSticker(dir, html, identity) {
  const file = join(dir, "sticker.svg");
  const png = join(dir, "sticker.png");
  const icon = join(dir, "favicon.svg");
  for (const path of [file, png, icon]) checkNoSymlinkAncestors(dir, path);
  if (existsSync(png)) return syncMeta(html, "sticker", "png");
  html = html.replace(/[ \t]*<meta name="cracktro-sticker" content="png">\r?\n?/, "");
  const previous = existsSync(file) ? readFileSync(file, "utf8") : "";
  const digest = text => createHash("sha256").update(text).digest("hex");
  // Refresh only unedited generated artwork.
  if (previous) {
    const marker = /^<!-- cracktro-sticker:([0-9a-f]+) -->\n/.exec(previous);
    if (!marker || digest(previous.slice(marker[0].length)) !== marker[1]) return html;
  }
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || "Cracktro";
  const seed = createHash("sha256").update(`${identity}\n${title}`).digest();
  const hue = seed.readUInt16BE() % 360;
  const ticks = Array.from(seed, (byte, i) => {
    const length = 12 + byte % 41;
    return `  <path transform="rotate(${i * 11.25} 260 260)" d="M260 46v${length}" stroke="hsl(${(hue + (byte >> 2)) % 360},85%,70%)"/>`;
  });
  const svg = existsSync(icon) ? readFileSync(icon) : null;
  const initials = title.replace(/&[\w#]+;/g, " ").match(/[\p{L}\p{N}]+/gu)?.slice(0, 2).map(word => Array.from(word)[0]).join("") || "C";
  const placeholder = svg && !/^Cracktro\b/i.test(title) && svg.equals(readFileSync(join(STARTER, "favicon.svg")));
  const mark = svg && !placeholder && /<svg\b/.test(svg.toString())
    ? `<image x="120" y="120" width="280" height="280" href="data:image/svg+xml;base64,${svg.toString("base64")}"/>`
    : `<text x="260" y="315" text-anchor="middle" font-family="sans-serif" font-size="156" font-weight="900" fill="white">${esc(initials.toUpperCase())}</text>`;
  const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520">
  <circle cx="260" cy="260" r="240" fill="#0d1117"/>
  <g stroke-width="17" stroke-linecap="round">
${ticks.join("\n")}
  </g>
  ${mark}
</svg>
`;
  const next = `<!-- cracktro-sticker:${digest(badge)} -->\n${badge}`;
  if (next !== previous) writeFileSync(file, next);
  return html;
}
const introDocument = name => JSON.parse(readFileSync(join(STARTER, "content", `${name}.json`), "utf8"));
// Committed beside the deck so anyone (or any agent) can bootstrap an update without the gitignored skill.
export const deckReadme = (tutorial = true) => {
  const text = readFileSync(join(STARTER, "README.md"), "utf8");
  return text
    .replace(/<!-- tutorial-only -->\n([\s\S]*?)<!-- \/tutorial-only -->\n\n/, tutorial ? "$1" : "")
    .replace("starter deck, interactive examples, statistical engines", tutorial
      ? "starter deck, interactive examples, statistical engines"
      : "starter deck, minimal scaffold, slide preview");
};
export const starterSocial = (title, social = {}, scheme = "auto") => {
  const light = scheme === "light";
  const values = {
    TITLE: esc(social["social-title"] || title),
    DESCRIPTION: esc(social["social-description"] || `An interactive presentation: ${title}.`),
    BG: light ? "#f6f8fa" : "#0d1117",
    FG: light ? "#1f2328" : "#f0f6fc",
    MUTED: light ? "#59636e" : "#9198a1",
    ACCENT: light ? "#1a7f37" : "#3fb950",
  };
  return readFileSync(join(STARTER, "og.html"), "utf8").replace(/%(TITLE|DESCRIPTION|BG|FG|MUTED|ACCENT)%/g, (_, key) => values[key]);
};

const variant = (minimal, scheme) => {
  if (!SCHEMES.includes(scheme)) throw new Error(`cracktro: scheme must be ${SCHEMES.join(", ")}, not ${JSON.stringify(scheme)}`);
  return scheme === "light" ? "light" : minimal ? "minimal" : "";
};
const CREATE = "window.CracktroDeck.create({";
const dualSkins = ["gallery", "circuit", "tempo", "playbill", "dracula"];
const lightSkins = [...dualSkins, "editorial", "fieldbook", "workshop", "poster", "folio"];

export function fallbackSkin(project, scheme = "auto") {
  const choices = scheme === "light" ? lightSkins : dualSkins;
  const seed = String(project).trim().toLowerCase().normalize("NFC");
  const hash = createHash("sha256").update(seed).digest().readUInt32BE();
  return choices[hash % choices.length];
}

// Built-in skins the light starter registers by name (the minimal starter registers every built-in).
export const starterSkins = () => [...readFileSync(join(STARTER, "light", "deck.js"), "utf8")
  .matchAll(/^\s+([a-z][\w-]*): window\.CracktroDeck\.skins\.\1,$/gm)].map(m => m[1]);

const fillDeck = (title, minimal, scheme, project, skin) => {
  const template = readFileSync(join(STARTER, variant(minimal, scheme), "deck.js"), "utf8");
  const content = variant(minimal, scheme) ? undefined : introDocument("graph").content;
  if (skin && !template.includes('"%SKIN%"')) throw new Error("cracktro: --skin applies to --minimal or --scheme light starters");
  if (skin && !starterSkins().includes(skin)) throw new Error(`cracktro: unknown skin ${JSON.stringify(skin)} (expected ${starterSkins().join(", ")})`);
  const text = template.replace(/"%(TITLE|INTRO_THEME|SKIN)%"/g, (_, key) => {
    if (key === "SKIN") return JSON.stringify(skin || fallbackSkin(project, scheme));
    return JSON.stringify(key === "TITLE" ? String(title) : content.theme);
  });
  if (scheme === "light") return text;
  if (text.split(CREATE).length !== 2) throw new Error(`cracktro: starter deck.js must call ${CREATE}`);
  const tutorialSkin = !minimal && scheme === "auto" ? '\n    skin: "github",' : "";
  return text.replace(CREATE, `${CREATE}\n    scheme: "${scheme}",${tutorialSkin}`);
};

export const starterDeck = (title, minimal = false, scheme = "auto", project = title, skin = "") => {
  const deck = fillDeck(title, minimal, scheme, project, skin);
  if (variant(minimal, scheme)) return deck;
  // Keep the tutorial self-contained while sharing layouts with the standalone examples.
  const helpers = ["sim-lab.js", "shader-plates.js"].map(file => readFileSync(join(STARTER, file), "utf8"));
  return [...helpers, deck].join("\n");
};

export const modularStarterDeck = (title, minimal = true, scheme = "auto") => starterDeck(title, minimal, scheme);

export const starterSlides = (title, minimal = false, scheme = "auto") =>
  readSlidesMarkdown(join(STARTER, variant(minimal, scheme), "slides.md"))
    .split("%TITLE%").join(String(title).replace(/\s+/g, " ").trim());

// Slide file ids (deck/<id>.js) in slide-list order; files the list does not name follow alphabetically.
function sortedSlideFiles(ids, order, keepUnlisted) {
  const rank = id => (order.includes(id) ? order.indexOf(id) : order.length);
  const files = [...ids].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
  return order.length && keepUnlisted ? files.filter(id => order.includes(id) || keepUnlisted(id)) : files;
}
export const orderSlideFiles = (ids, markdown = "") => sortedSlideFiles(ids, markdown.trim() ? parseSlides(markdown).map(slide => slide.id) : []);
const slideFileIds = dir => existsSync(join(dir, "deck"))
  ? readdirSync(join(dir, "deck")).filter(file => file.endsWith(".js")).map(file => file.slice(0, -3)) : [];
export const slideFiles = (dir, markdown) => orderSlideFiles(slideFileIds(dir), markdown);

const starterSlideSource = file => readFileSync(file, "utf8")
  .replace('"%INTRO%"', () => JSON.stringify({ graph: introDocument("graph"), tracks: introDocument("tracks") }));

// Unlisted scripts can be authored helpers. Only omit an exact, unused starter copy.
function slideScriptIds(dir, order, { html, warn = console.warn } = {}) {
  const loaded = html ? loadedSlideIds(html) : [];
  return sortedSlideFiles(slideFileIds(dir), order, id => {
    if (loaded.includes(id)) return true;
    const file = `deck/${id}.js`;
    const source = readFileSync(join(dir, file), "utf8");
    // A worker model (`CracktroSim.simulator`) loads by URL from its slide, never as a page script.
    if (/\bCracktroSim\.simulator\s*\(/.test(source) && !/\bCracktroDeck\.slide\s*\(/.test(source)) return false;
    for (const folder of ["minimal", "light", ""]) {
      const template = join(STARTER, folder, file);
      if (!existsSync(template) || source !== starterSlideSource(template)) continue;
      warn(`cracktro: skipping ${file}: unchanged starter not in the slide list; review and remove unused source files`);
      return false;
    }
    return true;
  });
}

// Starter slide modules, [id, source] in slide order, for the tutorial, --minimal, or --scheme light.
export const starterSlideFiles = (minimal = false, scheme = "auto") => {
  const sub = join(STARTER, variant(minimal, scheme));
  return slideFiles(sub, readSlidesMarkdown(join(sub, "slides.md"))).map(id => [id, starterSlideSource(join(sub, "deck", `${id}.js`))]);
};
export const modularStarterSlideFiles = (scheme = "auto") => starterSlideFiles(true, scheme);

// A recorded voice track's source index and one <id>.webm per slide.
export const voiceTrackFiles = dir => (existsSync(join(dir, "index.json")) || existsSync(join(dir, "index.js"))
  ? readdirSync(dir).filter(file => file === "index.json" || (!existsSync(join(dir, "index.json")) && file === "index.js") || file.endsWith(".webm")).sort() : []);

function refreshLegacyVoiceData(source, files, dest) {
  const json = join(dest, "index.json");
  if (!files.includes("index.js") || !existsSync(json)) return false;
  const stat = lstatSync(json);
  if (!stat.isFile() || stat.nlink !== 1) throw new Error(`${json}: expected a regular, unlinked voice index`);
  const data = renderData(parseLegacyData(readFileSync(join(source, "index.js"), "utf8"), "CracktroVoice"));
  if (readFileSync(json, "utf8") === data) return false;
  writeFileSync(json, data);
  return true;
}

export const loadedSlideIds = html => [...html.matchAll(/<script\b[^>]*\bsrc="\.\/deck\/([^"]+)\.js"/g)].map(m => m[1]);
// Slide files the page does not load, and slide tags without a file.
export const unloadedSlides = (html, ids) => {
  const tagged = loadedSlideIds(html);
  return [
    ...ids.filter(id => !tagged.includes(id)).map(id => `deck/${id}.js is not loaded; add <script type="module" src="./deck/${id}.js"></script> before deck.js`),
    ...tagged.filter(id => !ids.includes(id)).map(id => `loads deck/${id}.js, which does not exist`),
  ];
};

// Rewrites ./deck/<id>.js script tags immediately before ./deck.js in exact slide-list order.
export const syncSlideScripts = (html, ids) => {
  const cleaned = html.replace(/^[ \t]*<script\b[^>]*\bsrc="\.\/deck\/[^"]+\.js"[^>]*><\/script>\r?\n?/gm, "");
  const anchor = /^([ \t]*)(<script\b[^>]*\bsrc="\.\/deck\.js"[^>]*><\/script>)(\r?\n|$)/m;
  if (!anchor.test(cleaned)) throw new Error('cracktro: index.html has no <script type="module" src="./deck.js"> tag');
  return cleaned.replace(anchor, (_, indent, deckTag, nl) => {
    const lineEnd = nl || "\n";
    const scripts = ids.map(id => `${indent}<script type="module" src="./deck/${esc(id)}.js"></script>${lineEnd}`).join("");
    return `${scripts}${indent}${deckTag}${nl}`;
  });
};

export const runtimePrefix = (dir, runtime) => {
  const path = relative(dir, runtime).split(sep).map(part => encodeURIComponent(part).replaceAll("'", "%27")).join("/");
  return path ? `${path === ".." || path.startsWith("../") ? "" : "./"}${path}/` : "./";
};

// Move only engine scripts, never deck code, simulator models or captions.
export function relocateRuntime(html, prefix, dir) {
  const current = scriptPrefix(html);
  if (!current && prefix === "./") return html;
  if (!current) throw new Error("cracktro: expected a relative runtime.js script in index.html");
  return html.replace(/(<script\b[^>]*?\ssrc=)(["'])([^"']+)\2/gi, (tag, start, quote, src) => {
    const file = src.startsWith(current) ? src.slice(current.length) : src.startsWith("./") ? src.slice(2) : "";
    const shared = current !== "./" && src.startsWith(current) && ENGINE.includes(file);
    if (!shared && !localEngineScript(file, dir)) return tag;
    return `${start}${quote}${prefix}${file}${quote}`;
  });
}

// Only insert automatic page scripts. Explicit tags are moved in place by relocateRuntime.
export const syncOptionalScripts = (html, modules = [], prefix = "./") => {
  const base = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const script = name => new RegExp(`<script\\b[^>]*\\ssrc=["']${base}${name}\\.js["'][^>]*>\\s*<\\/script\\s*>`, "i");
  const missing = pageModules.filter(name => modules.includes(name))
    .flatMap(name => name === "phase" ? phaseScripts : name === "d3" ? ["cracktro-d3"] : [name]).filter(name => !script(name).test(html));
  if (!missing.length) return html;

  const lineEnding = html.includes("\r\n") ? "\r\n" : "\n";
  const runtime = script("runtime").exec(html);
  const deck = /<script\b(?=[^>]*\ssrc=["']\.\/deck(?:\/[^"']+)?\.js["'])[^>]*><\/script\s*>/i.exec(html);
  const anchor = runtime ?? deck;
  if (!anchor) throw new Error('cracktro: index.html has no runtime.js or deck.js script tag for optional modules');
  const lineStart = html.lastIndexOf("\n", anchor.index - 1) + 1;
  const indent = /^[ \t]*/.exec(html.slice(lineStart, anchor.index))[0];
  const tagsFor = names => names.map(name => `${indent}<script type="module" src="${prefix}${name}.js"></script>`).join(lineEnding);
  const afterCore = script("phase").test(html) ? missing.filter(name => phaseScripts.includes(name)) : [];
  const tags = tagsFor(missing.filter(name => !afterCore.includes(name)));
  if (tags) {
    const end = anchor.index + anchor[0].length;
    html = runtime ? html.slice(0, end) + lineEnding + tags + html.slice(end)
      : html.slice(0, lineStart) + tags + lineEnding + html.slice(lineStart);
  }
  return afterCore.length ? html.replace(script("phase"), tag => tag + lineEnding + tagsFor(afterCore)) : html;
};

function syncEngineScripts(html, modules, prefix, dir, runtime) {
  const current = scriptPrefix(html) ?? "./";
  html = html.replace(/<script\b[^>]*?\ssrc=(["'])([^"']+)\1[^>]*>/gi, (tag, quote, src) => {
    const engine = src.startsWith(current) && ENGINE.includes(src.slice(current.length));
    if (!engine && !/^\.\/(?:deck|captions|images|voice\/index)\.js$/.test(src)) return tag;
    const classic = tag.replace(/\stype\s*=\s*(["'])(?:text|application)\/javascript\1/i, "");
    if (/\stype\s*=/i.test(classic)) return tag;
    return classic.replace(/\sdefer\b/i, "").replace(/^<script/i, '<script type="module"');
  });
  for (const name of ["viz", "sketch"]) if (modules.includes(name)) requireEngineHost(runtime, `${name}.js`);
  if (!prefix) return syncOptionalScripts(html, modules);
  return syncOptionalScripts(relocateRuntime(html, prefix, dir), modules, prefix);
}

const pathExistsOrLink = target => {
  try {
    lstatSync(target);
    return true;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return false;
    throw error;
  }
};

export const checkNoSymlinkAncestors = (base, target) => {
  const rel = relative(base, target);
  if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)) return;
  let current = base;
  for (const part of rel.split(sep).filter(Boolean)) {
    current = join(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) {
        throw new Error(`Cracktro path contains symbolic links: ${relative(base, current)}`);
      }
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return;
      throw error;
    }
  }
};

export function copyRuntime(dir, modules, { release = installedRelease(), optionalOnly = false, sources } = {}) {
  if (modules.includes("ontology")) checkOntologyAssets(ENGINE_DIR);
  const files = engineFiles("", modules).filter(file => !optionalOnly || !CORE_ENGINE.includes(file));
  return copyEngineFiles(dir, files, release, sources);
}

export function copyEngineFiles(dir, files, release = installedRelease(), sources) {
  const writes = [];
  for (const file of files) {
    const target = join(dir, file);
    checkNoSymlinkAncestors(dir, target);
    if (file === "viz.js" || file === "sketch.js") requireEngineHost(dir, file);
    const source = readFileSync(engineSource(file));
    let content = source;
    if (file === "runtime.js") {
      const script = source.toString("utf8");
      content = Buffer.from(iconBundle(sources ?? deckSources(dir)) + (release.tag ? stampRuntime(script, release.tag) : script));
    }
    const present = existsSync(target);
    if (!present || !readFileSync(target).equals(content)) {
      logRuntime("%s %s (%d bytes)", present ? "stale" : "missing", file, content.length);
      writes.push({ target, content });
    }
  }
  logRuntime("engine copy to %s: %d of %d file(s) to write; release tag %s", dir, writes.length, files.length ?? files.size, release.tag ?? "none");
  for (const { target, content } of writes) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return writes.map(({ target }) => relative(dir, target));
}

// Literal module and worker URLs resolve relative to the file containing them, not runtime.js.
function pageFiles(dir) {
  const files = new Set();
  if (existsSync(join(dir, "workers"))) files.add("slide-worker.js");
  function scan(base, source) {
    const add = path => {
      const file = relative(dir, resolve(base, path)).split(sep).join("/");
      if (localEngineScript(file, dir)) files.add(file);
    };
    for (const match of source.matchAll(/\b(?:import\s*\(?|from)\s*["'`](\.\.?\/[^"'`?#]+\.js)(?:[?#][^"'`]*)?["'`]/g)) add(match[1]);
    for (const match of source.matchAll(/\bnew\s+URL\s*\(\s*["'`]([^"'`?#]+\.js)(?:[?#][^"'`]*)?["'`]\s*,\s*(?:document\.currentScript\.src|import\.meta\.url)\s*\)/g)) add(match[1]);
  }
  for (const path of deckSourceFiles(dir)) {
    if (path.endsWith(".js")) scan(dirname(path), readFileSync(path, "utf8"));
  }
  // Follow the core module graph (including module workers) without installing a second runtime.
  for (const file of files) {
    if (CORE_ENGINE.includes(file)) scan(dirname(join(dir, file)), readFileSync(engineSource(file), "utf8"));
  }
  for (const name of optionalModules([...files].join("\n"))) {
    // A worker model uses the page's shared sim.js, not a second simulator beside the model.
    if (name === "sim" && !files.has("sim.js")) continue;
    for (const file of OPTIONAL_ENGINE[name].files) files.add(file);
  }
  return files;
}

function relocateCardFonts(html, from, to) {
  for (const font of ["MonaSansVF.woff2", "MonaspaceNeonVF.woff"]) {
    html = html.replaceAll(`url("${from}fonts/${font}")`, () => `url("${to}fonts/${font}")`);
  }
  return html;
}

// A filename alone isn't proof of ownership: a deck can have its own scenes.js, for example.
export function cleanRuntimeCopies(dir, runtime, runtimeOnly) {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const scripts = new Set([...html.matchAll(/<script\b[^>]*?\ssrc=["']([^"']+)["']/gi)].map(match => match[1]));
  const prefix = runtimePrefix(dir, runtime);
  if (!scripts.has(`${prefix}runtime.js`)) {
    logRuntime("not cleaning %s: index.html does not load %sruntime.js", dir, prefix);
    return;
  }
  if (!lstatSync(dir).isDirectory() || realpathSync(dir) === realpathSync(ENGINE_DIR)) {
    throw new Error(`Cannot clean runtime copies in ${dir}`);
  }
  // --runtime-only leaves HTML untouched. Keep the dependencies of any still-local scripts.
  const localScripts = [...scripts].map(src => src.replace(/^\.\//, "").split(/[?#]/)[0]).filter(file => ENGINE.includes(file));
  if (localScripts.includes("runtime.js")) {
    logRuntime("not cleaning %s: index.html still loads a local runtime.js", dir);
    return;
  }
  const keep = new Set(optionalModules(localScripts.join("\n")).flatMap(name => OPTIONAL_ENGINE[name].files));
  const nested = within(dir, runtime);
  const required = [...pageFiles(dir)].filter(file => !(nested && within(runtime, join(dir, file))) && !localScripts.includes(file));
  copyEngineFiles(dir, required);
  for (const file of required) keep.add(file);
  const card = join(dir, "og.html");
  if (existsSync(card)) {
    checkNoSymlinkAncestors(dir, card);
    const original = readFileSync(card, "utf8");
    const updated = runtimeOnly ? original : relocateCardFonts(original, "./", prefix);
    if (original !== updated) writeFileSync(card, updated);
    if (/url\(\s*["']?(?:\.\/)?fonts\//.test(updated)) {
      for (const file of CORE_ENGINE) if (file.startsWith("fonts/")) keep.add(file);
    }
  }
  const copies = [];
  const folders = new Set();
  for (const file of ENGINE) {
    const path = join(dir, file);
    if ((nested && within(runtime, path)) || keep.has(file) || localScripts.includes(file) || !existsSync(path)) continue;
    checkNoSymlinkAncestors(dir, path);
    if (!lstatSync(path).isFile()) continue;
    const local = readFileSync(path);
    const source = readFileSync(engineSource(file));
    if (!local.equals(source)) {
      const tag = file === "runtime.js" && /"tag":"([^"]+)"\}\); \/\/ cracktro-release/.exec(local.toString("utf8"))?.[1];
      if (!tag || !RELEASE_TAG.test(tag) || !local.equals(Buffer.from(stampRuntime(source.toString("utf8"), tag)))) {
        logRuntime("keeping %s: differs from the installed engine (runtime stamp %s)", path, tag || "none");
        console.warn(`cracktro: keeping ${path}: differs from the installed engine`);
        continue;
      }
    }
    copies.push(path);
    for (let folder = dirname(path); folder !== dir; folder = dirname(folder)) folders.add(folder);
  }
  logRuntime("removing %d local runtime copy(ies) from %s; %d file(s) kept", copies.length, dir, keep.size);
  for (const path of copies) unlinkSync(path);
  for (const folder of [...folders].sort().reverse()) {
    if (!readdirSync(folder).length) rmdirSync(folder);
  }
  if (copies.length) console.log(`cracktro: removed ${copies.length} local runtime file(s) from ${dir}`);
}

/**
 * Validate source talk files, copy the deck into a fresh staging directory, refresh engine/meta/voice assets there
 * without mutating the source tree, and emit the rendered HTML + captions.
 */
export async function stageDeck({
  root,
  dir,
  slidesFile,
  stageDir,
  layout = {},
  selected = [],
  voice,
  syncScripts = false,
  thumbnails = false,
  offline = false,
  base,
  page,
  pageUrl,
  site,
  sharedRuntime,
  stageRoot = root,
  stickerId = layout.url || relative(root, dir).split(sep).join("/"),
  include = () => true,
  warn = console.warn,
}) {
  const repo = resolve(root);
  const outDir = offline ? resolve(stageRoot, stageDir) : deckDirIn(stageRoot, stageDir);
  if (offline && (!within(repo, outDir) || within(dir, outDir)))
    throw new Error("Offline staging needs a new directory inside the repository and outside the source deck");
  if (offline && sharedRuntime) throw new Error("Offline staging requires a standalone runtime");
  if (offline && (layout.url || layout["short-url"] || layout.shortUrl))
    throw new Error("Cannot stage --offline with a layout URL or short link");
  checkNoSymlinkAncestors(offline ? repo : stageRoot, outDir);
  if (pathExistsOrLink(outDir)) {
    throw new Error("Cracktro staging path already exists; choose an empty path.");
  }
  validateDeckSources(repo, dir, slidesFile);
  const explicitDir = !layout.deck || resolve(repo, layout.deck) !== resolve(dir);
  const publicDir = explicitDir ? dirname(dir) : layout.serve ? resolve(repo, layout.serve) : dirname(dir);
  const buildOpts = {
    root: repo,
    deck: dir,
    slides: slidesFile,
    publicDir,
    outDir,
    offline,
    ...(page ? { page } : explicitDir ? { page: basename(dir) } : {}),
    ...(base ? { base } : {}),
    ...(pageUrl ? { pageUrl } : {}),
    ...(site ? { site } : {}),
    warn,
  };
  const { config, render } = createBuild(buildOpts);
  const stagedDeck = join(config.outDir, config.page);
  const indexFile = join(stagedDeck, "index.html");
  const captionsFile = join(stagedDeck, "captions.js");
  const sources = deckSources(dir);
  const people = peopleMode(layout.people);
  const engines = enginesMode(layout.engines);
  // The configured deck's mode, decided like its ontology (build/index.js); other folders never get checkpoints.
  const checkpoints = config.checkpoints;
  let html = syncCheckpointsMeta(syncMeta(syncPeopleMeta(readFileSync(config.indexFile, "utf8"), people), "engines", engines), checkpoints);
  const sourcePrefix = scriptPrefix(html);
  const prefix = sharedRuntime ? runtimePrefix(stagedDeck, sharedRuntime) : "./";
  html = syncEngineScripts(html, optionalModules(sources, selected), prefix, dir, sharedRuntime ?? dir);
  html = syncCheckpointRoom(html, checkpoints, prefix);
  const ids = slideScriptIds(dir, readSlideOrder(slidesFile), { html: syncScripts ? undefined : html, warn });
  if (syncScripts) html = syncSlideScripts(html, ids);
  if (!sharedRuntime) for (const warning of unloadedSlides(html, ids)) warn(`${relative(repo, indexFile)}: ${warning}`);
  // Render before creating the destination so invalid source hooks don't block a retry.
  const result = render(sharedRuntime ? bindPageUrl(html, config.pageUrl) : html);
  const modules = optionalModules(sources, [...selected, ...(result.ontology ? ["ontology"] : []), ...(checkpoints === "on" ? ["checkpoint"] : [])]);
  if (modules.includes("ontology")) checkOntologyAssets(ENGINE_DIR);

  const voiceSource = voice ? resolve(repo, voice) : layout.voice ? resolve(repo, layout.voice) : "";
  const voiceDir = join(stagedDeck, "voice");
  const voiceFiles = voiceSource && resolve(voiceSource) !== resolve(join(dir, "voice")) ? voiceTrackFiles(voiceSource) : [];
  if (voice && !voiceFiles.length && resolve(voiceSource) !== resolve(join(dir, "voice"))) {
    throw new Error(`--voice ${voice} has no index.json or legacy index.js; build it with tts/voice.mjs (see voice.md)`);
  }
  mkdirSync(dirname(stagedDeck), { recursive: true });
  const registry = registryDirectory(slidesFile);
  const authoring = new Set([registry, `${registry}-provenance`, join(repo, ONTOLOGY)]);
  if (offline) {
    authoring.add(join(dir, "stories"));
    if (layout.stories) {
      const stories = resolve(repo, layout.stories);
      authoring.add(stories);
      if (existsSync(stories) && statSync(stories).isFile()) authoring.add(join(dirname(stories), "deck.json"));
    }
  }
  if (offline || existsSync(registry) || result.slides.some(slide => slide.bibliographyIndex)) {
    for (const file of slideSourceFiles(slidesFile)) authoring.add(resolve(file));
  }
  const slideSourceDir = resolve(dirname(slidesFile), "slides");
  cpSync(dir, stagedDeck, {
    recursive: true,
    filter: path => {
      const source = resolve(path);
      const slideMarkdown = offline && within(slideSourceDir, source) && source !== slideSourceDir && source.endsWith(".md");
      return !slideMarkdown && !authoring.has(source) && include(path);
    },
  });
  result.html = syncSticker(stagedDeck, result.html, stickerId);
  const card = join(stagedDeck, "og.html");
  if (sourcePrefix && sourcePrefix !== prefix && existsSync(card)) {
    checkNoSymlinkAncestors(stagedDeck, card);
    const original = readFileSync(card, "utf8");
    const moved = relocateCardFonts(original, sourcePrefix, prefix);
    const updated = sharedRuntime ? relocateCardFonts(moved, "./", prefix) : moved;
    if (updated !== original) writeFileSync(card, updated);
  }
  for (const file of voiceFiles) {
    mkdirSync(voiceDir, { recursive: true });
    copyFileSync(join(voiceSource, file), join(voiceDir, file));
  }
  refreshLegacyVoiceData(voiceSource, voiceFiles, voiceDir);
  if (existsSync(join(voiceDir, "index.json"))) {
    writeFileSync(join(voiceDir, "index.js"), renderLegacyData("CracktroVoice", JSON.parse(readFileSync(join(voiceDir, "index.json"), "utf8"))));
  }
  const images = checkImages(stagedDeck);
  if (images) writeFileSync(join(stagedDeck, "images.js"), renderImages(images));

  const release = installedRelease();
  if (!sharedRuntime) copyRuntime(stagedDeck, modules, { release, sources });
  if (!sharedRuntime && !existsSync(join(stagedDeck, "README.md"))) {
    writeFileSync(join(stagedDeck, "README.md"), deckReadme(false));
  }

  writeFileSync(indexFile, result.html);
  writeFileSync(captionsFile, result.captions);
  if (result.captionData) writeFileSync(join(stagedDeck, "captions.json"), result.captionData);
  writeBibliography(stagedDeck, result.bibliography);
  if (html.includes('src="./reading.js"')) {
    const json = existsSync(join(dir, "reading.json"));
    writeFileSync(join(stagedDeck, "reading.js"), renderReading(result.slides));
    if (json) writeFileSync(join(stagedDeck, "reading.json"), renderData(readingData(result.slides, true)));
  }
  const staged = { ...result, indexFile, captionsFile, outDir: config.outDir, stagedDeck, modules, release };
  if (thumbnails) await publishThumbnails(config.outDir, [staged]);
  return staged;
}

// Read only the generated JSON assignment, never execute a deck's script.
function mergeReadingEntry(file, generated, id, legacy, slides, json = false) {
  const assignment = /^((?:[ \t]*\/\/[^\n]*\n)*\s*window\.(CracktroCaptions|CracktroReading)\s*=\s*)(\{[\s\S]*\})(\s*;?\s*)$/;
  const parse = text => {
    const match = json ? ["", "", legacy ? "CracktroReading" : "CracktroCaptions", text, ""] : assignment.exec(text);
    if (match?.[2] !== (legacy ? "CracktroReading" : "CracktroCaptions")) throw new Error("expected a generated JSON assignment");
    const data = JSON.parse(match[3]);
    const record = value => value && typeof value === "object" && !Array.isArray(value);
    if (!legacy && (!record(data.scripts) || !record(data.reading) || ("steps" in data && !record(data.steps)))) {
      throw new Error("expected caption and reading maps");
    }
    return { prefix: match[1], data, suffix: match[4] };
  };
  const { prefix, data, suffix } = parse(readFileSync(file, "utf8"));
  const { data: update } = parse(generated);
  // Insert new entries in deck order (build freshness compares JSON key order).
  const following = new Set(slides.slice(slides.findIndex(slide => slide.id === id) + 1).map(slide => slide.id));
  const merge = (current = {}, next) => {
    if (!next) delete current[id];
    else if (Object.hasOwn(current, id)) current[id] = next[id];
    else {
      const entries = Object.entries(current);
      const at = entries.findIndex(([key]) => following.has(key));
      entries.splice(at < 0 ? entries.length : at, 0, [id, next[id]]);
      return Object.fromEntries(entries);
    }
    return current;
  };
  const serialize = json ? renderData : serializeJsonLd;
  if (legacy) return prefix + serialize(merge(data, update)) + suffix;
  const { scripts, steps, reading, ...other } = data;
  const mergedSteps = merge(steps, update.steps);
  return prefix + serialize({
    scripts: merge(scripts, update.scripts),
    ...(Object.keys(mergedSteps).length ? { steps: mergedSteps } : {}),
    reading: merge(reading, update.reading),
    ...other,
  }) + suffix;
}

if (isMain(import.meta.url)) {
  const { values: o } = parseArgs({
    options: {
      help: { type: "boolean", short: "h" },
      root: { type: "string", multiple: true },
      "runtime-only": { type: "boolean" },
      typecheck: { type: "boolean" },
      dir: { type: "string" },
      title: { type: "string" },
      voice: { type: "string" },
      minimal: { type: "boolean", default: false },
      modular: { type: "boolean", default: false },
      scheme: { type: "string", default: "auto" },
      skin: { type: "string", default: "" },
      reading: { type: "boolean", default: false },
      only: { type: "string" },
      "sync-scripts": { type: "boolean", default: false },
      "validate-sources": { type: "boolean", default: false },
      "accept-localization": { type: "string", multiple: true },
      stage: { type: "string" },
      thumbnails: { type: "boolean" },
      offline: { type: "boolean" },
      base: { type: "string" },
      page: { type: "string" },
      "page-url": { type: "string" },
      site: { type: "string" },
      with: { type: "string", default: "" },
      version: { type: "boolean", default: false },
    },
  });
  if (o.help) {
    console.log(`Usage: node <skill-dir>/scaffold.mjs [options]

Create, sync, or stage a Cracktro deck; existing talk files are preserved.
For cracktro.workspace.json repositories use workspace.mjs (see workspaces.md).

  --root DIR          Layout root (repeat for a set; default: nearest layout, else git root)
                      Check all layouts and runtime destinations before writing decks
  --runtime-only      Refresh the set's runtime files without changing talk files
  --typecheck         Check deck.js and slide JavaScript with TypeScript (no emit)
  --dir DIR           Deck directory (default: the repository layout's deck)
  --title TEXT        Title for a new deck
  --voice DIR         Recorded voice track (default: the layout's voice)
  --minimal           Start with title, band header, one content slide and finale
  --modular           Compatibility alias (all starters now scaffold deck/<id>.js modules)
  --scheme MODE       auto (default), dark or light
  --skin NAME         Built-in skin for a new --minimal or --scheme light deck (default: chosen from the project name)
  --with LIST         Copy optional modules and load page modules (comma-separated: ${Object.keys(OPTIONAL_ENGINE).join(", ")});
                      otherwise only those the deck's sources reference are copied.
                      --with statistics includes sim and all six statistical workers
  --reading           Refresh captions.json (or legacy metadata) from slides.md
  --only ID           With --reading, refresh just this slide (even in a new file)
  --sync-scripts      Sync slide tags to slides.md order, skipping unlisted unchanged starters;
                      add page module tags and fill missing local page module files
  --validate-sources  Validate existing talk files without scaffolding
  --accept-localization LOCALE
                      Record locale review after a second-session quality pass (repeatable; no translation)
  --stage OUT_DIR     Validate, refresh engine/meta, and build into a new directory (no starter)
                      Handwritten index.html: see setup-build.md, Required metadata hooks
                      (optional: --base PATH, --page PATH, --page-url URL, --site ORIGIN)
  --thumbnails        With --stage, capture spatial slide previews (requires Playwright and Chromium)
  --offline           With --stage only: unpublished standalone deck with blank JSON-LD URL
                      Use a new directory inside the repository, outside the source deck
  --version           Print the installed release identity
  -h, --help          Show this help without reading a deck layout

Without a deck layout, pass --dir DIR. See setup.md for layout configuration.`);
    process.exit(0);
  }
  if (o.version) {
    console.log(describeRelease(installedRelease()));
    process.exit(0);
  }
  if (o.offline && o.stage === undefined) {
    console.error("scaffold: --offline requires --stage OUT_DIR");
    process.exit(1);
  }
  if (o.thumbnails && o.stage === undefined) {
    console.error("scaffold: --thumbnails requires --stage OUT_DIR");
    process.exit(1);
  }
  if (o.only !== undefined && (!o.reading || o.stage !== undefined || o["validate-sources"])) {
    console.error("scaffold: --only requires --reading without --stage or --validate-sources");
    process.exit(1);
  }
  if (!SCHEMES.includes(o.scheme)) {
    console.error(`scaffold: --scheme must be ${SCHEMES.join(", ")}, not ${JSON.stringify(o.scheme)}`);
    process.exit(1);
  }
  if (o.skin && !(o.minimal || o.scheme === "light")) {
    console.error("scaffold: --skin applies to --minimal or --scheme light");
    process.exit(1);
  }
  if (o.skin && !starterSkins().includes(o.skin)) {
    console.error(`scaffold: --skin must be one of ${starterSkins().join(", ")}, not ${JSON.stringify(o.skin)}`);
    process.exit(1);
  }
  const selected = o.with.split(",").map(name => name.trim()).filter(Boolean);
  try {
    optionalModules("", selected);
  } catch (error) {
    console.error(`scaffold: --with: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
  let roots;
  if (o.root) {
    roots = [...new Set(o.root.map(path => resolve(path)))];
  } else {
    const gitRoot = repoRoot();
    const layoutRoot = findLayoutRoot(process.cwd());
    roots = [(layoutRoot && within(gitRoot, layoutRoot)) ? layoutRoot : gitRoot];
  }
  if ((roots.length > 1 && o.dir) || ((roots.length > 1 || o["runtime-only"]) &&
      (o.stage !== undefined || o.reading || o["sync-scripts"] || o["validate-sources"] || o["accept-localization"]))) {
    console.error("scaffold: use one root for --dir, --stage, --reading, --sync-scripts or --validate-sources; runtime-only cannot run other modes");
    process.exit(1);
  }
  try {
    const groups = new Map();
    const iconSources = new Map();
    const owners = new Set();
    const consumers = new Map();
    const release = installedRelease();
    const plans = roots.map(root => planScaffold(root, o));
    for (const plan of plans) {
      const { dir, runtime, modules } = await scaffold(plan, o, selected, release);
      if (dir === runtime) owners.add(dir);
      else consumers.set(dir, runtime);
      if (!groups.has(runtime)) groups.set(runtime, new Set());
      if (!iconSources.has(runtime)) iconSources.set(runtime, []);
      iconSources.get(runtime).push(deckSources(dir));
      for (const name of modules) groups.get(runtime).add(name);
    }
    for (const [runtime, modules] of groups) {
      if (!owners.has(runtime)) {
        console.log(`cracktro: using external runtime ${runtime} (include its layout with --root to refresh it)`);
        continue;
      }
      const changed = copyRuntime(runtime, [...modules], { release, sources: iconSources.get(runtime).join("\n") });
      if (o["runtime-only"]) console.log(`cracktro: ${runtime}: ${changed.length ? `updated ${changed.length} runtime file(s)` : "runtime already current"}`);
    }
    for (const [dir, runtime] of consumers) cleanRuntimeCopies(dir, runtime, o["runtime-only"]);
    if (o.typecheck || (compiler && !o["runtime-only"])) {
      for (const { dir } of plans) typecheckDeck(dir, selected);
    }
  } catch (error) {
    console.error(`scaffold: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

function planScaffold(root, o, workspaceLayout) {
  checkNoSymlinkAncestors(dirname(root), root);
  const layoutFile = join(root, LAYOUT);
  const workspace = !workspaceLayout && findWorkspace(root);
  const layout = workspaceLayout ?? (workspace && findLayoutRoot(root) === root ? layoutSource(root) :
    existsSync(layoutFile) ? readLayout(readFileSync(layoutFile, "utf8")) : {});
  const owner = workspace && layout.runtime && layout.deck && resolve(root, layout.runtime) === resolve(root, layout.deck);
  if (workspace && !owner && (o.dir || o.stage ||
      !(o["runtime-only"] || o.reading || o["validate-sources"] || o["sync-scripts"] || o["accept-localization"]))) {
    throw new Error("Use workspace.mjs scaffold, preview or build in a Cracktro workspace");
  }
  if (!o.dir && !layout.deck) {
    throw new Error(`no deck layout; follow ${join(HERE, "setup.md")} to discover this repository's docs and write ${LAYOUT}, or pass --dir DIR`);
  }
  const dir = deckDirIn(root, o.dir || layout.deck);
  const slidesFile = o.dir || !layout.slides ? join(dir, "slides.md") : join(root, layout.slides);
  const snapshot = layout.deck && resolve(root, layout.deck) === dir ? ontologyFile(root, layout.ontology) : undefined;
  const captionsFile = join(dir, "captions.js"), index = join(dir, "index.html");
  const shared = !o.dir && layout.runtime;
  const runtime = shared ? runtimeDirectory(root, layout, dir) : dir;
  const prefix = shared || o.dir ? runtimePrefix(dir, runtime) : "";
  const plan = { root, layout, dir, slidesFile, snapshot, captionsFile, index, runtime, prefix };
  checkNoSymlinkAncestors(root, dir);
  if (o.stage !== undefined || o["validate-sources"] || o["sync-scripts"] || o.reading || o["accept-localization"]) return plan;

  // Owners may receive modules from later roots; consumers may have local copies to clean.
  if (runtime !== dir) checkNoSymlinkAncestors(layout.serve ? resolve(root, layout.serve) : dirname(dir), runtime);
  for (const file of ["index.html", "og.html", ...ENGINE]) checkNoSymlinkAncestors(dir, join(dir, file));
  if (o["runtime-only"]) {
    if (!existsSync(index)) throw new Error(`missing ${index}; run scaffold.mjs first`);
    return plan;
  }

  checkNoSymlinkAncestors(root, slidesFile);
  for (const file of ["deck", "deck.js", "captions.js", "captions.json", "reading.js", "reading.json", "voice"]) checkNoSymlinkAncestors(dir, join(dir, file));
  const people = peopleMode(layout.people);
  const engines = enginesMode(layout.engines);
  const checkpoints = checkpointsMode(layout.checkpoints, layout.ontology);
  const thumbnails = thumbnailMode(layout.thumbnailGeneration) === "on";
  if (!existsSync(index)) {
    validatePreviewUrl(layout.url, "url");
    validatePreviewUrl(layout["social-image"], "social-image");
    validatePreviewUrl(layout["short-url"], "short-url");
  }
  return { ...plan, people, engines, thumbnails, checkpoints: snapshot ? checkpoints : "off" };
}

export async function scaffoldMember(root, layout, title, selected, stickerId) {
  const options = { minimal: layout.starter !== "tutorial", title, scheme: layout.scheme || "auto", workspace: true, stickerId };
  if (!SCHEMES.includes(options.scheme)) throw new Error(`Invalid scheme: ${options.scheme}`);
  return scaffold(planScaffold(root, options, layout), options, selected, installedRelease());
}

async function scaffold(plan, o, selected, release) {
  const { root, layout, dir, slidesFile, snapshot, captionsFile, index, runtime, prefix, people, engines, thumbnails, checkpoints } = plan;
  if (o["accept-localization"]) {
    if (o.stage !== undefined || o.reading || o["sync-scripts"] || o["validate-sources"])
      throw new Error("--accept-localization cannot be combined with other scaffold modes");
    validateDeckSources(root, dir, slidesFile, { localization: false });
    acceptLocalizations(dir, o["accept-localization"]);
    console.log(`cracktro: localization review recorded for ${o["accept-localization"].join(", ")}`);
    process.exit(0);
  }
  checkLocalizations(dir);
  if (o.stage !== undefined) {
    try {
      const staged = await stageDeck({
        root,
        dir,
        slidesFile,
        stageDir: o.stage,
        layout,
        selected,
        voice: o.voice,
        syncScripts: o["sync-scripts"],
        thumbnails: o.thumbnails,
        offline: o.offline,
        base: o.base,
        page: o.page,
        pageUrl: o["page-url"],
        site: o.site,
      });
      if (o.typecheck) typecheckDeck(staged.stagedDeck, selected);
      console.log(`cracktro: staged ${relative(root, staged.stagedDeck) || staged.stagedDeck}/ (${staged.slides.length} slides; optional: ${staged.modules.join(", ") || "none"})`);
      process.exit(0);
    } catch (error) {
      console.error(`scaffold: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  }
  if (o["validate-sources"]) {
    try {
      validateDeckSources(root, dir, slidesFile);
      loadSlides(slidesFile);
      if (o.typecheck) typecheckDeck(dir, selected);
    } catch (error) {
      console.error(`scaffold: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
    console.log("cracktro: source files validated");
    process.exit(0);
  }
  if (o["runtime-only"]) {
    const html = readFileSync(index, "utf8");
    const ontology = html.includes('<template id="cracktro-ontology">') || (snapshot && loadOntology(snapshot, loadSlides(slidesFile)));
    return { dir, runtime, modules: optionalModules(deckSources(dir), ontology ? [...selected, "ontology"] : selected) };
  }
  const loadReadingSlides = () => {
    const slides = loadSlides(slidesFile);
    for (const { id, line, sourceFile } of missingReading(slides)) {
      if (o.only === undefined || o.only === id) console.warn(`${relative(root, sourceFile ?? slidesFile)}:${line}: #${id} needs a Reading equivalent for its visualization`);
    }
    return slides;
  };
  if (o["sync-scripts"] || o.reading) {
    if (o.typecheck) typecheckDeck(dir, selected);
    if (o["sync-scripts"]) {
      if (!existsSync(index)) {
        console.error(`scaffold: missing ${relative(root, index)}; run scaffold.mjs first`);
        process.exit(1);
      }
      const ids = slideScriptIds(dir, existsSync(slidesFile) ? readSlideOrder(slidesFile) : []);
      const html = readFileSync(index, "utf8");
      const modules = optionalModules(deckSources(dir), selected);
      const scripts = syncEngineScripts(syncSlideScripts(html, ids), modules, prefix, dir, runtime);
      const synced = syncPreviewRoutes(scripts, dir, ids.map(id => ({ id })));
      if (runtime === dir) {
        const page = modules.filter(name => pageModules.includes(name) || Object.hasOwn(visualizationModules, name));
        const loaded = [...html.matchAll(/<script\b[^>]*?\ssrc=["']\.\/([^"']+\.js)["']/gi)]
          .map(([, file]) => file)
          .filter(file => ENGINE.includes(file) && localEngineScript(file, dir));
        const loadedModules = optionalModules(loaded.join("\n"));
        const missing = engineFiles("", [...page, ...loadedModules])
          .filter(file => !CORE_ENGINE.includes(file) && !existsSync(join(dir, file)));
        if (missing.length) copyEngineFiles(dir, missing, release);
      }
      if (synced !== html) writeFileSync(index, synced);
      console.log(`cracktro: synced ${ids.length} slide script(s) and optional module tags in ${relative(root, index)}`);
    }
    if (o.reading) {
      if (/^Minimal authoring skeleton:/m.test(readFileSync(slidesFile, "utf8"))) {
        console.warn(`${relative(root, slidesFile)}: still contains the minimal authoring skeleton; update the canonical slide descriptions and captions to match the deck, then remove the "Minimal authoring skeleton:" marker`);
      }
      const legacy = existsSync(index) && readFileSync(index, "utf8").includes('src="./reading.js"');
      const script = legacy ? join(dir, "reading.js") : captionsFile;
      const dataName = legacy ? "reading.json" : "captions.json";
      const json = existsSync(join(dir, dataName)) || !existsSync(script);
      const file = json ? join(dir, dataName) : script;
      const slides = loadReadingSlides();
      const selectedSlides = o.only === undefined ? slides : slides.filter(slide => slide.id === o.only);
      if (!selectedSlides.length) {
        console.error(`scaffold: unknown slide ${JSON.stringify(o.only)} in ${relative(root, slidesFile)}`);
        process.exit(1);
      }
      let generated = json ? renderData(legacy ? readingData(selectedSlides, true) : captionsData(selectedSlides))
        : (legacy ? renderReading : renderCaptions)(selectedSlides);
      if (o.only !== undefined && existsSync(file)) {
        try {
          generated = mergeReadingEntry(file, generated, o.only, legacy, slides, json);
        } catch (error) {
          console.error(`scaffold: cannot update ${relative(root, file)}: ${error.message}; run --reading without --only to regenerate it`);
          process.exit(1);
        }
      } else if (o.only !== undefined && slides.length > 1) {
        console.warn(`scaffold: ${relative(root, file)} is missing; creating metadata for #${o.only} only. Run --reading without --only for a full deck preview.`);
      }
      const graph = o.only === undefined && existsSync(index) && loadOntology(snapshot, slides);
      if (graph && runtime === dir) copyOntologyAssets(dir);
      writeFileSync(file, generated);
      if (o.only === undefined && existsSync(index)) {
        const original = readFileSync(index, "utf8");
        const synced = syncPreviewRoutes(syncOntology(original, graph), dir, slides);
        if (synced !== original) writeFileSync(index, synced);
      }
      if (o.only === undefined && (slides.some(slide => slide.bibliography) || existsSync(join(dir, "bibliography.csl.json")))) {
        writeBibliography(dir, aggregateBibliography(slides, inspectBands(dir, slides).order));
      }
      console.log(`cracktro: generated ${relative(root, file)}${o.only ? ` for #${o.only}` : ""}`);
    }
    process.exit(0);
  }
  // A new deck takes the layout's public title before falling back to the repository name.
  let title = o.title || layout["social-title"];
  if (!title) {
    try {
      title = repositorySlug().split("/").at(-1);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.startsWith("cracktro: cannot resolve the repository;")) throw error;
      title = "Cracktro";
    }
  }
  const wrote = [];
  const write = (file, text) => {
    if (existsSync(file)) return (log("keep %s", file), false);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    log("write %s", file);
    return true;
  };
  const deckFile = join(dir, "deck.js");
  // Every fresh starter (tutorial, --minimal, and --scheme light) writes one deck/<id>.js module per slide.
  const freshDeck = !existsSync(deckFile);
  const seedSlides = starterSlideFiles(o.minimal, o.scheme);
  if (freshDeck && seedSlides.some(([id]) => id === "feature-images")) {
    const examples = join(HERE, "images", "examples");
    const manifest = checkImages(examples);
    if (!manifest) throw new Error("Missing Night Shift example images.json");
    const assets = manifest.assets.filter(asset => ["depot", "parcel"].includes(asset.id))
      .map(asset => ({ ...asset, slides: ["feature-images"] }));
    if (assets.length !== 2) throw new Error("Expected depot and parcel in Night Shift images.json");
    const files = [
      ...assets.map(asset => [asset.path, readFileSync(join(examples, asset.path))]),
      ["images.json", renderData({ assets })],
    ];
    for (const [path, content] of files) {
      const target = join(dir, path);
      if (existsSync(target) && !readFileSync(target).equals(Buffer.from(content)))
        throw new Error(`Cannot seed tutorial images over existing ${target}`);
    }
    for (const [path, content] of files) write(join(dir, path), content);
  }
  const slideCount = freshDeck && seedSlides.length ? seedSlides.filter(([id, text]) => write(join(dir, "deck", `${id}.js`), text)).length : 0;
  // A voice track kept outside the deck is the source of truth: copy its new or changed files into <deck>/voice/.
  const voiceSource = o.voice ? resolve(root, o.voice) : layout.voice ? resolve(root, layout.voice) : "";
  const voiceDir = join(dir, "voice");
  const voiceFiles = voiceSource && voiceSource !== resolve(voiceDir) ? voiceTrackFiles(voiceSource) : [];
  if (o.voice && !voiceFiles.length && voiceSource !== resolve(voiceDir)) {
    console.error(`scaffold: --voice ${o.voice} has no index.json or legacy index.js; build it with tts/voice.mjs (see voice.md)`);
    process.exit(1);
  }
  let voiceCount = voiceFiles.filter(file => {
    const from = readFileSync(join(voiceSource, file)), to = join(voiceDir, file);
    if (existsSync(to) && readFileSync(to).equals(from)) return false;
    mkdirSync(voiceDir, { recursive: true });
    writeFileSync(to, from);
    return true;
  }).length;
  if (refreshLegacyVoiceData(voiceSource, voiceFiles, voiceDir)) voiceCount++;
  let project = title;
  if (!o.workspace && (!process.permission || process.permission.has("child")) &&
      !existsSync(deckFile) && (o.minimal || o.scheme === "light")) {
    const origin = spawnSync("git", ["remote", "get-url", "origin"], { cwd: root, encoding: "utf8" });
    project = parseRemote(origin.stdout).split("/").at(-1) || o.title || basename(root);
  }
  const deckWritten = write(deckFile, starterDeck(title, o.minimal, o.scheme, project, o.skin));
  const slidesWritten = !existsSync(slidesFile);
  if (slidesWritten) {
    for (const source of registryFiles(join(STARTER, variant(o.minimal, o.scheme), "slides.md"))) {
      write(join(registryDirectory(slidesFile), basename(source)), readFileSync(source, "utf8"));
    }
    createSlidesFile(slidesFile, starterSlides(title, o.minimal, o.scheme));
  }
  const slides = loadReadingSlides();
  const order = slides.map(slide => slide.id);
  const indexModules = optionalModules(deckSources(dir), selected);
  const indexWritten = write(index, starterIndex(title, people, engines, layout.url,
    sortedSlideFiles(slideFileIds(dir), order), o.scheme,
    existsSync(join(dir, "voice", "index.js")) || existsSync(join(dir, "voice", "index.json")), layout, indexModules.includes("sim"), indexModules.includes("plot"), indexModules.includes("measurements"),
    existsSync(join(dir, "images.json"))));
  if (indexWritten) wrote.push(relative(root, index));
  if (deckWritten) wrote.push(relative(root, deckFile));
  if (slideCount) wrote.push(`${relative(root, join(dir, "deck"))}/ (${slideCount} slides)`);
  if (slidesWritten) wrote.push(relative(root, slidesFile));
  if (indexWritten) {
    for (const [file, text] of [
      ["favicon.svg", readFileSync(join(STARTER, "favicon.svg"), "utf8")],
      ...(thumbnails ? [["og.html", starterSocial(title, layout, o.scheme)]] : []),
    ]) {
      if (write(join(dir, file), text)) wrote.push(relative(root, join(dir, file)));
    }
  }
  const graph = loadOntology(snapshot, slides);
  const sources = deckSources(dir);
  const modules = optionalModules(sources, [...selected, ...(graph ? ["ontology"] : []), ...(checkpoints === "on" ? ["checkpoint"] : [])]);
  if (!o.workspace && write(join(dir, "README.md"), deckReadme(deckWritten && !variant(o.minimal, o.scheme))))
    wrote.push(relative(root, join(dir, "README.md")));
  if (voiceCount) wrote.push(`${relative(root, voiceDir)}/ (${voiceCount} files from ${relative(root, voiceSource) || "."})`);
  if (!existsSync(captionsFile) && !existsSync(join(dir, "captions.json"))) {
    writeFileSync(join(dir, "captions.json"), renderData(captionsData(slides)));
    if (slides.some(slide => slide.bibliography)) writeBibliography(dir, aggregateBibliography(slides, inspectBands(dir, slides).order));
  }
  const originalHtml = readFileSync(index, "utf8");
  const html = syncSticker(dir, syncEngineScripts(originalHtml, indexModules, prefix, dir, runtime),
    o.stickerId ?? (layout.url || relative(root, dir).split(sep).join("/")));
  if (html.includes('src="./reading.js"')) {
    const file = join(dir, "reading.js");
    if (existsSync(join(dir, "reading.json")))
      writeFileSync(join(dir, "reading.json"), renderData(readingData(slides, true)));
    else writeFileSync(file, renderReading(slides));
  }
  const synced = syncOntology(syncNoScript(syncCheckpointRoom(syncCheckpointsMeta(syncMeta(syncPeopleMeta(html, people), "engines", engines), checkpoints), checkpoints, prefix), dir), graph);
  const withPageUrl = syncPreviewRoutes(layout.url ? syncPageUrl(synced, layout.url) : synced, dir, slides);
  if (withPageUrl !== originalHtml) writeFileSync(index, withPageUrl);
  if (o.workspace) return { dir, runtime, modules };
  for (const warning of unloadedSlides(html, slideScriptIds(dir, order, { html }))) console.warn(`${relative(root, index)}: ${warning}`);
  console.log(`cracktro: ${release.tag ?? "unversioned"} engine from ${relative(root, ENGINE_DIR) || ENGINE_DIR} in ${relative(root, runtime)}/ (optional: ${modules.join(", ") || "none"}); new: ${wrote.join(", ") || "none (kept existing talk files)"}`);
  if (indexWritten && !o.dir) console.log(`publishing: customize favicon.svg${thumbnails ? " and og.html" : ""}${layout.url && (thumbnails || layout["social-image"]) ? ", check layout social-image-alt" : ""}, then run node ${shellQuote(join(HERE, "verify/social-card.mjs"))} --root ${shellQuote(root)} --write`);
  console.log(`preview: ${["node", join(HERE, "serve.mjs"), ...(o.dir ? ["--dir", dir] : [])].map(arg => shellQuote(arg)).join(" ")}  (no-store; prints the deck URL)`);
  return { dir, runtime, modules };
}
