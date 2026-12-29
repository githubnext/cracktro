#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "./is-main.mjs";
import { findLayoutRoot, loadLayout } from "./build/layout.js";
import { loadSlides, renderReading } from "./build/slides.js";
import { inspectBands } from "./build/deck.js";
import {
  aggregateBibliography, checkBibliography, checkBibliographyExports, loadRegistry, normalizeRecord, registryDirectory, validateRecords,
} from "./build/bibliography.js";
import { acquire, matchesSource } from "./bibliography/acquire.mjs";
import { bibtex, parseBibtex } from "./build/bibtex.js";

const help = `Usage: node bibliography.mjs [--slides FILE] COMMAND
  add SOURCE [--id ID]     Fetch DOI, ISBN, versioned arXiv, github:owner/repo@SHA or HTTPS metadata
  import FILE [--format csl-json|bibtex]  Import a CSL object/array or BibTeX offline
  list                     List all registered CSL records as JSON
  usages ID                Show citing slide ids as JSON
  check [--captions FILE] [--published DIR]  Validate references, captions and published exports
  export [--slide ID] [--format csl-json|bibtex|reading] [--output FILE]
                           Export cited records only, in citation order
  refresh ID [--apply]     Preview metadata changes; apply the reviewed snapshot offline
Only add and refresh previews use the network. Review metadata before publishing.`;

const json = value => `${JSON.stringify(value, null, 2)}\n`;
const hash = value => createHash("sha256").update(value).digest("hex");
const filename = id => `${encodeURIComponent(id)}.json`;

export function provenanceDirectory(file) {
  const dir = registryDirectory(file);
  const root = findLayoutRoot(dirname(dir));
  return root ? join(root, ".github", "cracktro-provenance", hash(relative(root, dir).split(sep).join("/")).slice(0, 16))
    : `${dir}-provenance`;
}

function write(path, data) {
  const next = `${path}.${process.pid}.new`;
  writeFileSync(next, json(data), { flag: "wx", mode: 0o600 });
  try { renameSync(next, path); }
  finally { rmSync(next, { force: true }); }
}

function insert(file, records, source) {
  const dir = registryDirectory(file);
  const registry = validateRecords([...loadRegistry(file).values(), ...records]);
  const metadata = provenanceDirectory(file);
  for (const { id } of records) {
    if (existsSync(join(dir, filename(id)))) throw new Error(`reference file already exists for ${id}`);
  }
  mkdirSync(dir, { recursive: true });
  mkdirSync(metadata, { recursive: true });
  for (const { id } of records) {
    const record = registry.get(id);
    writeFileSync(join(dir, filename(id)), json(record), { flag: "wx" });
    write(join(metadata, filename(id)), { id, source, retrieved: new Date().toISOString(), digest: hash(json(record)) });
  }
  return `Added ${records.length} reference(s): ${records.map(record => record.id).join(", ")}\n`;
}

async function refresh(file, id, apply, get) {
  const registry = loadRegistry(file);
  const before = registry.get(id);
  if (!before) throw new Error("unknown reference id");
  const path = join(registryDirectory(file), filename(id));
  const metadata = join(provenanceDirectory(file), filename(id));
  if (!existsSync(metadata) || !existsSync(path)) throw new Error("refresh needs an acquired, individually stored reference");
  const original = JSON.parse(readFileSync(metadata, "utf8"));
  if (original.id !== id || !matchesSource(original.source, before)) throw new Error("no matching refreshable acquisition source");
  const pending = `${metadata}.review`;
  if (apply) {
    if (!existsSync(pending)) throw new Error("preview refresh first");
    const review = JSON.parse(readFileSync(pending, "utf8"));
    if (review.base !== hash(json(before)) || review.record.id !== id || review.source !== original.source ||
        JSON.parse(readFileSync(path, "utf8")).id !== id) throw new Error("reference changed; preview again");
    registry.set(id, review.record);
    const record = validateRecords([...registry.values()]).get(id);
    if (!matchesSource(original.source, record)) throw new Error("reviewed record does not match the pinned source");
    write(path, record);
    write(metadata, { id, source: review.source, retrieved: review.retrieved, digest: hash(json(record)) });
    rmSync(pending);
    return `Updated ${id}\n`;
  }
  rmSync(pending, { force: true });
  const { source, record } = await acquire(original.source, get);
  const after = normalizeRecord({ ...record, id });
  registry.set(id, after);
  validateRecords([...registry.values()]);
  if (json(before) === json(after)) return `No changes for ${id}\n`;
  write(pending, { base: hash(json(before)), record: after, source, retrieved: new Date().toISOString() });
  return `${json({ before, after })}Review changes, then run refresh ${id} --apply\n`;
}

export async function run(args, get) {
  const string = { type: "string" }, bool = { type: "boolean" };
  const { positionals: [command, input, ...extra], values } = parseArgs({
    args, allowPositionals: true,
    options: { slides: string, id: string, apply: bool, slide: string, format: string, output: string, captions: string, published: string, help: bool },
  });
  if (values.help) return `${help}\n`;
  const commands = new Map([
    ["check", ["captions", "published"]], ["export", ["format", "slide", "output"]],
    ["add", ["id"]], ["refresh", ["apply"]], ["import", ["format"]], ["list", []], ["usages", []],
  ]);
  if (!commands.has(command) || extra.length || Boolean(input) !== ["add", "import", "refresh", "usages"].includes(command) ||
      Object.keys(values).some(key => key !== "slides" && !commands.get(command).includes(key))) throw new Error(help);
  if (values.format !== undefined && !["csl-json", "bibtex"].includes(values.format) && !(command === "export" && values.format === "reading"))
    throw new Error("expected --format csl-json or bibtex, or reading for export");
  const layout = values.slides ? null : loadLayout();
  const file = layout?.slides ?? resolve(values.slides);
  if (command === "import") {
    const format = values.format ?? (/\.(?:bib|bibtex)$/i.test(input) ? "bibtex" : "csl-json");
    const text = readFileSync(input, "utf8");
    const data = format === "bibtex" ? parseBibtex(text) : JSON.parse(text);
    return insert(file, Array.isArray(data) ? data : [data], "import");
  }
  if (command === "add") {
    const { source, record } = await acquire(input, get);
    const id = values.id ?? `ref-${hash(source).slice(0, 12)}`;
    return insert(file, [{ ...record, id }], source);
  }
  if (command === "refresh") return refresh(file, input, values.apply, get);
  const registry = loadRegistry(file);
  if (command === "list") return json([...registry.values()]);
  const slides = loadSlides(file);
  if (command === "usages") {
    if (!registry.has(input)) throw new Error("unknown reference id");
    return json(slides.filter(slide => slide.bibliography?.some(entry => entry.ref === input)).map(slide => slide.id));
  }
  if (command === "check") {
    const deck = layout?.deck ?? dirname(file);
    const dir = values.published ?? deck;
    const index = join(dir, "index.html");
    const legacy = existsSync(index) && readFileSync(index, "utf8").includes('src="./reading.js"');
    const data = join(dir, legacy ? "reading.json" : "captions.json");
    const captions = values.captions ?? (existsSync(data) ? data : join(dir, legacy ? "reading.js" : "captions.js"));
    if (values.published || values.captions || existsSync(captions)) checkBibliography(slides, readFileSync(captions, "utf8"));
    if (values.published) checkBibliographyExports(dir, aggregateBibliography(slides, inspectBands(deck, slides).order));
    return `Checked ${registry.size} reference(s) and ${slides.length} slide(s)\n`;
  }
  const selected = values.slide ? slides.filter(slide => slide.id === values.slide) : slides;
  if (!selected.length) throw new Error("unknown slide");
  const { records } = aggregateBibliography(selected);
  const format = values.format ?? "csl-json";
  const text = format === "reading" ? renderReading(selected) : format === "bibtex" ? bibtex(records) : json(records);
  if (!values.output) return text;
  writeFileSync(values.output, text);
  return "";
}

if (isMain(import.meta.url)) {
  try { process.stdout.write(await run(process.argv.slice(2))); }
  catch (error) {
    console.error(`bibliography: ${error.message}`);
    process.exitCode = 1;
  }
}
