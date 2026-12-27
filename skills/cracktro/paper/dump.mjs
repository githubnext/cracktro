// Offline worker for discover.mjs --dump. Only read the pinned local copy.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas } from "@napi-rs/canvas";
import canvasPackage from "@napi-rs/canvas/package.json" with { type: "json" };
import { AnnotationMode, getDocument, version } from "pdfjs-dist/legacy/build/pdf.mjs";
import { groupLabels, layout } from "./pdf-layout.mjs";

const assets = dirname(fileURLToPath(import.meta.resolve("pdfjs-dist/package.json")));
const number = (n, digits = 2) => String(n).padStart(digits, "0");

function checkText(text, image, entry, root) {
  const hasControls = /[\p{Cc}--[\t\n\r]]/v.test(text);
  if (!hasControls && (text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 60 && !/\(cid:\d+\)|\ufffd/.test(text)) return;
  const { warnings } = entry;
  warnings.push(hasControls
    ? "Unexpected control characters in native text; verify visually."
    : "Sparse or undecodable native text; verify visually.");
  const { error, status, signal, stdout, stderr } = spawnSync("tesseract", ["stdin", "stdout"], {
    input: image.toBuffer("image/png"), encoding: "utf8", timeout: 90000,
  });
  if (error?.code === "ENOENT") warnings.push("No local Tesseract; OCR not attempted.");
  else if (error?.code === "ETIMEDOUT") warnings.push("OCR timed out after 90 seconds.");
  else if (error) warnings.push(`OCR failed: ${error.message}`);
  else if (status !== 0) warnings.push(`OCR failed (${signal ?? status}): ${stderr.slice(0, 500)}`);
  else if (!stdout.trim()) warnings.push("OCR found no text.");
  else {
    entry.ocr = entry.text.replace(/\.txt$/, ".ocr.txt");
    writeFileSync(join(root, entry.ocr), stdout.trim() + "\n");
  }
}

function thumbnail(image, width, height) {
  const scale = Math.min(1, width / image.width, height / image.height);
  const small = createCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
  const ctx = small.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, small.width, small.height);
  return small;
}

async function dumpPage(page, root, sheet, slot) {
  const n = page.pageNumber, name = `pages/${number(n, 3)}`;
  const view = page.getViewport({ scale: 1 });
  const { width, height } = view;
  if (![width, height].every(v => Number.isFinite(v) && v > 0)) throw new Error(`Invalid dimensions on page ${n}`);
  const entry = {
    page: n, cropBox: [0, 0, width, height], text: `${name}.txt`, blocks: `${name}.json`, image: `${name}.png`, warnings: [],
  };
  const { blocks, visuals } = await layout(page, view, entry.warnings);
  const scale = Math.min(4, 3600 / Math.max(width, height));
  const viewport = page.getViewport({ scale });
  const image = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  await page.render({ canvasContext: image.getContext("2d"), viewport, annotationMode: AnnotationMode.DISABLE }).promise;
  entry.visuals = visuals;
  for (const [i, visual] of visuals.entries()) {
    const stem = `visuals/${number(n, 3)}-${number(i + 1)}`;
    visual.image = `${stem}.png`;
    const [x, y, end, foot] = visual.bbox.map(v => Math.round(v * scale));
    const crop = createCanvas(end - x, foot - y);
    crop.getContext("2d").drawImage(image, x, y, crop.width, crop.height, 0, 0, crop.width, crop.height);
    writeFileSync(join(root, visual.image), crop.toBuffer("image/png"));
    if (visual.layout !== undefined) {
      writeFileSync(join(root, `${stem}.txt`), visual.layout + "\n");
      visual.layout = `${stem}.txt`;
    }
  }
  const ordered = groupLabels(blocks, visuals);
  const text = ordered.map(b => b.text).join("\n\n");
  writeFileSync(join(root, entry.text), text + "\n");
  writeFileSync(join(root, entry.blocks), JSON.stringify(ordered));
  checkText(text, image, entry, root);
  const preview = thumbnail(image, 1600, 1600);
  writeFileSync(join(root, entry.image), preview.toBuffer("image/png"));
  const x = (slot % 4) * 250 + 5, y = Math.floor(slot / 4) * 350;
  sheet.fillText(`PDF p. ${n}`, x, y + 14);
  sheet.drawImage(thumbnail(preview, 240, 320), x, y + 20);
  return entry;
}

async function dump(root) {
  const discovery = JSON.parse(readFileSync(join(root, "discovery.json"), "utf8"));
  const document = discovery.documents.find(d => d.format === "pdf");
  const data = new Uint8Array(readFileSync(join(root, "source.pdf")));
  if (createHash("sha256").update(data).digest("hex") !== document?.sha256) throw new Error("PDF does not match the discovery digest");
  const tools = { node: process.version, "pdfjs-dist": version, "@napi-rs/canvas": canvasPackage.version };
  const index = { source: discovery.source, document, tools, sheets: [], pages: [] };
  const task = getDocument({
    data, useWorkerFetch: false, enableXfa: false, useSystemFonts: false, disableFontFace: true,
    cMapUrl: join(assets, "cmaps") + "/", cMapPacked: true, standardFontDataUrl: join(assets, "standard_fonts") + "/",
    wasmUrl: join(assets, "wasm") + "/", iccUrl: join(assets, "iccs") + "/",
  });
  try {
    const pdf = await task.promise;
    if (!(pdf.numPages >= 1 && pdf.numPages <= 250)) throw new Error("Expected 1–250 PDF pages");
    mkdirSync(join(root, "pages"));
    mkdirSync(join(root, "visuals"));
    const sheet = createCanvas(1000, 1050), ctx = sheet.getContext("2d");
    for (let n = 1; n <= pdf.numPages; n++) {
      const slot = (n - 1) % 12;
      if (!slot) {
        ctx.fillStyle = "#eee";
        ctx.fillRect(0, 0, sheet.width, sheet.height);
        ctx.fillStyle = "black";
      }
      const page = await pdf.getPage(n);
      index.pages.push(await dumpPage(page, root, ctx, slot));
      page.cleanup();
      if (slot === 11 || n === pdf.numPages) {
        const name = `sheet-${number(index.sheets.length + 1)}.png`;
        writeFileSync(join(root, name), sheet.toBuffer("image/png"));
        index.sheets.push(name);
      }
    }
  } finally {
    await task.destroy();
  }
  writeFileSync(join(root, "index.json"), JSON.stringify(index, null, 2));
}

// PDF.js can warn once per glyph. Group only its warnings in this isolated
// worker, flushing bounded batches so distinct messages are never discarded.
const warn = console.warn;
const counts = new Map();
function flushWarnings() {
  for (const [message, count] of counts) warn(count === 1 ? message : `${message} (${count} occurrences)`);
  counts.clear();
}

console.warn = (...args) => {
  const [message] = args;
  if (args.length !== 1 || typeof message !== "string" || !message.startsWith("Warning: ")) return warn(...args);
  if (counts.size === 32 && !counts.has(message)) flushWarnings();
  counts.set(message, (counts.get(message) ?? 0) + 1);
};
try {
  await dump(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  console.warn = warn;
  flushWarnings();
}
