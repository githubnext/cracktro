#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Cracktro story rank: turns extracted slide records into review signals, validates judged rubric scores, ranks
//   node rank.mjs extract --url URL [--out extract.json] [--timeout MS] [--browser playwright|playwright-cli|mcp|chrome]
// slides by storytelling quality and stores the ranks in the slides file. Usage and rubric: ../story-rank.md.
//   node rank.mjs signals --extract extract.json [--out records.json] [--fresh] [--slides FILE] [--deck DIR|FILE]
//   node rank.mjs signals --url <deck> [--out records.json] [--fresh] [--slides FILE] [--deck DIR|FILE]
//   node rank.mjs total <slide-id> [--scores FILE|-] [--slides FILE]
//   node rank.mjs score <slide-id> [--scores FILE|-] [--store [--records FILE] [--date YYYY-MM-DD] [--slides FILE] [--deck DIR|FILE]]
//   node rank.mjs locate <slide-id> [--slides FILE] [--deck DIR|FILE] [--extract FILE]
//   node rank.mjs rank --records records.json [--scores FILE|-] [--worst 10] [--all] [--summary [--require-ranks]] [--report --revision SHA --author HANDLE --reviewers HANDLES --liveness FILE] [--json out.json] [--slides FILE] [--metaphors FILE]
//   node rank.mjs liveness (--extract FILE | --url URL) [--slides FILE] [--metaphors FILE] [--revision SHA]
//   node rank.mjs store --records records.json --scores FILE|- [--date YYYY-MM-DD] [--slides FILE]
//   node rank.mjs adventure --review FILE|-
// Exit 0 ok, 1 invalid input, 2 tool error.
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parseDeckMetadata } from "../build/deck.js";
import { checkImages } from "../build/images.js";
import { deckSource, findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides, parseSlides, readSlidesMarkdown, slideSourceFiles, writeSlidesMarkdown } from "../build/slides.js";
import { tokenizeWithSpans } from "../build/split.js";
import { CRITERIA, RUBRIC, boringness, formatRank, summarizeRanks, total } from "../build/rank.js";
import { researchFingerprint } from "../build/bibliography.js";
import { profile } from "./profile.mjs";
import { gradeImage, imageErrors } from "./image-quality.mjs";
import { validatePass } from "../metaphors/catalog.mjs";
import { COMPUTED_TECHNIQUES, DYNAMICS_TECHNIQUES, isDefinition } from "../build/visualization.js";
import { captureRank, rankBrowser } from "./rank-browser.mjs";
import { rankingURL, extractErrors } from "./rank-input.mjs";

export { CRITERIA, RUBRIC, total, rankingURL, extractErrors };

export async function extractURL({ url, ids = [], timeout = 10000, chromium, browser, checkHooks = false, driver, notify }) {
  const target = rankingURL(url);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  driver = rankBrowser(driver ?? (browser || chromium ? "playwright" : undefined));
  if (driver !== "playwright") {
    const evidence = await captureRank(driver, { url: target, ids, timeout, checkHooks }, notify);
    return evidence.records;
  }
  const { checkStepHooks, loadPlaywright, launchBrowser } = await import("../verify/shoot.mjs");
  const ownBrowser = !browser;
  if (ownBrowser) {
    chromium ||= await loadPlaywright();
    browser = await launchBrowser(chromium);
  }
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.setDefaultTimeout(timeout);
    const response = await page.goto(target, { waitUntil: "domcontentloaded", timeout });
    if (response && !response.ok()) throw new Error(`Page returned HTTP ${response.status()}.`);
    try {
      await page.waitForFunction(() => window.CracktroDeck?.deck());
    } catch (error) {
      if (errors.length) throw new Error(`Deck did not initialize. Browser errors:\n${errors.join("\n")}`, { cause: error });
      throw error;
    }
    await page.addScriptTag({ type: "module", path: fileURLToPath(new URL("./rank-extract.js", import.meta.url)) });
    // Playwright can return from inserting a module before its body has executed.
    await page.waitForFunction(() => typeof window.CracktroRank?.extract === "function");
    const only = ids.length ? [...new Set(ids)] : null;
    const records = only
      ? await page.evaluate(only => window.CracktroRank.extract({ only }), only)
      : await page.evaluate(() => window.CracktroRank.extract());
    if (checkHooks) await checkStepHooks(page, ids);
    if (errors.length) throw new Error(`Browser errors:\n${errors.join("\n")}`);
    return records;
  } finally {
    if (ownBrowser) await browser.close();
    else await page?.close?.();
  }
}

const words = t => (t ? String(t).trim().split(/\s+/).filter(Boolean).length : 0);
const tokens = t => new Set(String(t).toLowerCase().match(/[a-z0-9]{4,}/g) || []);
const reviewerIdentity = handle => handle.replace(/^@/, "").toLowerCase();
// Reviewer subagents have no GitHub account; they report `agent:<reviewer-name>@<run-uuid>`.
const agentReviewer = /^agent:[a-z0-9]+(?:-[a-z0-9]+)*@[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Share of the caption vocabulary already printed on the slide: high means the voice reads the slide aloud.
export function overlap(captions, slideText) {
  const c = tokens(captions.join(" ")),
    s = tokens(slideText);
  if (!c.size) return 0;
  let n = 0;
  for (const w of c) if (s.has(w)) n++;
  return Math.round((n / c.size) * 100) / 100;
}

// A topic label ("Cost controls") rather than an action title ("Budgets stop runaway runs"): short, verbless.
const VERB = /\b(is|are|was|were|be|can|cannot|can't|do|does|don't|will|won't|make|makes|turn|turns|keep|keeps|stop|stops|run|runs|ship|ships|land|lands|need|needs|get|gets|find|finds|fix|fixes|meet|meets|beat|beats|cut|cuts|save|saves|let|lets|go|goes|grow|grows|become|becomes|has|have|never|always|\w+ed|\w+ing)\b/i;
export function topicLabel(heading) {
  const h = String(heading || "").trim();
  return words(h) <= 4 && !VERB.test(h.replace(/\b(Actions|Workflows|Agents|Agentic|GitHub|Ops|Tools|Outputs|Skills)\b/g, ""));
}

// Presenter steps change the frame but none moves there: the slide switches between still states. A truly static slide
// (no steps) and a slide the extractor could not observe (canvas, self-moving markup) are not still switches.
export function stillSwitch(r) {
  const m = r.stepMotion;
  return !!m && !r.motion?.reduced && !r.simulation && m.changed > 0 && m.moving === 0;
}

export function activity(r, visual = r.visualization) {
  const simulation = !!r.simulation || (!r.images?.length && (!!visual?.techniques?.includes("custom:live-simulation") ||
    !!visual?.animation?.includes("custom:live-simulation")));
  // a still switch earns no motion credit, whatever its entrance or hooks did; a step that moves geometry for at least
  // 200 ms is motion whether a CSS transition or a Web Animation drives it
  const animation = (!!r.animated || r.chartMotion?.animated > 0 || r.stepMotion?.moving > 0) && !stillSwitch(r) &&
    (!visual?.animation?.length || visual.animation.some(a => a !== "none" && a !== "ambient"));
  return { simulation, animation, data: visual?.["slide-type"] === "data" };
}

const CHART_TECHNIQUES = new Set([
  "bar-chart", "dot-plot", "slope-chart", "dumbbell", "bump-chart", "histogram", "strip-plot", "beeswarm",
  "box-plot", "quantile-dotplot", "hops", "interval-plot", "scatter-plot", "connected-scatter", "line-chart",
  "area-chart", "sparkline", "timeline", "calendar-heatmap", "heatmap", "stacked-bar", "waterfall", "treemap",
  "pie-chart", "unit-chart", "sankey", "funnel", "network-graph", "tree-diagram", "small-multiples",
  ...DYNAMICS_TECHNIQUES,
  ...COMPUTED_TECHNIQUES,
]);

export function chartFailure(record) {
  const declared = record.visualization?.techniques?.some(technique => CHART_TECHNIQUES.has(technique));
  const motion = record.chartMotion;
  if (!motion) return declared ? "missing chart-motion evidence; re-extract from the live deck" : null;
  if (declared && motion.total === 0) return "no chart marked with data-cr-chart";
  if (motion.animated !== motion.total) return `${motion.animated}/${motion.total} charts have qualifying inner motion; animate a data-cr-chart-mark's transform, opacity, clip-path or stroke-dashoffset for at least 200 ms`;
  return null;
}

// A band with this many unfrozen content slides is substantive: it needs a simulation or a justified still.
export const SUBSTANTIVE_BAND = 3;

// Use presentation order, not score order. A moving data simulation is still only one live slide.
// `metaphors` is an optional validated metaphor pass (../metaphors.md); its `still` bands are exempt.
export function liveness(records, slides = [], metaphors = null) {
  const extracted = new Set(records.map(r => r.id));
  const complete = slides.every(s => s.frozen || extracted.has(s.id));
  let content = 0, simulations = 0, animations = 0, data = 0, live = 0;
  let quiet = [], longest = [];
  const chartFailures = [];
  const bands = new Map();
  for (const r of records) {
    if (r.frozen) continue;
    const reason = chartFailure(r);
    if (reason) chartFailures.push({ id: r.id, reason });
    if (r.kind !== "slide") continue;
    content++;
    const a = activity(r);
    if (a.simulation) simulations++;
    if (a.animation) animations++;
    if (a.data) data++;
    if (r.band) {
      const band = bands.get(r.band) ?? { id: r.band, content: 0, simulations: 0 };
      band.content++;
      if (a.simulation) band.simulations++;
      bands.set(r.band, band);
    }
    if (a.simulation || a.animation) {
      live++;
      quiet = [];
    } else {
      quiet.push(r.id);
      if (quiet.length > longest.length) longest = quiet;
    }
  }
  const stills = new Map((metaphors?.bands ?? []).filter(b => b.substantive && b.still).map(b => [b.id, b.still.reason]));
  const bandList = [...bands.values()].map(b => (stills.has(b.id) ? { ...b, still: stills.get(b.id) } : b));
  const inertBands = bandList.filter(b => b.content >= SUBSTANTIVE_BAND && !b.simulations && !b.still)
    .map(b => ({ id: b.id, reason: `${b.content} content slides, no simulation: run the metaphor pass` }));
  const pass = complete && content > 0 && live * 2 >= content && longest.length < 3 && !chartFailures.length && !inertBands.length;
  return { content, simulations, animations, data, live, longestQuiet: longest, chartFailures, bands: bandList, inertBands, complete, pass };
}

function activityReport(a) {
  const verdict = !a.complete ? "INCOMPLETE" : a.pass ? "PASS" : "REVISE";
  return `Liveness: ${verdict} — ${a.live}/${a.content} live; ${a.simulations} simulations, ${a.animations} animations, ${a.data} data representations. Longest quiet run: ${a.longestQuiet.join(", ") || "none"}. Charts to revise: ${a.chartFailures.map(f => f.id).join(", ") || "none"}. Bands without a simulation: ${a.inertBands.map(b => b.id).join(", ") || "none"}.`;
}

// Deterministic flags a judge must look at; they never score by themselves.
// Only content slides are flagged: band headers and the title slide are judged on their own terms.
export function flags(r, slide, kind = r.header ? "header" : "slide") {
  const f = [];
  if (kind === "slide") {
    if (topicLabel(r.heading)) f.push("topic-title");
    const { animation, simulation } = activity(r, slide?.visualization);
    if (r.steps === 0 && !animation && !simulation) f.push("static");
    if (stillSwitch(r)) f.push("still-switch");
    if (r.words.last > 170) f.push("text-heavy");
    if (r.marks.list >= 6 && r.marks.svg < 40 && r.marks.canvas === 0) f.push("bullet-list");
    if (r.numbers.length >= 3 && !r.evidence && !r.labelIllustrative && !r.notesIllustrative) f.push("unlabelled-numbers");
    if (r.notesIllustrative && !r.labelIllustrative && r.numbers.length >= 3) f.push("illustrative-label-hidden");
    if (slide && overlap(slide.captions, r.text.last) > 0.6) f.push("captions-read-slide");
    if (slide && !slide.visualization && (r.numbers.length >= 3 || r.marks.canvas > 0)) f.push("unclassified-visual");
  }
  // the runtime could not confirm the final frame (a tick() without still()): its text and image may be mid-animation
  if (r.final === "indeterminate") f.push("unverified-final");
  return f;
}

// Slide blocks of the deck source: statically parsed CracktroDeck.slide registrations, outermost `{` ... `}` sections
// or bare `out.push({` ... `});` statements at any indent that build slides, whether top-level (gh-aw), inside a slides
// builder or one per deck/<id>.js file (starter). Shared helpers outside
// these blocks (repoWidget, kpi) are not hashed (story-rank-procedure.md "Stored ranks").
const OPEN = /^(\s*)(?:\{|[\w$.]+\.(?:push|slide)\(\{)$/;
function matchingTokenClose(tokens, start) {
  const closeFor = { "{": "}", "(": ")", "[": "]" };
  const stack = [];
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i].text;
    if (Object.hasOwn(closeFor, token)) stack.push(closeFor[token]);
    else if (token === "}" || token === ")" || token === "]") {
      if (stack.pop() !== token) return -1;
      if (!stack.length) return i;
    }
  }
  return -1;
}

function compactSlideRegistrations(source) {
  const tokens = tokenizeWithSpans(source);
  const blocks = [];
  for (let i = 2; i < tokens.length; i++) {
    if (tokens[i].text !== "slide" || tokens[i - 1]?.text !== "." || tokens[i - 2]?.text !== "CracktroDeck" ||
        tokens[i + 1]?.text !== "(" || tokens[i + 2]?.text !== "{") continue;
    const closeObject = matchingTokenClose(tokens, i + 2);
    if (closeObject < 0 || tokens[closeObject + 1]?.text !== ")") continue;
    let end = closeObject + 1;
    if (tokens[end + 1]?.text === ";") end++;
    let start = i - 2;
    if (tokens[start - 1]?.text === "." && tokens[start - 2]?.text === "window") start -= 2;
    blocks.push({
      code: source.slice(tokens[start].start, tokens[end].end),
      range: [tokens[start].line, tokens[end].line],
    });
  }
  return blocks;
}

function blocksWithRanges(deck) {
  const blocks = [];
  let start = -1,
    indent = "";
  const source = String(deck);
  const lines = source.split("\n");
  lines.forEach((line, i) => {
    const open = line.match(OPEN);
    // An opener at or left of the open block's indent means that block never closed: restart there.
    if (open && (start < 0 || open[1].length <= indent.length)) {
      start = i;
      indent = open[1];
    } else if (start >= 0 && /^\s*\}(?:\);?|,)?$/.test(line) && line.length - line.trimStart().length === indent.length) {
      blocks.push({ code: lines.slice(start, i + 1).join("\n"), range: [start + 1, i + 1] });
      start = -1;
    }
  });
  const registrations = compactSlideRegistrations(source);
  return [
    ...blocks.filter(block => !registrations.some(registration =>
      block.range[0] <= registration.range[0] && block.range[1] >= registration.range[1]
    )),
    ...registrations,
  ];
}

export function deckBlocks(deck) {
  return blocksWithRanges(deck).map(b => b.code);
}

function idOccurrences(block, id) {
  const tokens = tokenizeWithSpans(block);
  const matches = [];
  const objectStarts = [];
  for (let i = 0; i + 2 < tokens.length; i++) {
    const method = tokens[i].text;
    if ((method === "slide" && tokens[i - 2]?.text === "CracktroDeck") ||
        (method === "push" && tokens[i - 1]?.text === ".")) {
      if (tokens[i - 1]?.text === "." && tokens[i + 1]?.text === "(" && tokens[i + 2]?.text === "{")
        objectStarts.push(i + 2);
    }
  }
  if (!objectStarts.length && tokens[0]?.text === "{") objectStarts.push(0);
  for (const open of objectStarts) {
    const close = matchingTokenClose(tokens, open);
    if (close < 0) continue;
    const nesting = [];
    for (let i = open + 1; i < close; i++) {
      if (nesting.length === 0) {
        const key = tokens[i].string ? tokens[i].staticText : tokens[i].text;
        if (key === "id" && tokens[i + 1]?.text === ":" && tokens[i + 2]?.string && tokens[i + 2]?.staticText === id)
          matches.push(i);
      }
      if (tokens[i].text === "{" || tokens[i].text === "(" || tokens[i].text === "[")
        nesting.push(tokens[i].text === "{" ? "}" : tokens[i].text === "(" ? ")" : "]");
      else if (tokens[i].text === "}" || tokens[i].text === ")" || tokens[i].text === "]")
        nesting.pop();
    }
  }
  return matches;
}

function ambiguousId(blocks, id) {
  return blocks.reduce((count, block) => count + idOccurrences(block, id).length, 0) > 1;
}

// The deck block holding a slide's code. The unique block declaring the slide's id literal wins: it also covers static
// slides (no methods, so no probe). Otherwise the block containing most of its methods' exact source
// (rank-extract.js), ties broken by its kicker text (remade slides share step engines). Slides built by a runtime
// helper (aw.concept) have method source from runtime.js, not deck.js: their block is the one holding the kicker. Null
// when no single block resolves: such a slide's fingerprint cannot see edits to its block, so signals never marks it
// cached.
export function sourceOf(blocks, probe, id = null) {
  if (id) {
    const own = blocks.filter(b => idOccurrences(b, id).length);
    const occurrences = own.reduce((count, block) => count + idOccurrences(block, id).length, 0);
    if (occurrences === 1) return own[0];
    if (occurrences > 1) return null;
  }
  if (!probe) return null;
  const { methods, kicker = null } = typeof probe === "object" && !Array.isArray(probe) ? probe : { methods: [probe].flat() };
  const hits = blocks.map(b => methods.filter(m => b.includes(m)).length);
  const best = Math.max(0, ...hits);
  let found = best ? blocks.filter((_, i) => hits[i] === best) : [];
  if (kicker && (found.length > 1 || !best)) found = (best ? found : blocks).filter(b => b.includes(kicker));
  return found.length === 1 ? found[0] : null;
}

// A stored Rank is current while what the judge relied on is unchanged: the slide's code (sourceOf) and its slides-file
// Heading, Notes, Summary, Captions and Visualization. Rendered text is not hashed: animated slides differ between runs.
export function fingerprint(record, code, assets = []) {
  const seen = {
    heading: record.heading,
    illustrative: record.illustrative,
    summary: record.summary,
    captions: record.captions,
    visualization: record.visualization,
    bibliography: researchFingerprint(record),
    images: record.images?.length ? record.images.map(id => assets.find(a => a.id === id) ?? id) : undefined,
    code: code ?? null,
  };
  return createHash("sha256").update(JSON.stringify(seen)).digest("hex").slice(0, 12);
}

// Runtime headers have no slide registration. The map follows first appearance,
// not the order of the bands declaration, and counts only main-line slides.
function headerMap({ bands, solo, last, groups, links }, slides) {
  if (typeof last === "symbol") return null;
  const rows = new Map();
  for (const { id } of slides) {
    if (!Object.hasOwn(groups, id)) continue;
    const group = groups[id];
    if (typeof group !== "string" || typeof links[id].under === "symbol") return null;
    if (!rows.has(group)) {
      const spec = Object.hasOwn(bands, group) ? bands[group] : undefined;
      const title = Array.isArray(spec) ? spec[0] : spec?.title;
      const kicker = spec?.kicker;
      if (kicker !== undefined && typeof kicker !== "string") return null;
      if (!spec && typeof solo !== "object") return null;
      const label = spec ? kicker?.trim() || title : solo[group] || group;
      if (typeof label !== "string") return null;
      rows.set(group, { label: spec ? label.trim() : label, header: !!spec, count: 0 });
    }
    if (!links[id].under) rows.get(group).count++;
  }
  if (rows.has(last)) {
    const row = rows.get(last);
    rows.delete(last);
    rows.set(last, row);
  }
  return rows;
}

function recordSource(deck, slides, blocks) {
  let metadata, rows;
  return record => {
    const { id, band } = record;
    if (record.kind !== "header") return sourceOf(blocks, record.source, id);
    if (!metadata) {
      metadata = parseDeckMetadata(deck);
      rows = headerMap(metadata, slides);
    }
    if (!rows) return null;
    const { bands, groups, links } = metadata;
    const matches = Object.entries(bands).filter(([, spec]) => (Array.isArray(spec) ? spec[2] : spec?.id) === id);
    if (matches.length !== 1 || matches[0][0] !== band || blocks.some(block => idOccurrences(block, id).length)) return null;
    const spec = matches[0][1];
    // The static parser represents dynamic expressions as symbols. Never hash
    // a partial spec: JSON.stringify would silently drop those properties.
    const literal = value => typeof value === "string" ||
      (value && typeof value === "object" && Object.values(value).every(literal));
    if (!literal(spec)) return null;
    const agenda = [];
    for (const [index, slide] of slides.entries()) {
      if (groups[slide.id] !== band) continue;
      if (!literal(links[slide.id])) return null;
      agenda.push([index, slide.id, links[slide.id].under ? null : slide.heading, links[slide.id]]);
    }
    // The active row and header markers also determine the Part n / total label.
    const map = Array.from(rows, ([group, row]) => ({ ...row, active: group === band }));
    return JSON.stringify({ band, spec, agenda, map });
  };
}

export function staleRecords(records, slides, deck, assets = []) {
  const byId = new Map(slides.map(slide => [slide.id, slide]));
  const source = recordSource(deck, slides, deckBlocks(deck));
  return records.filter(record => {
    const slide = byId.get(record.id);
    const code = source(record);
    if (!slide || !code || record.unresolved) return true;
    if (!!record.frozen !== !!slide.frozen) return true;
    const current = {
      ...record,
      heading: slide.heading,
      illustrative: !!(slide.illustrative || record.notesIllustrative),
      summary: slide.summary ?? null,
      captions: slide.captions ?? [],
      visualization: slide.visualization ?? null,
    };
    delete current.bibliography;
    if (slide.bibliography) current.bibliography = slide.bibliography;
    return record.fingerprint !== fingerprint(current, code, assets);
  }).map(record => record.id);
}

function storedRankCurrent(record, slide) {
  const stored = slide?.rank;
  return !!stored &&
    record.kind !== "definition" &&
    !record.unresolved &&
    (!record.ignoreStoredRank || (!!record.review && stored.review === record.review)) &&
    /^[a-f0-9]{12}$/.test(record.fingerprint ?? "") &&
    Array.isArray(record.flags) &&
    !(record.flags.includes("still-switch") && stored.scores?.encoding > 1) &&
    stored.fingerprint === record.fingerprint &&
    stored.rubric === RUBRIC;
}

// `fresh` ignores every stored Rank (judge all slides again). A stored Rank is cached only when its fingerprint matches,
// its rubric is the current RUBRIC, the slide's deck block resolved and it respects the still-switch encoding cap.
export function signals(extract, slides, deck = "", { fresh = false, ids = [], assets = [], livenessOnly = false } = {}) {
  const requested = [...new Set(ids)];
  const filteredExtract = requested.length ? extract.filter(r => requested.includes(r.id)) : extract;
  const errors = extractErrors(filteredExtract, livenessOnly ? undefined : slides);
  if (errors.length) throw new Error(errors.join("; "));
  const blocks = deckBlocks(deck);
  const source = recordSource(deck, slides, blocks);
  const byId = new Map(slides.map(s => [s.id, s]));
  if (requested.length) {
    const known = new Set([...byId.keys(), ...extract.map(r => r.id)]);
    const unknown = requested.filter(id => !known.has(id));
    if (unknown.length) throw new Error(`unknown slide id(s): ${unknown.join(", ")}`);
  }
  const expectedSlides = requested.length ? slides.filter(s => requested.includes(s.id)) : slides;
  const missing = expectedSlides.filter(s => !filteredExtract.some(r => r.id === s.id)).map(s => s.id);
  const review = fresh ? randomUUID() : undefined;
  const records = filteredExtract.map(r => {
    const slide = byId.get(r.id);
    if (r.definition && slide && !isDefinition(slide))
      throw new Error(`${r.id}: CracktroDeck.definition slide needs "slide-type: definition" in its #### Visualization field`);
    // the first slide is the title only when it declares no content: a draft that opens on a chart, data or
    // simulation (paper identity in the kicker) counts that slide toward liveness and the 85+ share
    const visual = slide?.visualization;
    const opener = r.id === slides[0]?.id && !(activity(r, visual).simulation ||
      visual?.["slide-type"] === "data" || visual?.techniques?.some(t => CHART_TECHNIQUES.has(t)));
    const kind = r.header ? "header" : isDefinition(slide) ? "definition" : opener ? "title" : "slide";
    const record = {
      id: r.id,
      heading: r.heading,
      band: r.group,
      kind,
      steps: r.steps,
      animated: r.animated,
      chartMotion: r.chartMotion,
      stepMotion: r.stepMotion,
      simulation: !!r.simulation,
      evidence: r.evidence,
      illustrative: !!(slide?.illustrative || r.notesIllustrative),
      frozen: !!slide?.frozen,
      words: r.words,
      marks: r.marks,
      ...(r.images?.length ? { images: r.images } : {}),
      numbers: r.numbers,
      captionOverlap: slide ? overlap(slide.captions, r.text.last) : null,
      flags: flags(r, slide, kind),
      summary: slide?.summary ?? null,
      captions: slide?.captions ?? [],
      visualization: slide?.visualization ?? null,
      ...(slide?.bibliography ? { bibliography: slide.bibliography } : {}),
      ...(r.notesIllustrative !== undefined ? { notesIllustrative: r.notesIllustrative } : {}),
      ...(r.labelIllustrative !== undefined ? { labelIllustrative: r.labelIllustrative } : {}),
      ...(r.source ? { source: r.source } : {}),
      text: r.text,
      final: r.final,
    };
    if (review) record.review = review;
    const code = source(record);
    if (code === null && (r.source || r.header || ambiguousId(blocks, r.id))) record.unresolved = true;
    if (record.images?.some(id => !assets.some(a => a.id === id && a.slides.includes(record.id)))) record.unresolved = true;
    record.fingerprint = fingerprint(record, code, assets);
    // a stored Rank judged before the still-switch cap applied is not current
    if (fresh && slide?.rank) record.ignoreStoredRank = true;
    record.cached = !fresh && storedRankCurrent(record, slide);
    return record;
  });
  return { records, missing };
}

// Count layout roles, not SVG descendants: runtime builders emit SVG too.
export function runtimeIntegration(roles) {
  const reused = roles.filter(role => role.status === "reused").length;
  const missed = roles.filter(role => role.status === "missed").length;
  const eligible = reused + missed;
  return { score: eligible ? Math.round(100 * reused / eligible) : null, reused, missed, custom: roles.length - eligible };
}

function integrationSummary(rows) {
  const reviewed = rows.filter(row => row.layoutReview);
  if (!reviewed.length) return {};
  return { integration: {
    ...runtimeIntegration(reviewed.flatMap(row => row.layoutReview)),
    reviewed: reviewed.length,
    unreviewed: rows.filter(row => !row.layoutReview).map(row => row.id),
    candidates: reviewed.filter(row => row.integration.missed).map(row => row.id),
  } };
}

// Without records, check the review itself before selecting a single slide.
export function validate(records, scores) {
  const errors = [],
    ids = records && new Map(records.map(r => [r.id, r])),
    seen = new Set();
  for (const s of scores) {
    if (ids && !ids.has(s.id)) errors.push(`${s.id}: unknown slide id`);
    errors.push(...imageErrors(ids?.get(s.id), s));
    if (s.layoutReview !== undefined) {
      const roles = new Set();
      if (!Array.isArray(s.layoutReview)) errors.push(`${s.id}: layoutReview must be an array`);
      else for (const item of s.layoutReview) {
        if (!["reused", "missed", "custom"].includes(item?.status) ||
            ![item.role, item.feature, item.reason].every(value => typeof value === "string" && value.trim())) {
          errors.push(`${s.id}: layoutReview needs role, feature, reason and status reused, missed or custom`);
          continue;
        }
        const key = item.role.trim().toLowerCase();
        if (roles.has(key)) errors.push(`${s.id}: duplicate layoutReview role ${key}`);
        roles.add(key);
      }
    }
    if (Object.hasOwn(s, "integration") && (!Array.isArray(s.layoutReview) ||
        s.layoutReview.some(item => !item) || !isDeepStrictEqual(s.integration, runtimeIntegration(s.layoutReview))))
      errors.push(`${s.id}: integration must match layoutReview`);
    if (seen.has(s.id)) errors.push(`${s.id}: scored twice`);
    seen.add(s.id);
    for (const [k, c] of Object.entries(CRITERIA)) {
      const v = s.scores?.[k];
      if (v === null && c.nullable) continue;
      if (!Number.isInteger(v) || v < 0 || v > 3) errors.push(`${s.id}: ${k} must be an integer 0–3${c.nullable ? " or null" : ""}, got ${JSON.stringify(v)}`);
    }
    for (const k of Object.keys(s.scores || {})) if (!Object.hasOwn(CRITERIA, k)) errors.push(`${s.id}: unknown criterion ${k}`);
    if (Object.values(s.scores || {}).some(v => v === 0 || v === 1) && !String(s.why || "").trim()) errors.push(`${s.id}: a score of 0 or 1 needs a "why"`);
    if (ids?.get(s.id)?.kind === "definition") errors.push(`${s.id}: definition slides are exempt from Story Rank; do not score them`);
    if (ids?.get(s.id)?.flags?.includes("still-switch") && s.scores?.encoding > 1)
      errors.push(`${s.id}: still-switch (steps swap still states without motion) caps encoding at 1, got ${s.scores.encoding}`);
  }
  return errors;
}

// Static is diagnostic only: a still slide can be exactly right for its role.
const concerns = row => row.flags.filter(flag => flag !== "static").length;

// Ascending by total (worst first); ties: lower thesis + arc, then more concerns, then id.
export function rank(records, scores) {
  const byId = new Map(records.map(r => [r.id, r]));
  return scores
    .map(s => ({
      ...s, ...(s.layoutReview ? { integration: runtimeIntegration(s.layoutReview) } : {}),
      total: total(s.scores), boringness: boringness(s.scores), kind: byId.get(s.id)?.kind ?? "slide",
      heading: byId.get(s.id)?.heading ?? "", frozen: !!byId.get(s.id)?.frozen, flags: byId.get(s.id)?.flags ?? [],
    }))
    .sort((a, b) => a.total - b.total || a.scores.thesis + a.scores.arc - (b.scores.thesis + b.scores.arc) || concerns(b) - concerns(a) || a.id.localeCompare(b.id));
}

// Records a reviewer judges: content slides and any slide with images, never a definition slide (exempt from Story Rank).
const judged = r => r.kind !== "definition" && (r.kind === "slide" || !!r.images?.length);

// IDs for the review brief: every non-frozen, uncached record including the title and band headers; never definitions.
export function reviewIds(records) {
  return records.filter(r => !r.frozen && !r.cached && r.kind !== "definition").map(r => r.id);
}

// Remake candidates: slides only, never headers, the title, definitions or frozen slides.
export function worst(ranked, n) {
  return ranked.filter(r => r.kind === "slide" && !r.frozen).slice(0, n);
}

// Fresh scores plus the stored Rank of every cached record that was not re-judged (fresh scores win).
export function merge(records, scores, slides) {
  const byId = new Map(slides.map(s => [s.id, s])),
    fresh = new Set(scores.map(s => s.id));
  const stored = records
    .filter(r => !fresh.has(r.id) && storedRankCurrent(r, byId.get(r.id)))
    .map(r => {
      const { scores, why, fix, ranked } = byId.get(r.id).rank;
      return { id: r.id, scores, why: why ?? "", fix: fix ?? "", cached: ranked };
    });
  return [...scores, ...stored];
}

// Writes (or replaces) the `#### Rank` field, always a section's last field, of each slide in `ranks` (id → Rank).
export function writeRanks(text, ranks, { split = false } = {}) {
  const lines = text.split("\n"),
    out = [];
  let id = null;
  const flush = () => {
    if (!id || !ranks.has(id)) return;
    while (out.length && !out[out.length - 1].trim()) out.pop();
    out.push("", "#### Rank", "", ...formatRank(ranks.get(id)));
    if (!split) out.push("");
  };
  let skipping = false,
    fenced = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const slide = !fenced && /^### .*\{#([^}]*)\}\s*$/.exec(line);
    if (slide || (!fenced && /^## /.test(line))) {
      flush();
      id = slide ? slide[1] : null;
      skipping = false;
    } else if (!fenced && /^#### Rank\s*$/.test(line) && id && ranks.has(id)) {
      skipping = true;
      continue;
    }
    if (!skipping) out.push(line);
  }
  flush();
  if (out[out.length - 1] !== "") out.push("");
  return out.join("\n");
}

export function table(rows) {
  const keys = Object.keys(CRITERIA);
  const head = `| Rank | Slide | Total | Boringness | ${keys.join(" | ")} | Flags | Why | Stored |\n|---|---|---|---|${keys.map(() => "---").join("|")}|---|---|---|`;
  const esc = t => String(t ?? "").replace(/\|/g, "&#124;").replace(/\n/g, " ");
  return [head, ...rows.map((r, i) => `| ${i + 1} | \`#${r.id}\` ${esc(r.heading)} | ${r.total} | ${r.boringness} | ${keys.map(k => r.scores[k] ?? "–").join(" | ")} | ${r.flags.join(", ")} | ${esc(r.why)} | ${r.cached ?? ""} |`)].join("\n");
}

const read = f => JSON.parse(readFileSync(f, "utf8"));
function deckInput(path, slides) {
  if (path) return statSync(path).isDirectory() ? { dir: path } : { dir: dirname(path), file: path };
  if (!slides) return { dir: loadLayout().deck };
  const dir = dirname(resolve(slides)), root = findLayoutRoot(dir);
  if (root) {
    const layout = loadLayout(root);
    if (layout.slides === resolve(slides)) return { dir: layout.deck };
  }
  if (existsSync(join(dir, "deck.js"))) return { dir };
  throw new Error(`cannot infer deck for --slides ${slides}; pass --deck DIR or FILE`);
}
const readDeck = ({ dir, file }) => file ? readFileSync(file, "utf8") : deckSource(dir);
const readAssets = ({ dir }) => checkImages(dir)?.assets ?? [];
const SCORE_SHAPE = '[{"id","scores":{thesis,arc,focus,encoding,evidence,voice,memorability},"why"}]';
const JUDGE_NEXT = "next: judge these IDs with fresh reviewer subagents (story-rank-procedure.md §3 Judge), then `store` or `score <id> --scores - --store --records FILE`, then rerun `rank`. Unscored slides are work, not a blocker.";
const scoreSource = f => f === "-" ? "stdin" : `scores file ${f}`;
function readScores(f, onlyId) {
  let value;
  try {
    value = read(f === "-" ? 0 : f);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error(`invalid JSON in ${scoreSource(f)}: ${error.message}; expected ${SCORE_SHAPE}`);
  }
  const entries = Array.isArray(value) ? value : [value];
  const rows = onlyId === undefined ? entries : entries.filter(s => s?.id === onlyId);
  for (const s of rows) {
    if (typeof s?.id !== "string" || !s.id || !s.scores || typeof s.scores !== "object" || Array.isArray(s.scores) ||
        (s.why != null && typeof s.why !== "string") || (s.fix != null && typeof s.fix !== "string"))
      throw new Error(`invalid entry in ${scoreSource(f)}; expected ${SCORE_SHAPE}`);
  }
  return rows;
}

function scoreRecord(slide, options) {
  if (options.records) {
    const record = read(options.records).find(r => r.id === slide.id);
    if (!record) throw new Error(`unknown slide id "${slide.id}" in ${options.records}`);
    return record;
  }
  const input = deckInput(options.deck, options.slides);
  const code = sourceOf(deckBlocks(readDeck(input)), null, slide.id);
  if (!code) throw new Error(`no unique block for "${slide.id}"; supply current --records from signals`);
  const assets = readAssets(input);
  const images = assets.filter(a => a.slides.includes(slide.id)).map(a => a.id);
  return { id: slide.id, images, fingerprint: fingerprint({ ...slide, images, visualization: slide.visualization ?? null }, code, assets) };
}

function prepareRanks(file, slides, records, fresh, date) {
  const byId = new Map(records.map(r => [r.id, r]));
  const ranked = date ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ranked)) throw new Error(`--date must be YYYY-MM-DD, got ${ranked}`);
  const known = new Set(slides.map(s => s.id));
  const exempt = fresh.filter(s => isDefinition(slides.find(slide => slide.id === s.id))).map(s => s.id);
  if (exempt.length) throw new Error(`definition slides are exempt from Story Rank: ${exempt.join(", ")}`);
  const ranks = new Map(fresh.filter(s => known.has(s.id)).map(s => {
    const record = byId.get(s.id), previous = slides.find(slide => slide.id === s.id)?.rank;
    if (record.review && previous?.review === record.review &&
      (Object.keys(CRITERIA).some(key => previous.scores[key] !== s.scores[key]) ||
       (previous.why ?? "") !== (s.why ?? "") || (previous.fix ?? "") !== (s.fix ?? "")))
      throw new Error(`${s.id}: conflicting review for fresh evidence ${record.review}`);
    return [s.id, { scores: s.scores, fingerprint: record.fingerprint, ...(record.review ? { review: record.review } : {}), rubric: RUBRIC, ranked, why: s.why, fix: s.fix }];
  }));
  const original = readSlidesMarkdown(file);
  const text = writeRanks(original, ranks, { split: !!slides[0]?.sourceFile });
  parseSlides(text, String(file));
  return { text, original, count: ranks.size };
}

// Return coordinates, not source, so the coordinator can hand off one slide without reading the deck.
function locate(id, options) {
  const file = options.slides ?? loadLayout().slides;
  const text = readSlidesMarkdown(file);
  const slides = parseSlides(text, file);
  const index = slides.findIndex(s => s.id === id);
  if (index < 0) throw new Error(`unknown slide id "${id}" in ${file}`);
  const { dir, file: sourceFile } = deckInput(options.deck, options.slides);
  let js = sourceFile;
  if (!js) {
    const module = join(dir, "deck", `${id}.js`);
    js = existsSync(module) ? module : join(dir, "deck.js");
  }
  const source = readFileSync(js, "utf8").replace(/\r\n/g, "\n");
  const blocks = blocksWithRanges(source);
  const probe = options.extract && read(options.extract).find(r => r.id === id)?.source;
  const code = sourceOf(blocks.map(b => b.code), probe, id);
  let range = blocks.find(b => b.code === code)?.range;
  // A standalone registration can contain flush-left generated layout data that splits the indent scan.
  if (!range && basename(js) === `${id}.js`) {
    const registrations = [...source.matchAll(/^(?:window\.)?CracktroDeck\.slide\(\{\s*id:\s*(["'`])([^"'`]+)\1/gm)];
    if (registrations.length === 1 && registrations[0][2] === id && /\n\}\);?\s*$/.test(source)) {
      range = [source.slice(0, registrations[0].index).split("\n").length, source.trimEnd().split("\n").length];
    }
  }
  if (!range) {
    const expected = `expected one static CracktroDeck.slide({ id: "${id}", ... }) registration`;
    if (ambiguousId(blocks.map(b => b.code), id))
      throw new Error(`ambiguous slide id "${id}" in ${js}; ${expected}`);
    throw new Error(`could not resolve slide "${id}" in ${js}; ${expected}, or supply --extract with a unique source probe`);
  }
  const next = slides[index + 1];
  const last = next ? next.line - 1 : text.replace(/\n$/, "").split("\n").length;
  const part = slideSourceFiles(file)[index + 1];
  const first = slides[index].line;
  return {
    slides: { file: relative(process.cwd(), part ?? file), range: part ? [1, last - first + 1] : [first, last] },
    js: { file: relative(process.cwd(), js), range },
  };
}

export async function main(argv = process.argv.slice(2), log = console.log, { browser, notify } = {}) {
  const [cmd, ...rest] = argv;
  if (cmd === "adventure" || cmd === "image") {
    const { values: { review } } = parseArgs({ args: rest, options: { review: { type: "string" } } });
    if (!review) throw new Error(`${cmd} needs --review FILE|-`);
    const source = readFileSync(review === "-" ? 0 : review, "utf8");
    let report;
    try {
      report = cmd === "image" ? gradeImage(JSON.parse(source)) : profile(JSON.parse(source));
    } catch (e) {
      if (!(e instanceof SyntaxError || e instanceof TypeError)) throw e;
      log(e instanceof SyntaxError ? "invalid review: malformed JSON" : `invalid review: ${e.message}`);
      return 1;
    }
    log(JSON.stringify(report, null, 2));
    return cmd === "image" && !report.pass ? 1 : 0;
  }
  const { values: o, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: { browser: { type: "string" }, extract: { type: "string" }, url: { type: "string" }, ids: { type: "string" }, timeout: { type: "string", default: "10000" }, out: { type: "string" }, records: { type: "string" }, scores: { type: "string" }, store: { type: "boolean" }, worst: { type: "string" }, json: { type: "string" }, slides: { type: "string" }, deck: { type: "string" }, all: { type: "boolean" }, summary: { type: "boolean" }, report: { type: "boolean" }, revision: { type: "string" }, author: { type: "string" }, reviewers: { type: "string" }, liveness: { type: "string" }, "require-ranks": { type: "boolean" }, "verify-current": { type: "boolean" }, fresh: { type: "boolean" }, date: { type: "string" }, metaphors: { type: "string" } },
  });
  if (o.browser !== undefined && (!o.url || !["extract", "signals", "liveness"].includes(cmd)))
    throw new Error("--browser requires extract, signals or liveness with --url.");
  if (o.slides !== undefined && !statSync(o.slides).isFile()) {
    throw new Error(`--slides expects a slide-list Markdown file, not a directory or other non-file path: ${o.slides}`);
  }
  if (o.metaphors && cmd !== "liveness" && cmd !== "rank") throw new Error("--metaphors is only available for liveness and rank");
  let metaphors = null;
  if (o.metaphors) {
    try { metaphors = read(o.metaphors); }
    catch (e) { if (!(e instanceof SyntaxError)) throw e; log("invalid metaphor pass: malformed JSON"); return 1; }
    const errors = validatePass(metaphors);
    if (errors.length) { errors.forEach(e => log(`invalid metaphor pass: ${e}`)); return 1; }
  }
  if (o.store && cmd !== "score") throw new Error("--store is only available for score");
  if (o.ids !== undefined && cmd !== "signals") throw new Error("--ids is only available for signals");
  if (o.summary && cmd !== "rank") throw new Error("--summary is only available for rank");
  if (o["verify-current"] && (cmd !== "rank" || !o.summary)) throw new Error("--verify-current needs rank --summary");
  if (o["require-ranks"] && !o.summary) throw new Error("--require-ranks needs rank --summary");
  if (o.summary && o.worst !== undefined) throw new Error("--summary covers the deck; use --worst separately");
  if (o.report && (cmd !== "rank" || !o.summary)) throw new Error("--report needs rank --summary");
  if (!o.report && (o.author !== undefined || o.reviewers !== undefined || o.liveness !== undefined))
    throw new Error("--author, --reviewers and --liveness are only available with --report");
  if (o.revision !== undefined && !(cmd === "liveness" || (cmd === "rank" && o.report)))
    throw new Error("--revision is only available for liveness or rank --summary --report");
  if (o.revision !== undefined && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(o.revision))
    throw new Error("--revision must be a full 40- or 64-character commit SHA");
  let reportReviewers;
  if (o.report) {
    if (!o.revision || !o.author?.trim() || !o.reviewers || !o.liveness)
      throw new Error("--report needs --revision, --author, --reviewers and --liveness");
    const author = o.author.trim();
    reportReviewers = o.reviewers.split(",").map(handle => handle.trim());
    if (reportReviewers.some(handle => !handle)) throw new Error("--reviewers must be a comma-separated list of nonempty handles");
    if (reportReviewers.length < 2) throw new Error("--report needs at least two independent reviewers");
    const malformed = reportReviewers.find(handle => /^agent:/i.test(handle) && !agentReviewer.test(handle));
    if (malformed) throw new Error(`reviewer subagent handle "${malformed}" must be agent:<reviewer-name>@<run-uuid>`);
    const identities = reportReviewers.map(reviewerIdentity);
    if (new Set(identities).size !== identities.length)
      throw new Error("--reviewers must identify distinct reviewers");
    if (identities.includes(reviewerIdentity(author)))
      throw new Error("a deck author cannot review their own Story Rank");
  }
  let file = o.slides;
  const load = () => {
    file ??= loadLayout().slides;
    return loadSlides(file);
  };
  if (cmd === "locate") {
    if (positionals.length !== 1) throw new Error("locate needs exactly one slide id");
    log(JSON.stringify(locate(positionals[0], o)));
    return 0;
  }
  if (cmd === "total" || cmd === "score") {
    if (positionals.length !== 1) throw new Error(`${cmd} needs exactly one slide id`);
    const [id] = positionals;
    if (cmd === "total" && !o.scores) {
      const slide = load().find(s => s.id === id);
      if (!slide) throw new Error(`unknown slide id "${id}" in ${file}`);
      if (!slide.rank) throw new Error(`slide "${slide.id}" has no stored Rank in ${file}`);
      log(String(total(slide.rank.scores)));
      return 0;
    }
    if (cmd === "score" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error("score needs a lowercase kebab-case slide id");
    const source = o.scores ?? "-";
    const rows = readScores(source, cmd === "total" ? id : undefined);
    const entry = rows.find(s => s.id === id);
    if (!entry) throw new Error(`${scoreSource(source)} has no entry for slide "${id}"; expected ${SCORE_SHAPE}`);
    const errors = validate(null, rows);
    if (errors.length) throw new Error(`${errors.join("; ")}; expected ${SCORE_SHAPE}`);
    if (cmd === "score") {
      let update;
      if (o.store) {
        const slides = load();
        const slide = slides.find(s => s.id === id);
        if (!slide) throw new Error(`unknown slide id "${id}" in ${file}`);
        const record = scoreRecord(slide, o);
        const gate = validate([record], [entry]);
        if (gate.length) throw new Error(gate.join("; "));
        update = prepareRanks(file, slides, [record], [entry], o.date);
      }
      const dir = join(findLayoutRoot(process.cwd()) || process.cwd(), ".cracktro-work", "rank");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${id}.json`), JSON.stringify([entry], null, 2) + "\n");
      if (update) writeSlidesMarkdown(file, update.text, update.original);
    }
    log(String(total(entry.scores)));
    return 0;
  }
  if (positionals.length) throw new Error(`${cmd || "rank"} does not accept positional arguments`);
  if (cmd === "extract") {
    if (!o.url || o.extract) throw new Error("extract needs --url URL, not --extract FILE");
    const extract = await extractURL({ url: o.url, timeout: Number(o.timeout), browser, driver: o.browser, notify });
    if (!extract.length) throw new Error("invalid extract: no slides captured");
    const invalid = extractErrors(extract);
    if (invalid.length) throw new Error(`invalid extract: ${invalid.join("; ")}`);
    const out = JSON.stringify(extract, null, 2);
    o.out ? writeFileSync(o.out, out + "\n") : log(out);
    return 0;
  }
  if (cmd === "signals" || cmd === "liveness") {
    if (!!o.extract === !!o.url) throw new Error(`${cmd} needs exactly one of --extract FILE or --url URL`);
    const timeout = Number(o.timeout);
    if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer");
    const ids = o.ids ? o.ids.split(",").map(s => s.trim()).filter(Boolean) : [];
    const slides = load();
    const extract = o.extract ? read(o.extract) : await extractURL({
      url: o.url, ids, timeout, browser, driver: o.browser, notify, checkHooks: cmd === "liveness",
    });
    const invalid = extractErrors(ids.length ? extract.filter(r => ids.includes(r.id)) : extract, cmd === "signals" ? slides : undefined);
    if (invalid.length) {
      for (const e of invalid) log(`invalid extract: ${e}`);
      return 1;
    }
    if (cmd === "liveness") {
      const { records } = signals(extract, slides, "", { livenessOnly: true });
      const pulse = liveness(records, slides, metaphors);
      log(JSON.stringify(o.revision ? { ...pulse, revision: o.revision.toLowerCase() } : pulse));
      return pulse.pass ? 0 : 1;
    }
    const input = deckInput(o.deck, o.slides);
    const assets = readAssets(input);
    const { records, missing } = signals(extract, slides, readDeck(input), { fresh: !!o.fresh, ids, assets });
    for (const record of records) {
      const listed = assets.filter(a => a.slides.includes(record.id)).map(a => a.id);
      const rendered = record.images ?? [];
      if (listed.length !== rendered.length || listed.some(id => !rendered.includes(id)))
        throw new Error(`missing-provenance: ${record.id} rendered images disagree with images.json`);
    }
    const out = JSON.stringify(records, null, 2);
    o.out ? writeFileSync(o.out, out + "\n") : log(out);
    const flagged = records.filter(r => r.flags.length);
    const judge = reviewIds(records);
    const unresolved = records.filter(r => r.unresolved).map(r => r.id);
    log(`${records.length} records, ${flagged.length} flagged, ${records.filter(r => r.cached).length} with a current stored Rank${o.fresh ? " (--fresh: stored ranks ignored)" : ""}${missing.length ? `; not in the extract: ${missing.join(", ")}` : ""}`);
    if (unresolved.length) log(`deck block not found (never cached): ${unresolved.join(", ")}`);
    log(judge.length ? `judge: ${judge.join(", ")}` : "judge: none (every slide has a current stored Rank)");
    if (judge.length) log(JUDGE_NEXT);
    return 0;
  }
  if (cmd === "rank" || cmd === "store") {
    if (!o.records || (cmd === "store" && !o.scores)) throw new Error(`${cmd} needs --records FILE${cmd === "store" ? " --scores FILE" : " [--scores FILE]"}`);
    const records = read(o.records),
      fresh = o.scores ? readScores(o.scores) : [];
    const errors = validate(records, fresh);
    const slides = load();
    const scores = cmd === "rank" ? merge(records, fresh, slides) : fresh;
    if (cmd === "rank") {
      if (o["verify-current"]) {
        const input = deckInput(o.deck, o.slides);
        const stale = staleRecords(records, slides, readDeck(input), readAssets(input));
        if (stale.length) errors.push(`stale records: ${stale.join(", ")}`);
        const byId = new Map(records.map(record => [record.id, record]));
        for (const score of fresh) {
          if (!score.fingerprint || score.fingerprint !== byId.get(score.id)?.fingerprint)
            errors.push(`${score.id}: score fingerprint does not match current record`);
        }
      }
      const scored = new Set(scores.map(s => s.id));
      const unscored = records.filter(r => judged(r) && !(o.summary && r.frozen) && !scored.has(r.id)).map(r => r.id);
      if (unscored.length) errors.push(`unscored slides (no score and no current stored Rank): ${unscored.join(", ")}`);
    }
    if (errors.length) {
      errors.forEach(e => log(`error: ${e}`));
      if (errors.some(e => e.startsWith("unscored slides"))) log(JUDGE_NEXT);
      if (cmd === "rank" && o.summary) {
        const scored = new Set(scores.map(score => score.id));
        const missing = slides.filter(slide => !slide.frozen && !isDefinition(slide) && !scored.has(slide.id)).map(slide => slide.id);
        const pulse = liveness(records, slides, metaphors);
        log(JSON.stringify({ ranked: 0, below: [], missing, errors, liveness: pulse, path: o.json }));
      }
      return 1;
    }
    if (cmd === "store") {
      const { text, original, count } = prepareRanks(file, slides, records, fresh, o.date);
      writeSlidesMarkdown(file, text, original);
      log(`stored ${count} Rank fields in ${file}`);
      return 0;
    }
    const ranked = rank(records, scores);
    const rows = o.worst ? worst(ranked, Number(o.worst)) : (o.all || o.summary) ? ranked : ranked.filter(r => r.kind === "slide");
    const pulse = liveness(records, slides, metaphors);
    if (o.summary) {
      const current = rows.filter(r => !r.frozen);
      const scored = new Set(current.map(r => r.id));
      const missing = slides.filter(s => !s.frozen && !isDefinition(s) && !scored.has(s.id)).map(s => s.id);
      const summary = summarizeRanks(current);
      const reportLiveness = o.report ? { ...pulse, revision: o.revision.toLowerCase() } : pulse;
      if (o.report) {
        let attached;
        try { attached = read(o.liveness); }
        catch (e) {
          if (!(e instanceof SyntaxError)) throw e;
          log("error: attached liveness output is malformed JSON");
          return 1;
        }
        if (!isDeepStrictEqual(attached, reportLiveness)) {
          log(attached?.revision === undefined
            ? `error: attached liveness output has no revision; rerun liveness with --revision ${o.revision}`
            : "error: attached liveness output does not match this rank summary and audited revision");
          return 1;
        }
      }
      if (o.json) writeFileSync(o.json, JSON.stringify(rows, null, 2) + "\n");
      log(JSON.stringify({
        ranked: current.length,
        ...summary,
        ...integrationSummary(current),
        missing,
        liveness: reportLiveness,
        path: o.json,
        ...(o.report ? { revision: o.revision.toLowerCase(), author: o.author.trim(), reviewers: reportReviewers } : {}),
      }));
      if (o["require-ranks"] && (summary.below.length || !summary.distributionPass ||
          summary.boringnessFailures.length || missing.length)) return 1;
    } else {
      if (o.json) writeFileSync(o.json, JSON.stringify(rows, null, 2) + "\n");
      log(`${table(rows)}\n\n${activityReport(pulse)}`);
    }
    return 0;
  }
  log("usage: rank.mjs signals (--extract FILE | --url URL) [--out FILE] [--fresh] [--timeout MS] [--slides FILE] [--deck DIR|FILE] | total <slide-id> [--scores FILE|-] [--slides FILE] | rank --records FILE [--scores FILE|-] [--worst N] [--all] [--json FILE] [--slides FILE] | store --records FILE --scores FILE|- [--date YYYY-MM-DD] [--slides FILE]");
  log("       rank.mjs score <slide-id> [--scores FILE|-] [--store [--records FILE] [--date YYYY-MM-DD] [--slides FILE] [--deck DIR|FILE]]");
  log("       rank.mjs rank --records FILE [--scores FILE|-] --summary [--require-ranks] [--verify-current] [--report --revision SHA --author HANDLE --reviewers HANDLES --liveness FILE] [--json FILE] [--slides FILE]");
  log("       rank.mjs liveness (--extract FILE | --url URL) [--slides FILE] [--timeout MS] [--metaphors FILE] [--revision SHA]");
  log("       rank.mjs extract --url URL [--out FILE] [--timeout MS]");
  log("       With --url: [--browser playwright|playwright-cli|mcp|chrome] (GitHub sandbox: mcp; local: playwright)");
  log("       rank.mjs locate <slide-id> [--slides FILE] [--deck DIR|FILE] [--extract FILE]");
  log("       rank.mjs adventure --review FILE|-");
  log("       rank.mjs image --review FILE|-");
  return cmd ? 1 : 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (e) {
    console.error(`story rank: ${e.message}`);
    process.exitCode = 2;
  }
}
