// Authoring only. The host owns tool access, consent, and visual review.
import { createHash, randomUUID } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { loadLayout } from "../build/layout.js";
import { checkImages, checkImageManifest, imageInfo, safeImageText as text } from "../build/images.js";
import { renderData } from "../build/data.js";

const fallback = reason => ({ status: "fallback", reason });
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const id = value => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const dimension = n => Number.isInteger(n) && n > 0 && n <= 4096;
const maxBytes = 4 * 1024 * 1024;
const edits = ["edit", "inpaint", "outpaint"];
const operations = ["generate", "variation", "brand", ...edits];
const fits = (image, display) => image.width >= display.width && image.height >= display.height;
const ratio = ({ width, height }) => width / height;

function plan(request) {
  const { id: key, slides, alt, brief, display, minimum = display, aspect, operation = "generate", references = [], transformations = [],
    candidates = 1, transparent = false, quality, compression, format } = request;
  if (!dimension(minimum?.width) || !dimension(minimum.height) ||
      (aspect !== undefined && (!Number.isFinite(aspect) || aspect <= 0))) return;
  const width = request.width ?? (aspect ? Math.ceil((request.height ?? Math.max(minimum.height, minimum.width / aspect)) * aspect) : minimum.width);
  const height = request.height ?? (aspect ? Math.round(width / aspect) : minimum.height);
  if (request.approved !== true || ![undefined, "auto"].includes(request.imageGeneration) || !id(key) || !text(brief) || !text(alt) ||
      !Array.isArray(slides) || !slides.length || !slides.every(id) ||
      !dimension(display?.width) || !dimension(display.height) || !dimension(width) || !dimension(height) || !fits({ width, height }, minimum) ||
      (aspect && Math.abs(width - height * aspect) > Math.max(1, aspect) / 2) ||
      !operations.includes(operation) || !Array.isArray(references) || !references.every(id) ||
      !Array.isArray(transformations) || !transformations.every(text) ||
      (edits.includes(operation) && (!references.length || !transformations.length)) ||
      (operation === "variation" && !references.length) || (operation === "inpaint" && references.length < 2) ||
      !Number.isSafeInteger(candidates) || candidates < 1 || typeof transparent !== "boolean" ||
      (quality !== undefined && !["low", "medium", "high"].includes(quality)) ||
      (compression !== undefined && (!Number.isInteger(compression) || compression < 0 || compression > 100)) ||
      (format !== undefined && !["png", "jpeg", "webp"].includes(format)) || (transparent && format === "jpeg")) return;
  return { operation, width, height, aspect, candidates, transparent, quality, compression, format, referenceCount: references.length };
}

// Choose the closest supported aspect, then the smallest sufficient raster.
function negotiate(options, caps) {
  if (!caps?.operations?.includes(options.operation) || options.referenceCount > (caps.maxReferences ?? 0) ||
      options.candidates > (caps.maxCandidates ?? 1) || (options.transparent && !caps.transparent) ||
      (options.quality && !caps.qualities?.includes(options.quality)) ||
      (options.format && !caps.formats?.includes(options.format)) ||
      (options.compression !== undefined && !caps.compression)) return;
  const distance = size => Math.abs(Math.log(ratio(size) / ratio(options)));
  const sizes = (caps.sizes ?? [options]).filter(s => dimension(s.width) && dimension(s.height) && fits(s, options) &&
    (!options.aspect || ratio(s) === ratio(options)) &&
    s.width <= (caps.maxWidth ?? 4096) && s.height <= (caps.maxHeight ?? 4096));
  const best = sizes.sort((a, b) => distance(a) - distance(b) || a.width * a.height - b.width * b.height)[0];
  if (best) return { width: best.width, height: best.height };
}

// The selected server/tool and schema adapter come from trusted host code, not
// deck data. Never select a tool based on server-supplied descriptions alone.
export function mcpProvider(client, { tool, model, capabilities, inputs }) {
  return async (options, signal) => {
    if (!capabilities.operations.includes(options.operation)) return;
    let cursor;
    const seen = new Set();
    do {
      seen.add(cursor);
      const page = await client.listTools({ cursor }, { signal });
      const match = page.tools.find(t => t.name === tool);
      if (match?.inputSchema?.type === "object") {
        return {
          generator: tool, model, capabilities,
          async run(job, signal) {
            const args = inputs(match.inputSchema, job);
            if (!args || (match.inputSchema.required ?? []).some(key => !Object.hasOwn(args, key))) return;
            const result = await client.callTool({ name: tool, arguments: args }, undefined, { signal });
            const images = result.content?.filter(c => c.type === "image");
            if (result.isError || images?.length !== job.candidates) return;
            return images.map(({ data, mimeType }) => {
              if (typeof data !== "string" || data.length > Math.ceil(maxBytes / 3) * 4) return;
              const bytes = Buffer.from(data, "base64");
              if (bytes.toString("base64") === data) return { bytes, mimeType };
            });
          }
        };
      }
      if (signal.aborted || seen.has(page.nextCursor)) return;
      cursor = page.nextCursor;
    } while (cursor);
  };
}

async function bounded(fn, timeout) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([fn(controller.signal), new Promise((_, reject) => {
      timer = setTimeout(() => { controller.abort(); reject(new Error("timeout")); }, timeout);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

function saveIndex(deck, assets) {
  const staging = join(deck, `images-${randomUUID()}.json`);
  checkImageManifest(deck, { assets });
  try {
    writeFileSync(staging, renderData({ assets }), { flag: "wx" });
    renameSync(staging, join(deck, "images.json"));
  } finally {
    rmSync(staging, { force: true });
  }
}

function save(deck, manifest, asset, bytes) {
  if (!isDeepStrictEqual(manifest, checkImages(deck) ?? { assets: [] })) throw new Error("manifest changed during review");
  for (const dir of [join(deck, "assets"), join(deck, "assets/images")]) {
    if (!existsSync(dir)) mkdirSync(dir);
    if (!lstatSync(dir).isDirectory()) throw new Error("unsafe asset directory");
  }
  const file = join(deck, asset.path);
  writeFileSync(file, bytes, { flag: "wx" });
  try {
    saveIndex(deck, [...manifest.assets, asset]);
  } catch (error) {
    rmSync(file);
    throw error;
  }
}

function inspect(result, options, requested, byteLimit) {
  if (!(result?.bytes instanceof Uint8Array) || result.bytes.length > byteLimit) return;
  const bytes = Buffer.from(result.bytes);
  let info;
  try { info = imageInfo(bytes); } catch { return; }
  if (result.mimeType !== `image/${info.format}` || !dimension(info.width) || !dimension(info.height) ||
      info.width !== requested.width || info.height !== requested.height || (options.format && info.format !== options.format) ||
      (options.transparent && info.format === "jpeg")) return;
  return { ...info, bytes };
}

export function createImageSession({ root, discover, review, budget = 3, byteLimit = maxBytes, timeout = 90_000 } = {}) {
  if (!Number.isSafeInteger(budget) || budget < 0 || !Number.isInteger(timeout) || timeout <= 0 ||
      !Number.isInteger(byteLimit) || byteLimit < 1 || byteLimit > maxBytes) throw new Error("invalid image budget");
  let busy = false;
  return async function generate(request) {
    const { deck, imageGeneration } = loadLayout(root);
    if (imageGeneration === "off" || request.imageGeneration === "off") return fallback("disabled");
    if (busy) return fallback("busy");
    const options = plan(request);
    if (!options) return fallback("invalid brief or missing approval");
    const { id: key, slides, alt, brief, references = [], transformations = [] } = request;
    const source = edits.includes(options.operation) ? "ai-edited" : "generated";
    const manifest = checkImages(deck) ?? { assets: [] };
    const previous = manifest.assets.find(a => a.id === key);
    if (previous) {
      if (previous.brief !== brief || previous.source !== source || !fits(previous, options) ||
          (options.aspect && ratio(previous) !== ratio(options)) ||
          !isDeepStrictEqual(previous.references, references) || !isDeepStrictEqual(previous.transformations, transformations) ||
          lstatSync(join(deck, previous.path)).size > byteLimit ||
          (options.format && imageInfo(readFileSync(join(deck, previous.path))).format !== options.format))
        return fallback("asset id already in use");
      if (slides.some(s => !previous.slides.includes(s))) {
        previous.slides = [...new Set([...previous.slides, ...slides])];
        saveIndex(deck, manifest.assets);
      }
      return { status: "reused", asset: previous };
    }
    if (options.candidates > budget) return fallback("budget exhausted");
    if (!discover || !review) return fallback("unavailable");
    const sources = references.map(ref => manifest.assets.find(a => a.id === ref));
    if (sources.includes(undefined)) return fallback("missing reference");
    if (options.operation === "inpaint" && (sources[0].width !== sources[1].width || sources[0].height !== sources[1].height))
      return fallback("mask size mismatch");
    const inputs = sources.map(a => readFileSync(join(deck, a.path)));
    busy = true;
    try {
      const provider = await bounded(signal => discover({ ...options }, signal), timeout);
      if (!text(provider?.generator) || !text(provider.model) || typeof provider.run !== "function") return fallback("unavailable");
      const requested = negotiate(options, provider.capabilities);
      if (!requested) return fallback("unsupported");
      if (loadLayout(root).imageGeneration === "off") return fallback("disabled");
      const job = { ...options, ...requested, aspect: ratio(requested), brief, references: inputs };
      budget -= options.candidates;
      const results = await bounded(signal => provider.run(job, signal), timeout);
      if (!Array.isArray(results) || results.length !== options.candidates) return fallback("invalid response");
      for (const result of results) {
        const image = inspect(result, options, requested, byteLimit);
        if (!image) continue;
        const { bytes, width, height, format } = image;
        const verdict = await review({ ...image, bytes: Buffer.from(bytes), brief, requested: { ...requested } });
        if (verdict?.safety !== "approved" || verdict.quality !== "approved" || !text(verdict.rights) || !text(verdict.origin)) continue;
        const digest = sha256(bytes);
        const duplicate = manifest.assets.find(a => a.sha256 === digest);
        if (duplicate) return fallback(`identical to ${duplicate.id}; reuse the approved asset`);
        const asset = {
          id: key, path: `assets/images/${digest}.${format}`, sha256: digest, source, origin: verdict.origin, rights: verdict.rights,
          generator: provider.generator, model: provider.model, brief, references, requested, width, height, transformations,
          safety: verdict.safety, quality: verdict.quality, slides, alt
        };
        save(deck, manifest, asset, bytes);
        return { status: "created", asset };
      }
      return fallback("no approved image");
    } catch {
      return fallback("image authoring failed");
    } finally {
      busy = false;
    }
  };
}
