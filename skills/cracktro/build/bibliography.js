// Public CSL-JSON profile. Resolution here is always local, including in dev middleware.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { bibtex } from "./bibtex.js";

const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const ROLES = new Set(["supporting", "methodology", "data-source", "design-inspiration", "implementation", "counterpoint", "further-reading", "attribution"]);
const TYPES = new Set(`article article-journal article-magazine article-newspaper book chapter classic collection dataset document
  entry entry-dictionary entry-encyclopedia event figure graphic interview manuscript map motion_picture paper-conference patent
  periodical post post-weblog report review review-book software speech standard thesis webpage`.split(/\s+/));
const FIELDS = new Set(`id type title author editor issued accessed publisher publisher-place container-title collection-title
  DOI URL ISBN ISSN PMID PMCID version number volume issue page genre archive archive_location language edition`.split(/\s+/));
const NUMERIC = new Set(["edition", "version", "number", "volume", "issue", "page"]);
const object = value => value && typeof value === "object" && !Array.isArray(value);

export function isPublicText(value) {
  return typeof value === "string" && !!value.trim() && !/[\x00-\x1f\x7f]|(?:github_pat_|gh[pousr]_)\w{12,}|(?:^|[^\w.+-])[\w.+-]+@[\w.-]+\.\w|\b(?:confidential|private|internal.only)\s*:|\b(?:file|javascript|data):\/\/|(?:password|secret|token)\s*=/i.test(value);
}

function publicText(value, key) {
  if (!isPublicText(value)) throw new Error(`invalid or sensitive bibliography ${key}`);
  if (key !== "URL") for (const [url] of value.matchAll(/https?:\/\/[^\s]+/gi)) publicURL(url);
  return value.trim();
}

function publicURL(value) {
  const url = new URL(value);
  if (!/^https?:\/\/[^/]/i.test(value) || /[\s\\]/.test(value) || url.username || url.password ||
      !url.hostname.includes(".") || /(?:^|\.)(?:localhost|local|internal|lan|corp|home|onion)\.?$|^\d+\.\d+\.\d+\.\d+\.?$/i.test(url.hostname) ||
      [...url.searchParams.keys()].some(key => /auth|token|secret|pass|key|signature|^sig$|credential/i.test(key)))
    throw new Error("expected a public source URL without credentials");
  return url.href;
}

function names(value, key) {
  if (!Array.isArray(value) || !value.length) throw new Error(`invalid ${key}`);
  return value.map(name => {
    if (!object(name) || Object.keys(name).some(k => !["literal", "given", "family", "suffix", "non-dropping-particle", "dropping-particle"].includes(k)) ||
        ("literal" in name ? Object.keys(name).length !== 1 : !name.family)) throw new Error(`invalid ${key} name`);
    return Object.fromEntries(Object.keys(name).sort().map(k => [k, publicText(name[k], key)]));
  });
}

function date(value, key) {
  const parts = value?.["date-parts"];
  if (!object(value) || Object.keys(value).length !== 1 || !Array.isArray(parts) || !parts.length || parts.length > 2)
    throw new Error(`invalid ${key} date-parts`);
  for (const part of parts) {
    if (!Array.isArray(part) || !part.length || part.length > 3 || !part.every(Number.isInteger)) throw new Error(`invalid ${key} date`);
    const [year, month = 1, day = 1] = part;
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate())
      throw new Error(`invalid ${key} date`);
  }
  return value;
}

function isbn(value) {
  const code = value.replace(/[\s-]/g, "").toUpperCase();
  const valid = /^\d{9}[\dX]$/.test(code) || /^(978|979)\d{10}$/.test(code);
  const sum = [...code].reduce((sum, ch, i) => sum + (ch === "X" ? 10 : Number(ch)) * (code.length === 10 ? 10 - i : i % 2 ? 3 : 1), 0);
  if (!valid || sum % (code.length === 10 ? 11 : 10)) throw new Error("invalid ISBN");
  return code;
}

export function normalizeRecord(input) {
  if (!object(input) || typeof input.id !== "string" || !ID.test(input.id) || !TYPES.has(input.type) || !input.title)
    throw new Error("expected a CSL record with stable id, supported type and title");
  const record = {};
  for (const key of Object.keys(input).sort()) {
    if (!FIELDS.has(key)) throw new Error(`${input.id}: unsupported or non-public CSL field ${key}`);
    const value = input[key];
    if (key === "author" || key === "editor") record[key] = names(value, key);
    else if (key === "issued" || key === "accessed") record[key] = date(value, key);
    else if (NUMERIC.has(key) && Number.isFinite(value)) record[key] = String(value);
    else record[key] = publicText(value, key);
  }
  if (record.URL) record.URL = publicURL(record.URL);
  const preprint = record.URL?.match(/^https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/((?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?)(?:\.pdf)?(?:[?#].*)?$/i)?.[1];
  if (preprint && !record.archive && !record.archive_location) {
    record.archive = "arXiv";
    record.archive_location = preprint;
  }
  const doiLink = record.URL?.match(/^https?:\/\/(?:dx\.)?doi\.org\/([^?#]+)/i)?.[1];
  if (record.DOI || doiLink) {
    const linked = doiLink && decodeURIComponent(doiLink).toLowerCase();
    record.DOI = (record.DOI || linked).replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, "").toLowerCase();
    if (!/^10\.\d{4,9}\/[^\s<>?#]+$/.test(record.DOI) || (linked && linked !== record.DOI)) throw new Error(`${record.id}: invalid or conflicting DOI`);
  }
  if (record.ISBN) record.ISBN = isbn(record.ISBN);
  if ((record.PMID && !/^[1-9]\d*$/.test(record.PMID)) || (record.PMCID && !/^PMC[1-9]\d*$/.test(record.PMCID)))
    throw new Error(`${record.id}: invalid PubMed identifier`);
  if (/^arxiv$/i.test(record.archive)) {
    record.archive = "arXiv";
    record.archive_location = record.archive_location?.replace(/^arxiv:\s*/i, "");
    if (!/^(?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v[1-9]\d*)?$/i.test(record.archive_location)) throw new Error(`${record.id}: invalid arXiv ID`);
    if (preprint && preprint !== record.archive_location) throw new Error(`${record.id}: conflicting arXiv ID`);
  }
  if (/^(git|github)$/i.test(record.archive) && record.archive_location) {
    if (!/^[a-f\d]{40}(?:[a-f\d]{24})?$/i.test(record.archive_location)) throw new Error(`${record.id}: expected a full commit SHA`);
    record.archive_location = record.archive_location.toLowerCase();
    const commit = record.URL?.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:tree|blob|commit)\/([a-f\d]{40})(?:[/?#]|$)/i)?.[1];
    if (commit && commit.toLowerCase() !== record.archive_location) throw new Error(`${record.id}: conflicting commit SHA`);
  }
  if (!(record.URL || record.DOI || record.ISBN || record.PMID || record.PMCID || record.archive_location || (record.issued && (record.author || record.editor || record.publisher))))
    throw new Error(`${record.id}: incomplete reference; supply an identifier, source URL or dated publication credit`);
  return record;
}

export function validateRecords(records) {
  const registry = new Map(), seen = new Map();
  for (const input of records) {
    const record = normalizeRecord(input);
    const { id, archive, archive_location: location, version } = record;
    for (const field of ["id", "DOI", "ISBN", "PMID", "PMCID", "URL", "archive_location"]) {
      if (!record[field]) continue;
      let key = record[field];
      if (field === "archive_location") key = `${archive}:${key}`.toLowerCase();
      if (field === "URL") key = `${key.replace(/\/$/, "")}:${version || ""}:${location || ""}`;
      if (field === "id") key = key.toLowerCase();
      const identity = `${field}:${key}`;
      if (seen.has(identity)) throw new Error(`duplicate or conflicting ${field}: ${id} and ${seen.get(identity)}`);
      seen.set(identity, id);
    }
    registry.set(id, record);
  }
  return registry;
}

export const registryDirectory = file => resolve(dirname(file instanceof URL ? fileURLToPath(file) : file), "references");

export function registryFiles(file) {
  const dir = registryDirectory(file);
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (!stat) return [];
  if (!stat.isDirectory()) throw new Error(`${dir}: expected a directory, no symbolic links`);
  return readdirSync(dir).filter(name => name.endsWith(".json")).sort().map(name => {
    const path = join(dir, name);
    if (!lstatSync(path).isFile()) throw new Error(`${path}: expected a regular reference file`);
    return path;
  });
}

export function loadRegistry(file) {
  return validateRecords(registryFiles(file).flatMap(path => {
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
      throw new Error(`${path}: ${error.message}`, { cause: error });
    }
  }));
}

const LOCATOR = /^(?:(?:pages?|pp?\.?|sections?|figures?|figs?\.?|tables?|chapters?|appendix|lines?|equations?|eqs?\.?|eqns?\.?)\s+|§\s*)\(?([1-9]\d*(?:\.\d+)*[a-z]?|[a-z]|[ivxlcdm]+)\)?(?:\s*[-–]\s*\(?([1-9]\d*(?:\.\d+)*[a-z]?|[a-z]|[ivxlcdm]+)\)?)?$/i;

/** One locator, or several narrowing it (`section 3, page 5, equations 7–9`); each part must be valid. */
export function validLocator(value) {
  if (value === "abstract") return true;
  const parts = value.replace(/^[\w.-]+, (?=lines? )/i, "").split(/\s*[,;]\s*/);
  return parts.every(part => {
    const range = LOCATOR.exec(part);
    return part === "abstract" || !!range && !(Number(range[1]) > Number(range[2]));
  });
}

export function parseBibliography(field, slide, fail) {
  if (field.lines.length === 1 && field.lines[0].text.trim() === "index") {
    slide.bibliographyIndex = true;
    return;
  }
  const entries = [];
  for (const { index, text } of field.lines) {
    const ref = /^- ref:\s+(\S+)\s*$/.exec(text)?.[1];
    if (ref && ID.test(ref)) {
      entries.push({ ref });
      continue;
    }
    const entry = entries.at(-1);
    const pair = /^  (role|note|locator|claim|step|element|evidence|measurement|display|chart):/.exec(text);
    const rest = pair && text.slice(pair[0].length);
    if (!entry || !pair || !/^\s/.test(rest) || !rest.trim() || Object.hasOwn(entry, pair[1])) fail(index, "expected - ref: id or a unique indented Bibliography field");
    const key = pair[1], value = rest.trim();
    if (key === "locator") {
      if (!validLocator(value))
        fail(index, `invalid source locator for #${slide.id}, ref ${entry.ref}: use a structured position or ascending range (e.g. page 2, pages 3-5, section 3.1, Figure 2a, Table IV); comma-separated parts may narrow it, and keep additional locations or prose in note:`);
    }
    if (key === "display" && !["inline", "footer", "historical"].includes(value)) fail(index, "expected inline, footer or historical");
    if (key === "step" && (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(+value) || +value > slide.steps?.length)) fail(index, "invalid citation step");
    if (["element", "measurement", "evidence", "chart"].includes(key) && !ID.test(value)) fail(index, `invalid citation ${key} id`);
    try {
      entry[key] = key === "step" ? Number(value) : publicText(value, key);
    } catch (error) {
      fail(index, error.message);
    }
  }
  if (!entries.length) fail(field.index, "empty Bibliography");
  const historical = entries.filter(entry => entry.display === "historical");
  if (new Set(historical.map(entry => entry.ref)).size !== historical.length)
    fail(field.index, "historical images must have distinct references");
  const targets = historical.map(entry => entry.element).filter(Boolean);
  if (new Set(targets).size !== targets.length)
    fail(field.index, "historical images must have distinct elements");
  for (const entry of entries) {
    if (!ROLES.has(entry.role)) fail(field.index, `${entry.ref}: missing or invalid bibliography role`);
    if (entry.display === "inline" && !entry.element) fail(field.index, "inline citation needs an element id");
    if (entry.chart && (!entry.locator || !entry.note || entry.display === "historical"))
      fail(field.index, "PDF chart needs a locator and rights note on a non-historical citation");
    if (entry.display === "historical" && (entry.role !== "attribution" || !entry.note || entry.step))
      fail(field.index, "historical image needs a slide-wide attribution and a rights note");
  }
  slide.bibliography = entries;
}

export function resolveBibliography(slides, file) {
  if (!slides.some(s => s.bibliography || s.bibliographyIndex)) return slides;
  const registry = loadRegistry(file);
  for (const slide of slides) for (const entry of slide.bibliography || []) {
    entry.record = registry.get(entry.ref);
    if (!entry.record) throw new Error(`${slide.sourceFile || file}:${slide.line}: #${slide.id}: unresolved citation ${entry.ref}`);
    if ((entry.chart || entry.display === "historical") && (!entry.record.author || !entry.record.URL))
      throw new Error(`#${slide.id}: ${entry.chart ? "PDF chart" : "historical image"} ${entry.ref} needs creator credit and a source URL`);
  }
  return slides;
}

export function aggregateBibliography(slides, order = []) {
  const groups = new Map(order.flatMap(({ band, slides }) => slides.map(id => [id, band])));
  const records = new Map(), bands = new Map(), usages = new Map();
  let current = "(unbanded)";
  for (const slide of slides) {
    current = groups.get(slide.id) ?? /^Band header \(([^)]*)\):/.exec(slide.summary)?.[1] ?? current;
    for (const { ref, record } of slide.bibliography || []) {
      if (!record || record.id !== ref || (records.has(ref) && !isDeepStrictEqual(records.get(ref), record))) throw new Error(`#${slide.id}: inconsistent citation ${ref}`);
      records.set(ref, record);
      if (!bands.has(current)) bands.set(current, new Set());
      bands.get(current).add(ref);
      if (!usages.has(ref)) usages.set(ref, new Set());
      usages.get(ref).add(slide.id);
    }
  }
  const lists = map => Object.fromEntries(Array.from(map, ([key, values]) => [key, [...values]]));
  return { records: [...records.values()], bands: lists(bands), usages: lists(usages) };
}

export function writeBibliography(dir, bibliography) {
  // A rebuild after the last citation was removed must not leave stale records.
  if (!bibliography.records.length && !existsSync(join(dir, "bibliography.csl.json"))) return;
  writeFileSync(join(dir, "bibliography.json"), JSON.stringify(bibliography, null, 2) + "\n");
  writeFileSync(join(dir, "bibliography.csl.json"), JSON.stringify(bibliography.records, null, 2) + "\n");
}

export function checkBibliographyExports(dir, expected) {
  for (const [name, data] of [["bibliography.json", expected], ["bibliography.csl.json", expected.records]]) {
    const file = join(dir, name);
    if (!existsSync(file) && !expected.records.length) continue;
    if (!existsSync(file) || !isDeepStrictEqual(JSON.parse(readFileSync(file, "utf8")), data))
      throw new Error(`${file}: missing or stale bibliography export`);
  }
}

export function bibliographyBibtex(slide) {
  return Object.fromEntries(slide.bibliography.map(({ ref, record }) => [ref, bibtex([record])]));
}

export function checkBibliography(slides, text) {
  const source = text.replace(/^(?:[ \t]*\/\/[^\n]*\n)*/, "").trim();
  const assignment = /^window\.(CracktroCaptions|CracktroReading)\s*=\s*/.exec(source);
  if (!assignment) throw new Error("expected generated reading or caption metadata");
  const value = source.slice(assignment[0].length).replace(/;$/, "").trimEnd();
  if (!value.startsWith("{") || !value.endsWith("}")) throw new Error("expected generated reading or caption metadata");
  const data = JSON.parse(value);
  const reading = assignment[1] === "CracktroReading" ? data : data.reading;
  const expected = new Map(slides.map(s => [s.id, s]));
  for (const id of new Set([...expected.keys(), ...Object.keys(reading)])) {
    const slide = expected.get(id), exported = reading[id];
    if (!isDeepStrictEqual(slide?.bibliography, exported?.bibliography) || slide?.bibliographyIndex !== exported?.bibliographyIndex)
      throw new Error(`#${id}: missing or stale exported bibliography; regenerate with scaffold.mjs --reading`);
    if (exported?.bibliographyBibtex !== undefined && (!slide?.bibliography ||
        !isDeepStrictEqual(bibliographyBibtex(slide), exported.bibliographyBibtex)))
      throw new Error(`#${id}: stale BibTeX download metadata; regenerate with scaffold.mjs --reading`);
  }
}

// Neither visual placement nor the ordering of entries and JSON keys is evidence.
export function researchFingerprint(slide) {
  if (!slide.bibliography?.length) return undefined;
  const entries = slide.bibliography.map(({ display, ...entry }) => JSON.stringify(entry, (_, value) =>
    object(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value));
  return createHash("sha256").update(JSON.stringify(entries.sort())).digest("hex").slice(0, 12);
}
