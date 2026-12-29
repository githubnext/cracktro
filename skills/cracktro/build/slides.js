// Canonical Cracktro slide list (the layout's `slides`, gh-aw: docs/src/cracktro/slides.md): parser, talk-page metadata injection and the
// generated reading-view and kiosk caption metadata.
// Dependency-free so the Astro config, the dev server and the Playwright tests share one implementation.

import { lstatSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLayout } from "./layout.js";
import { parseVisualization, visualTag } from "./visualization.js";
import { parseRank } from "./rank.js";
import { parseEvidence } from "./staleness.js";
import { bibliographyBibtex, parseBibliography, resolveBibliography } from "./bibliography.js";

// A slide: `### <Heading> {#<id>}`, then `#### <Field>` sections in FIELDS order.
// Frozen is the slide's front matter: a reason it is locked, so automatic passes (ranking, remakes, arc reorders) never select, edit or move it.
// Evidence is the agent-only staleness manifest (staleness.js): the files backing the slide's claims and the revision it was last verified at.
// Rank is the agent-only stored story rank (rank.js), written by story/rank.mjs store and never published.
// `### <Heading> {#<id>}` -> [heading, id]; string scanning instead of a regex keeps it linear on long lines.
const parseSlide = (/** @type {string} */ line) => {
  if (!line.startsWith("### ")) return undefined;
  const rest = line.slice(4).trimEnd();
  const close = rest.length - 1;
  if (rest[close] !== "}") return undefined;
  const open = rest.indexOf("{#", rest.lastIndexOf("}", close - 1) + 1);
  if (open < 0) return undefined;
  return [rest.slice(0, open).trimEnd(), rest.slice(open + 2, close)];
};
// `#### <Field>` -> field name.
const parseField = (/** @type {string} */ line) => (line.startsWith("#### ") ? line.slice(5).trimEnd() : undefined);
const FIELDS = ["Frozen", "Notes", "Summary", "Keywords", "Captions", "Steps", "Reading", "Learning", "Visualization", "Preview", "Bibliography", "Evidence", "Rank"];
const REQUIRED = ["Summary", "Keywords", "Captions"];
const NOTES = new Set(["illustrative"]);
// A stable `#id` link anchor: lowercase kebab-case.
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FENCE = /^\s*(```|~~~)/;

/**
 * @typedef {import("./visualization.js").Visualization} Visualization
 * @typedef {import("./rank.js").Rank} Rank
 * @typedef {import("./staleness.js").Evidence} Evidence
 * @typedef {{ type: "text", text: string } | { type: "code", text: string, language?: string } | { type: "table", caption: string, columns: string[], rows: (string | number)[][] }} ReadingBlock
 * @typedef {{ kind?: string, requirement?: string, completion?: string, teaches?: string[], assesses?: string[], requires?: string[] }} Learning
 * @typedef {{ ref: string, role: string, note?: string, claim?: string, locator?: string, step?: number, element?: string, evidence?: string, measurement?: string, chart?: string, display?: "inline" | "footer" | "historical", record?: ReturnType<typeof import("./bibliography.js").normalizeRecord> }} Citation
 * @typedef {{ headline?: string, caption?: string, motif?: string, thumbnail?: { src: string, width: number }[] }} Preview
 * @typedef {{ id: string, heading: string, illustrative: boolean, summary: string, keywords: string[], captions: string[], line: number, sourceFile?: string, frozen?: string, steps?: string[], reading?: ReadingBlock[] | "deck", learning?: Learning, visualization?: Visualization, preview?: Preview, search?: { title: string, body: string, notes: string }, bibliography?: Citation[], bibliographyIndex?: boolean, evidence?: Evidence, rank?: Rank }} Slide
 * `frozen` (the reason) is present only when the slide has a `#### Frozen` field; `visualization` only with a `#### Visualization` field; `evidence` only with a `#### Evidence` field; `rank` only with a `#### Rank` field; `steps` only with a `#### Steps` field (`none` is an empty array).
 */

/**
 * Parses the slide list. Throws `source:line: message` on any malformed, invalid, empty, unknown or duplicate entry.
 * Text before the first `###` heading outside a code fence is free-form documentation.
 * @param {string} text
 * @param {string} [source]
 * @returns {Slide[]}
 */
export function parseSlides(text, source = "slides.md") {
  return parseDocument(text, source);
}

/** A single file can require competencies taught elsewhere. Validate those after assembly. */
export function parseSlideFragment(text, source = "fragment") {
  const slides = parseDocument(text, source, [], true);
  if (slides.length !== 1 || text.split(/(?<=\n)/, slides[0].line - 1).join("").trim())
    throw new Error(`${source} must contain exactly one slide section and no preamble`);
  return slides[0];
}

/**
 * @param {string} text
 * @param {string} source
 * @param {{ start: number, path: string }[]} [parts]
 * @param {boolean} [fragment]
 */
function parseDocument(text, source, parts = [], fragment = false) {
  const lines = text.split(/\r?\n/);
  const location = index => {
    const part = parts.findLast(part => part.start <= index);
    return part ? `${part.path}:${index - part.start + 1}` : `${source}:${index + 1}`;
  };
  const fail = (/** @type {number} */ index, /** @type {string} */ message) => {
    throw new Error(`${location(index)}: ${message}`);
  };

  const start = firstUnfenced(lines, line => line.startsWith("### "));
  if (start === lines.length) throw new Error(`${source}: no slides (expected "### <Heading> {#<id>}" sections)`);

  /** @type {{ index: number, heading: string, id: string, fields: Map<string, { index: number, lines: { index: number, text: string }[] }> }[]} */
  const blocks = [];
  /** @type {{ index: number, lines: { index: number, text: string }[] } | undefined} */
  let field;
  for (let index = start; index < lines.length; index++) {
    const line = lines[index];
    if (line.startsWith("#")) {
      const slide = parseSlide(line);
      const name = parseField(line);
      if (slide) {
        blocks.push({ index, heading: slide[0], id: slide[1], fields: new Map() });
        field = undefined;
        continue;
      }
      if (name !== undefined) {
        const block = blocks[blocks.length - 1];
        const label = `"${block.heading}"`;
        const order = FIELDS.indexOf(name);
        if (order < 0) fail(index, `unknown field "${name}" for ${label} (expected ${FIELDS.join(", ")})`);
        if (block.fields.has(name)) fail(index, `duplicate field "${name}" for ${label}`);
        const later = [...block.fields.keys()].find(other => FIELDS.indexOf(other) > order);
        if (later) fail(index, `field "${name}" for ${label} must come before "${later}" (order: ${FIELDS.join(", ")})`);
        field = { index, lines: [] };
        block.fields.set(name, field);
        continue;
      }
      fail(index, `expected "### <Heading> {#<id>}" or "#### <Field>", found "${line}"`);
    }
    if (!line.trim()) continue;
    if (!field) fail(index, `text outside a "#### <Field>" section of "${blocks[blocks.length - 1].heading}": ${line}`);
    field.lines.push({ index, text: line });
  }

  /** @type {Slide[]} */
  const slides = [];
  /** @type {Map<string, number>} */
  const ids = new Map();
  /** @type {Map<string, number>} */
  const headings = new Map();
  /** @type {Map<string, number>} */
  const summaries = new Map();
  const first = line => parts.length ? `first at ${location(line - 1)}` : `first on line ${line}`;
  for (const { index, heading, id, fields } of blocks) {
    if (!heading) fail(index, "empty Heading");
    if (!ID.test(id)) fail(index, `invalid Id "${id}" for "${heading}" (expected lowercase kebab-case)`);
    if (ids.has(id)) fail(index, `duplicate Id "${id}" (first on line ${ids.get(id)})`);
    for (const name of REQUIRED) if (!fields.has(name)) fail(index, `missing "#### ${name}" for "${heading}"`);
    const join = (/** @type {string} */ name) =>
      fields
        .get(name)
        ?.lines.map(line => line.text.trim())
        .join(" ") ?? "";
    const at = (/** @type {string} */ name) => /** @type {number} */ fields.get(name)?.index;
    const frozen = join("Frozen");
    if (fields.has("Frozen") && !frozen) fail(at("Frozen"), `empty Frozen for "${heading}" (give the reason the slide is locked)`);
    const notes = join("Notes");
    if (fields.has("Notes") && !NOTES.has(notes)) fail(at("Notes"), `unknown Notes value "${notes}" (expected "illustrative", or omit Notes)`);
    const summary = join("Summary");
    if (!summary) fail(at("Summary"), `empty Summary for "${heading}"`);
    const keywords = join("Keywords")
      .split(",")
      .map(keyword => keyword.trim());
    if (keywords.some(keyword => !keyword)) fail(at("Keywords"), `empty keyword for "${heading}" (Keywords is a non-empty, comma-separated list)`);
    const seen = new Set();
    for (const keyword of keywords) {
      if (seen.has(keyword.toLowerCase())) fail(at("Keywords"), `duplicate keyword "${keyword}" for "${heading}"`);
      seen.add(keyword.toLowerCase());
    }
    // Captions: one "- " list item per speaker turn; indented lines continue the turn.
    /** @type {string[]} */
    const captions = [];
    for (const line of /** @type {{ index: number, lines: { index: number, text: string }[] }} */ fields.get("Captions").lines) {
      if (/^[-*](?:\s|$)/.test(line.text)) captions.push(line.text.slice(1).trim());
      else if (captions.length && /^\s/.test(line.text)) captions[captions.length - 1] = `${captions[captions.length - 1]} ${line.text.trim()}`.trim();
      else fail(line.index, `Captions for "${heading}" must be a "- " list, one speaker turn per item: ${line.text}`);
      if (!captions[captions.length - 1]) fail(line.index, `empty caption turn for "${heading}"`);
    }
    if (captions.length < 2) fail(at("Captions"), `Captions for "${heading}" need at least two speaker turns ("- " list items)`);
    const headingKey = heading.toLowerCase();
    if (headings.has(headingKey)) fail(index, `duplicate Heading "${heading}" (${first(headings.get(headingKey))})`);
    if (summaries.has(summary)) fail(at("Summary"), `duplicate Summary for "${heading}" (${first(summaries.get(summary))})`);
    ids.set(id, index + 1);
    headings.set(headingKey, index + 1);
    summaries.set(summary, at("Summary") + 1);
    /** @type {Slide} */
    const slide = { id, heading, illustrative: notes === "illustrative", summary, keywords, captions, line: index + 1 };
    if (parts.length) {
      slide.sourceFile = parts[slides.length].path;
      slide.line = 1;
    }
    if (frozen) slide.frozen = frozen;
    // Steps: item k describes in-slide step k for the step announcer (time-aware accessibility); not voiced.
    if (fields.has("Steps")) {
      /** @type {string[]} */
      const steps = [];
      if (join("Steps") !== "none") {
        for (const line of /** @type {{ index: number, lines: { index: number, text: string }[] }} */ (fields.get("Steps")).lines) {
          if (/^[-*](?:\s|$)/.test(line.text)) steps.push(line.text.slice(1).trim());
          else if (steps.length && /^\s/.test(line.text)) steps[steps.length - 1] = `${steps[steps.length - 1]} ${line.text.trim()}`.trim();
          else fail(line.index, `Steps for "${heading}" must be "none" or a "- " list, one item per in-slide step: ${line.text}`);
          if (!steps[steps.length - 1]) fail(line.index, `empty step description for "${heading}"`);
        }
        if (!steps.length) fail(at("Steps"), `empty Steps for "${heading}" (omit the field, write "none", or list one "- " item per step)`);
      }
      slide.steps = steps;
    }
    if (fields.has("Reading")) {
      const source = join("Reading");
      if (source === "deck") slide.reading = source;
      else {
        let blocks;
        try {
          blocks = JSON.parse(source);
        } catch {
          fail(at("Reading"), `Reading for "${heading}" must be "deck" or a JSON array of reading blocks`);
        }
        if (!Array.isArray(blocks) || !blocks.length || !blocks.every(readingBlock)) {
          fail(at("Reading"), `invalid Reading blocks for "${heading}" (expected non-empty text, code, or a captioned table with matching columns and rows)`);
        }
        slide.reading = blocks;
      }
    }
    const learning = fields.get("Learning");
    if (learning) slide.learning = parseLearning(learning, fail, heading);
    const visual = fields.get("Visualization");
    if (visual) slide.visualization = parseVisualization(visual.lines, { fail, heading, index: visual.index });
    if (fields.has("Preview")) {
      let preview;
      try { preview = JSON.parse(join("Preview")); }
      catch { fail(at("Preview"), `Preview for "${heading}" must be a JSON object`); }
      if (!preview || Array.isArray(preview) || typeof preview !== "object" || !Object.keys(preview).length ||
          !Object.entries(preview).every(([key, value]) => typeof value === "string" && value.trim() &&
            (key === "headline" ? value.length <= 64 : key === "caption" ? value.length <= 96 :
                key === "motif" && ["burst", "split", "path", "code", "orbit", "branch", "wave"].includes(value))))
        fail(at("Preview"), `invalid Preview for "${heading}": use headline (64 characters), caption (96) or motif (burst, split, path, code, orbit, branch, wave)`);
      slide.preview = preview;
    }
    const bibliography = fields.get("Bibliography");
    if (bibliography) parseBibliography(bibliography, slide, fail);
    const manifest = fields.get("Evidence");
    if (manifest) slide.evidence = parseEvidence(manifest.lines, { fail, heading, index: manifest.index });
    const stored = fields.get("Rank");
    if (stored) slide.rank = parseRank(stored.lines, { fail, heading, index: stored.index });
    slides.push(slide);
  }
  if (fragment) return slides;
  const competencies = new Set(slides.flatMap(slide => [...(slide.learning?.teaches || []), ...(slide.learning?.assesses || [])]));
  for (const block of blocks) {
    const learning = block.fields.get("Learning");
    if (!learning) continue;
    let requires = false;
    for (const line of learning.lines) {
      if (/^[a-z]+:/.test(line.text)) requires = line.text.startsWith("requires:");
      else if (requires) {
        const id = line.text.trim().slice(2);
        if (!competencies.has(id)) fail(line.index, `unknown competency "${id}" in Learning requires for "${block.heading}"`);
      }
    }
  }
  return slides;
}

const LEARNING_ENUMS = {
  kind: ["information", "demonstration", "quiz", "exercise", "simulation", "discussion", "classroom-activity", "reflection"],
  requirement: ["optional", "recommended", "required"],
  completion: ["viewed", "acknowledged", "attempted", "passed", "facilitator-approved"],
};
const LEARNING_LISTS = ["teaches", "assesses", "requires"];

function parseLearning(field, fail, heading) {
  if (!field.lines.length) fail(field.index, `empty Learning for "${heading}"`);
  const result = {};
  let list;
  for (const line of field.lines) {
    const item = /^  - ([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(line.text);
    if (item && list) {
      if (result[list].includes(item[1])) fail(line.index, `duplicate competency "${item[1]}" in Learning ${list} for "${heading}"`);
      result[list].push(item[1]);
      continue;
    }
    const match = /^([a-z]+):(?: (.+))?$/.exec(line.text);
    if (!match) fail(line.index, `invalid Learning line for "${heading}": ${line.text}`);
    const [, key, value] = match;
    if (!Object.hasOwn(LEARNING_ENUMS, key) && !LEARNING_LISTS.includes(key)) fail(line.index, `unknown Learning key "${key}" for "${heading}"`);
    if (Object.hasOwn(result, key)) fail(line.index, `duplicate Learning key "${key}" for "${heading}"`);
    if (LEARNING_LISTS.includes(key)) {
      if (value) fail(line.index, `Learning ${key} for "${heading}" must be an indented list`);
      result[key] = [];
      list = key;
    } else {
      if (!LEARNING_ENUMS[key].includes(value)) fail(line.index, `invalid Learning ${key} "${value || ""}" for "${heading}" (expected ${LEARNING_ENUMS[key].join(", ")})`);
      result[key] = value;
      list = undefined;
    }
  }
  for (const key of LEARNING_LISTS) if (result[key] && !result[key].length) fail(field.index, `empty Learning ${key} for "${heading}"`);
  return result;
}

const nonempty = value => typeof value === "string" && !!value.trim();
function readingBlock(block) {
  if (!block || typeof block !== "object") return false;
  if (block.type === "text") return nonempty(block.text);
  if (block.type === "code") return nonempty(block.text) && (block.language == null || nonempty(block.language) && /^[a-z][a-z0-9_-]*$/i.test(block.language));
  return block.type === "table" && nonempty(block.caption) &&
    Array.isArray(block.columns) && block.columns.length > 0 && block.columns.every(nonempty) &&
    Array.isArray(block.rows) && block.rows.length > 0 &&
    block.rows.every(row => Array.isArray(row) && row.length === block.columns.length && row.every(cell => typeof cell === "string" || Number.isFinite(cell)));
}

const needsReading = slide => {
  const visual = slide.visualization;
  return ["data", "diagram", "code"].includes(visual?.["slide-type"]) ||
    visual?.animation?.some(id => !["none", "ambient"].includes(id));
};

/** Slides whose declared visualization needs more than the summary and has no reading equivalent declared. */
export const missingReading = slides => slides.filter(slide => !slide.reading && needsReading(slide));

const SLIDE_MARKER = "<!-- cracktro:slides -->";
const partPath = (file, id) => join(dirname(file), "slides", `${id}.md`);

function firstUnfenced(lines, matches) {
  let fenced = false;
  for (const [i, line] of lines.entries()) {
    if (FENCE.test(line)) fenced = !fenced;
    else if (!fenced && matches(line)) return i;
  }
  return lines.length;
}

function slideIndex(file, text) {
  if (!text.includes(SLIDE_MARKER)) return;
  const lines = text.split(/\r?\n/);
  const marker = firstUnfenced(lines, line => line === SLIDE_MARKER);
  if (marker === lines.length) return;
  if (firstUnfenced(lines, line => line.startsWith("### ")) < marker)
    throw new Error(`${file}: cannot mix inline slides and a slide index`);
  const preamble = text.split(/(?<=\n)/, marker).join("");
  const ids = new Set();
  for (const line of lines.slice(marker + 1)) {
    if (!line.trim()) continue;
    const id = /^- \[([a-z0-9-]+)\]\(slides\/\1\.md\)$/.exec(line)?.[1];
    if (!id || !ID.test(id) || ids.has(id)) throw new Error(`${file}: invalid or duplicate slide link: ${line}`);
    ids.add(id);
  }
  if (!ids.size) throw new Error(`${file}: empty slide index`);
  return { preamble, ids };
}

export function slideSourceFiles(file) {
  const index = slideIndex(file, readFileSync(file, "utf8"));
  return index ? [file, ...Array.from(index.ids, id => partPath(file, id))] : [file];
}

function readPart(file, id) {
  const path = partPath(file, id);
  if (!lstatSync(dirname(path)).isDirectory() || !lstatSync(path).isFile())
    throw new Error(`${path}: expected a regular slide file, no symbolic links`);
  const text = readFileSync(path, "utf8");
  // Check section boundaries here, but resolve Learning prerequisites across the whole deck.
  if (parseSlide(text.split(/\r?\n/, 1)[0])?.[1] !== id || text.includes("\n### "))
    throw new Error(`${path}: expected exactly one slide starting with the heading for #${id}`);
  return text;
}

/** Expand an ordered index for consumers that edit the canonical Markdown as a whole. */
export function readSlidesMarkdown(file) {
  return readDocument(file).markdown;
}

/** Validate script order at the original source locations, before registry integration. */
export function readSlideOrder(file) {
  const { markdown, parts } = readDocument(file);
  return markdown.trim() ? parseDocument(markdown, file, parts).map(slide => slide.id) : [];
}

function readDocument(file) {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  const text = readFileSync(path, "utf8");
  const index = slideIndex(path, text);
  if (!index) return { markdown: text, parts: [], index };
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  let result = index.preamble;
  const parts = [];
  let start = result.split("\n").length - 1;
  for (const id of index.ids) {
    if (result && !result.endsWith("\n")) {
      result += eol;
      start++;
    }
    const body = readPart(path, id);
    parts.push({ start, path: partPath(path, id), body });
    result += body;
    start += body.split("\n").length - 1;
  }
  return { markdown: result, parts, index };
}

/** Seed a fresh index without replacing an existing deck or slide file. */
export function createSlidesFile(file, markdown) {
  if (lstatSync(file, { throwIfNoEntry: false })) throw new Error(`Refusing to overwrite ${file}`);
  writeParts(file, markdown);
}

/** Convert once, validating the existing files on subsequent runs. */
export function splitSlidesFile(file) {
  const original = readFileSync(file, "utf8");
  const index = slideIndex(file, original);
  if (index) {
    loadSlides(file);
    return;
  }
  writeParts(file, original);
}

/** Preserve the existing storage format when editing a deck. */
export function writeSlidesMarkdown(file, text, original) {
  const { markdown, index, parts } = readDocument(file);
  if (markdown !== original) throw new Error(`${file}: slide sources changed; reload before saving`);
  if (!index) return writeFileSync(file, text);
  writeParts(file, text, index, new Map(parts.map(part => [part.path, part.body])));
}

function writeParts(file, text, index, previous = new Map()) {
  const slides = parseSlides(text, file);
  const starts = [0, ...Array.from(text.matchAll(/\n/g), match => match.index + 1)];
  const offsets = slides.map(slide => starts[slide.line - 1]);
  const preamble = text.slice(0, offsets[0]);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const ids = slides.map(slide => slide.id);
  const dir = join(dirname(file), "slides");
  mkdirSync(dir, { recursive: true });
  if (!lstatSync(dir).isDirectory()) throw new Error(`${dir}: expected a directory, no symbolic links`);
  const changes = [];
  for (const [i, { id }] of slides.entries()) {
    const path = partPath(file, id);
    const body = text.slice(offsets[i], offsets[i + 1]);
    const exists = previous.has(path);
    if (exists && previous.get(path).trimEnd() === body.trimEnd()) continue;
    if (!exists && lstatSync(path, { throwIfNoEntry: false })) throw new Error(`Refusing to overwrite ${path}`);
    changes.push({ path, body, exists });
  }
  const created = [];
  try {
    for (const { path, body, exists } of changes) {
      writeFileSync(path, body, { flag: exists ? "w" : "wx" });
      if (!exists) created.push(path);
    }
    if (!index || preamble !== index.preamble || [...index.ids].join("\n") !== ids.join("\n")) {
      const links = ids.map(id => `- [${id}](slides/${id}.md)`);
      const manifest = preamble + [SLIDE_MARKER, ...links, ""].join(eol);
      const temp = `${file}.${process.pid}.tmp`;
      writeFileSync(temp, manifest, { flag: "wx" });
      created.push(temp);
      renameSync(temp, file);
    }
  } catch (error) {
    for (const path of created) unlinkSync(path);
    throw error;
  }
}

/**
 * Reads and parses the canonical slide list (fresh on every call); defaults to the deck layout's `slides`.
 * @param {URL | string} [file]
 */
export function loadSlides(file = loadLayout().slides) {
  const { markdown, parts } = readDocument(file);
  return resolveBibliography(parseDocument(markdown, file instanceof URL ? file.pathname : file, parts), file);
}

/**
 * schema.org `hasPart` entries: one per slide, in order, linking to its stable `#id` hash. `keywords` is the
 * comma-separated schema.org text form; the deck's slide search reads it too.
 * @param {Slide[]} slides
 * @param {string} pageUrl
 */
export function slideParts(slides, pageUrl) {
  return slides.map((slide, i) => ({
    "@type": "CreativeWork",
    position: i + 1,
    name: slide.heading,
    description: slide.summary.replace(/^Band header \([^)]*\):\s*/, ""),
    keywords: slide.keywords.join(", "),
    ...(slide.bibliography ? { citation: Array.from(new Map(slide.bibliography.map(({ ref, record }) => [ref, {
      "@type": "CreativeWork", identifier: record?.DOI || ref, name: record?.title, url: record?.URL || (record?.DOI ? `https://doi.org/${record.DOI}` : undefined),
    }])).values()) } : {}),
    url: `${pageUrl}#${slide.id}`,
  }));
}

/**
 * JSON for an inline `<script type="application/ld+json">`: escapes characters that could close the script or break lines.
 * @param {unknown} value
 */
export function serializeJsonLd(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

// The talk page's agent guide comment holds the generated slide index between these marker lines.
const INDEX = /(^[ \t]*@slide-index-begin[^\n]*\n)([\s\S]*?)(^[ \t]*@slide-index-end\b)/gm;

/**
 * Comment-safe text: no `<`, `>` or `--`, so nothing can close the comment, open markup or form a script tag.
 * @param {string} text
 */
const commentText = text => text.replace(/</g, "\u2039").replace(/>/g, "\u203a").replace(/-{2,}/g, "\u2013");

/**
 * Plain-text slide index for the page's agent guide comment: one `#<id>  <heading>` line per slide, in deck
 * order; band header slides are marked `[band: <name>]` and slides with Visualization metadata `[viz: …]`.
 * @param {Slide[]} slides
 * @param {string} [indent]
 */
export function renderSlideIndex(slides, indent = "") {
  return slides
    .map((slide, i) => {
      const band = /^Band header \(([^)]*)\):/.exec(slide.summary)?.[1];
      const viz = slide.visualization ? `  [${commentText(visualTag(slide.visualization))}]` : "";
      const refs = slide.bibliography?.map(entry => `${entry.ref} (${entry.role})`).join(", ");
      return `${indent}${String(i + 1).padStart(3, " ")}. #${slide.id}  ${commentText(slide.heading)}${band ? `  [band: ${commentText(band)}]` : ""}${viz}${refs ? `  [references: ${commentText(refs)}]` : ""}\n`;
    })
    .join("");
}

const SHORTLINK = /<link\b(?=[^>]*\brel=["']?shortlink\b)[^>]*>/gi;

/**
 * Checks an optional short link: an absolute HTTP(S) URL without credentials, whitespace or a fragment.
 * @param {string} [shortUrl]
 */
export function shortLink(shortUrl) {
  if (!shortUrl) return "";
  let url;
  try {
    url = new URL(shortUrl);
  } catch {
    url = undefined;
  }
  if (!url || !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.hash || /[\x00-\x20\x7f\\]/.test(shortUrl)) {
    throw new Error(`short-url "${shortUrl}" must be an absolute HTTP(S) URL without credentials, whitespace, or a fragment`);
  }
  return url.href;
}

const attr = value => value.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * Sets the page's `<link rel="shortlink">`: replaces existing ones, or adds one after the canonical link (else before
 * `</head>`). Idempotent.
 * @param {string} html
 * @param {string} shortUrl
 */
function setShortLink(html, shortUrl) {
  const tag = `<link rel="shortlink" href="${attr(shortUrl)}">`;
  let first = true;
  const replaced = html.replace(SHORTLINK, () => (first ? ((first = false), tag) : ""));
  if (!first) return replaced;
  const canonical = /^([ \t]*)<link\b(?=[^>]*\brel=["']?canonical\b)[^>]*>[ \t]*(\r?\n)?/im.exec(html);
  const eol = canonical?.[2] ?? /\r?\n/.exec(html)?.[0] ?? "\n";
  if (canonical) {
    const at = canonical.index + canonical[0].length;
    return `${html.slice(0, at)}${canonical[2] ? "" : eol}${canonical[1]}${tag}${eol}${html.slice(at)}`;
  }
  const head = /^([ \t]*)<\/head\s*>/im.exec(html);
  if (!head) throw new Error("talk page needs a </head> to add its short link");
  return `${html.slice(0, head.index)}${head[1]}  ${tag}${eol}${html.slice(head.index)}`;
}

const JSON_LD = /(<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script\s*>)/gi;

export function presentationMetadata(html) {
  const blocks = [];
  for (const block of html.matchAll(JSON_LD)) {
    let data;
    try {
      data = JSON.parse(block[2]);
    } catch (error) {
      throw new Error(`talk page JSON-LD is not valid JSON: ${/** @type {Error} */ error.message}`);
    }
    if (data?.["@type"] === "PresentationDigitalDocument") blocks.push({ block, data });
  }
  if (blocks.length !== 1) throw new Error(`talk page must have exactly one PresentationDigitalDocument JSON-LD block, found ${blocks.length}`);
  return blocks[0];
}

// Workspace starters leave the deployment URL blank until Pages supplies its base.
export function bindPageUrl(html, pageUrl) {
  const { block, data } = presentationMetadata(html);
  if (data.url !== "") return html;
  data.url = pageUrl;
  const canonical = /rel=["']canonical["']/i.test(html) ? "" : `<link rel="canonical" href="${attr(pageUrl)}">\n    `;
  return html.replace(block[0], () => canonical + block[1] + serializeJsonLd(data) + block[3]);
}

export function syncPageUrl(html, pageUrl) {
  const { block, data } = presentationMetadata(html);
  if (data.url === pageUrl) return html;
  data.url = pageUrl;
  return html.replace(block[0], () => block[1] + serializeJsonLd(data) + block[3]);
}

/**
 * Sets `hasPart` on the page's single PresentationDigitalDocument JSON-LD block and fills the agent guide's slide
 * index between its `@slide-index-begin`/`@slide-index-end` lines. With a short link, also adds it to JSON-LD `sameAs`
 * and sets `<link rel="shortlink">`. Every other field and every other byte are preserved; running it again on its own
 * output is a no-op.
 * @param {string} html
 * @param {Slide[]} slides
 * @param {string} pageUrl absolute talk URL, which must equal the JSON-LD `url`
 * @param {string} [shortUrl] optional external short link: added to JSON-LD `sameAs` and as `<link rel="shortlink">`
 */
export function injectSlideMetadata(html, slides, pageUrl, shortUrl = "") {
  const short = shortLink(shortUrl);
  const { block, data } = presentationMetadata(html);
  if (data.url !== pageUrl) throw new Error(`talk page JSON-LD url "${data.url}" does not match "${pageUrl}"`);
  data.hasPart = slideParts(slides, pageUrl);
  if (short) {
    const same = data.sameAs === undefined ? [] : Array.isArray(data.sameAs) ? data.sameAs : [data.sameAs];
    if (!same.includes(short)) data.sameAs = same.length ? [...same, short] : short;
  }
  const start = /** @type {number} */ block.index;
  let out = html.slice(0, start) + block[1] + serializeJsonLd(data) + block[3] + html.slice(start + block[0].length);
  if (short) out = setShortLink(out, short);
  const markers = [...out.matchAll(INDEX)];
  if (markers.length !== 1) throw new Error(`talk page must have exactly one @slide-index-begin/@slide-index-end pair, found ${markers.length}`);
  const [marker] = markers;
  const indent = /^[ \t]*/.exec(marker[1])?.[0] ?? "";
  const at = /** @type {number} */ marker.index + marker[1].length;
  return out.slice(0, at) + renderSlideIndex(slides, indent) + out.slice(at + marker[2].length);
}

export function noScriptLanding(escapedTitle) {
  return `<noscript>
      <main style="position:fixed; inset:0; overflow:auto; display:grid; color-scheme:light dark; background:Canvas; color:CanvasText; font:1.125rem/1.6 system-ui,sans-serif">
        <div style="margin:auto; padding:clamp(1rem,6vw,4rem); max-width:44rem; min-width:0; overflow-wrap:anywhere">
          <h1 style="margin:0; font-size:clamp(2rem,6vw,4rem); line-height:1.1">${escapedTitle}</h1>
          <p>Enable JavaScript and reload this page to view the interactive presentation.</p>
          <!-- cracktro-pdf -->
        </div>
      </main>
    </noscript>`;
}

// Only upgrade the original scaffold notice and manage our own PDF slot.
export function syncNoScript(html, dir) {
  const notice = "<noscript>This interactive talk requires JavaScript.</noscript>";
  const page = html.replace(notice, () => noScriptLanding(html.match(/<title>([^<]+)<\/title>/i)?.[1] || "Presentation"));
  const slot = "<!-- cracktro-pdf -->";
  if (!page.includes(slot)) return page;
  const link = '<a href="./slides.pdf" type="application/pdf">View slides (PDF)</a>';
  const pdf = lstatSync(join(dir, "slides.pdf"), { throwIfNoEntry: false });
  return page.replace(slot + link, slot).replace(slot, pdf?.isFile() ? slot + link : slot);
}

/**
 * The deck's `captions.js`: `window.CracktroCaptions` contains caption turns and reading metadata by slide id.
 * Generated by the docs build and dev server; JSON escaping keeps it a single, inert script statement.
 * @param {Slide[]} slides
 */
export function renderCaptions(slides) {
  return `// Generated from the deck layout's slides.md by the docs build; do not edit.\nwindow.CracktroCaptions = ${serializeJsonLd(captionsData(slides))};\n`;
}

/** @param {Slide[]} slides */
export function captionsData(slides) {
  const scripts = Object.fromEntries(slides.map(slide => [slide.id, slide.captions]));
  const steps = Object.fromEntries(slides.filter(slide => slide.steps?.length).map(slide => [slide.id, slide.steps]));
  return { scripts, ...(Object.keys(steps).length ? { steps } : {}), reading: readingData(slides) };
}

/** @param {Slide} slide */
function panelPreview(slide) {
  const visual = slide.visualization;
  const type = visual?.["slide-type"];
  const intents = visual?.["analytical-intent"] ?? [];
  const patterns = visual?.["narrative-pattern"] ?? [];
  const comparison = intents.includes("comparison") || patterns.includes("contrast");
  const establishing = type === "title" || type === "header" || patterns.includes("overview-to-detail");
  const interactive = ["quiz", "exercise", "classroom-activity"].includes(slide.learning?.kind) ||
    visual?.techniques?.some(t => t.includes("simulation")) || visual?.devices?.includes("predict-reveal");
  const motif = slide.preview?.motif ?? (comparison ? "split" : type === "code" ? "code" :
    intents[0] === "hierarchy" ? "branch" : intents[0] === "temporal" ? "wave" :
    intents.includes("flow") || patterns.includes("journey") ? "path" :
    interactive || type === "diagram" || type === "data" ? "orbit" : "burst");
  return {
    motif, ...slide.preview,
    ...(establishing && { establishing: true }), ...(interactive && { interactive: true }),
    ...((type === "data" || type === "code" || slide.summary.length > 420) && { dense: true }),
  };
}

/** @param {Slide[]} slides */
export function readingData(slides, includeCaptions = false) {
  for (const slide of slides) for (const entry of slide.bibliography || []) {
    if (!entry.record || entry.record.id !== entry.ref)
      throw new Error(`#${slide.id}: unresolved citation ${entry.ref}; use loadSlides() before publishing`);
  }
  return Object.fromEntries(slides.map(slide => [slide.id, {
    heading: slide.heading,
    summary: slide.summary.replace(/^Band header \([^)]*\):\s*/, ""),
    preview: panelPreview(slide),
    ...(slide.search ? { search: slide.search } : {}),
    ...(Array.isArray(slide.reading) ? { blocks: slide.reading } : {}),
    ...(slide.learning ? { learning: slide.learning } : {}),
    ...(slide.bibliography ? {
      bibliography: slide.bibliography,
      bibliographyBibtex: bibliographyBibtex(slide),
    } : {}),
    ...(slide.bibliographyIndex ? { bibliographyIndex: true } : {}),
    ...(slide.reading === "deck" || needsReading(slide) ? { needsDetail: true } : {}),
    ...(includeCaptions ? { captions: slide.captions } : {}),
    ...(includeCaptions && slide.steps?.length ? { steps: slide.steps } : {}),
  }]));
}

/** Standalone reading metadata for static decks without the docs integration. @param {Slide[]} slides */
export function renderReading(slides) {
  return `// Generated from slides.md by scaffold.mjs; do not edit.\nwindow.CracktroReading = ${serializeJsonLd(readingData(slides, true))};\n`;
}

/**
 * The voice track's sync key for a slide's caption turns: FNV-1a 32-bit over the UTF-16 code units of the turns
 * joined by "\n", as 8 hex digits. runtime.js computes the same key and plays a recorded segment only when they match.
 * @param {string[]} captions
 */
export function captionHash(captions) {
  const text = captions.join("\n");
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}
