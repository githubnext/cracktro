import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkImages, imageSize, renderImages } from "./images.js";
import { inspectDeck, inspectImageBundle } from "./deck.js";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

function fixture(t) {
  const dir = mkdtempSync(".images-test-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "images"));
  const asset = {
    id: "beacon", path: "images/beacon.png", sha256: hash(png), source: "generated",
    origin: "Commissioned for this deck", rights: "Publication permitted under tool terms",
    generator: "studio", model: "render-v1", brief: "One bright point", references: [],
    requested: { width: 32, height: 32 }, width: 1, height: 1, transformations: ["crop"],
    safety: "approved", quality: "approved", slides: ["intro"], alt: "A bright point",
  };
  writeFileSync(join(dir, asset.path), png);
  const save = (...assets) => writeFileSync(join(dir, "images.json"), JSON.stringify({ assets }));
  return { dir, asset, save };
}

test("reads PNG, progressive JPEG past metadata, and three WebP header layouts", () => {
  assert.deepEqual(imageSize(new Uint8Array(png)), { width: 1, height: 1 });
  const jpeg = Buffer.from("ffd8ffe000040001ffc2000b08012c028001011100", "hex");
  assert.deepEqual(imageSize(jpeg), { width: 640, height: 300 });
  for (const [type, payload] of [
    ["VP8 ", "0000009d012a80022c01"], ["VP8L", "2f7fc24a0000"], ["VP8X", "000000007f02002b0100"],
  ]) {
    const webp = Buffer.concat([Buffer.from(`RIFF....WEBP${type}....`), Buffer.from(payload, "hex")]);
    webp.writeUInt32LE(webp.length - 8, 4);
    webp.writeUInt32LE(webp.length - 20, 16);
    assert.deepEqual(imageSize(webp), { width: 640, height: 300 });
    assert.throws(() => imageSize(webp.subarray(0, -1)), /header/);
  }
  for (const bytes of [png.subarray(0, 23), jpeg.subarray(0, -1), Buffer.from("<svg/>")])
    assert.throws(() => imageSize(bytes), /header/);
});

test("legacy decks need no manifest; validated assets project only runtime data", t => {
  const { dir, asset, save } = fixture(t);
  assert.equal(checkImages(dir), null);
  asset.alt = "A point beside </script>";
  save(asset);
  const manifest = checkImages(dir);
  assert.deepEqual(manifest, { assets: [asset] });
  const script = renderImages(manifest);
  assert.doesNotMatch(script, /<\/script>/);
  const { id, path, source, width, height, alt } = asset;
  assert.deepEqual(JSON.parse(script.match(/^window\.CracktroImages = (.+);/)[1]),
    { assets: [{ id, path, source, width, height, alt }] });
});

test("--images refreshes an existing legacy projection without creating one for JSON-only decks", t => {
  const { dir, asset, save } = fixture(t);
  save(asset);
  const run = () => execFileSync(process.execPath, [fileURLToPath(new URL("./cli.mjs", import.meta.url)), "--deck", resolve(dir), "--images"]);
  const script = join(dir, "images.js");
  run();
  assert.equal(existsSync(script), false);
  writeFileSync(script, "window.CracktroImages = {};\n");
  run();
  assert.equal(readFileSync(script, "utf8"), renderImages(checkImages(dir)));
});

for (const citation of [{ display: "historical", ref: "beacon" }, { ref: "paper", chart: "beacon" }])
test(`${citation.display || "PDF chart"} citations require an authentic image approved for the consuming slide`, t => {
  const { dir, asset, save } = fixture(t);
  const slides = [{ id: "intro", bibliography: [citation] }, { id: "end" }];
  const inspect = () => inspectDeck(dir, slides);
  assert.throws(inspect, /matching authentic/);
  writeFileSync(join(dir, "index.html"), '<script type="module" src="./images.js"></script>');
  const bundle = entry => {
    save(entry);
    writeFileSync(join(dir, "images.js"), renderImages(checkImages(dir)));
  };
  bundle(asset);
  assert.throws(inspect, /matching authentic/);
  bundle({ ...asset, source: "authentic", slides: ["end"] });
  assert.throws(inspect, /matching authentic/);
  bundle({ ...asset, source: "authentic" });
  assert.doesNotThrow(inspect);
});

test("the published bundle must preserve source provenance, uses and disclosure metadata", t => {
  const source = fixture(t), output = fixture(t);
  const ids = new Set(["intro"]);
  source.save(source.asset);
  const validate = () => inspectImageBundle(output.dir, ids, source.dir);
  assert.throws(validate, /differs from source/);
  output.save(output.asset);
  writeFileSync(join(output.dir, "index.html"), '<script type="module" src="./images.js"></script>');
  validate();
  writeFileSync(join(source.dir, "images.js"), renderImages(checkImages(source.dir)));
  assert.throws(validate, /stale images.js/);
  writeFileSync(join(output.dir, "images.js"), renderImages(checkImages(output.dir)));
  validate();
  assert.throws(() => inspectImageBundle(output.dir, new Set()), /unknown slide/);
  output.save({ ...output.asset, source: "authentic" });
  assert.throws(validate, /differs from source/);
});

test("authentic crops retain their source; AI edits need input provenance", t => {
  const { dir, asset, save } = fixture(t);
  save({ ...asset, source: "authentic", generator: null, model: null, brief: null, requested: null });
  assert.equal(checkImages(dir).assets[0].source, "authentic");
  save({ ...asset, source: "ai-edited" });
  assert.throws(() => checkImages(dir), /references/);
  save({ ...asset, source: "ai-edited", references: ["licensed-original"], transformations: [] });
  assert.throws(() => checkImages(dir), /transformations/);
  save({ ...asset, source: "ai-edited", references: ["licensed-original"] });
  assert.equal(checkImages(dir).assets[0].source, "ai-edited");
});

test("rejects incomplete, sensitive, unapproved or stale records", t => {
  const { dir, asset, save } = fixture(t);
  writeFileSync(join(dir, "images.json"), "{");
  assert.throws(() => checkImages(dir), /images.json/);
  for (const [key, value] of [
    ["origin", ""], ["rights", "pending"], ["model", null], ["brief", "token=redacted"],
    ["references", ["confidential: sample"]], ["requested", { width: 1 }], ["alt", " "],
    ["safety", "pending"], ["quality", "rejected"], ["slides", []], ["sha256", hash("other")],
    ["path", "../images/beacon.png"], ["path", "https://example.org/a.png"], ["path", "images/%2e%2e/a.png"],
  ]) {
    save({ ...asset, [key]: value });
    assert.throws(() => checkImages(dir), new RegExp(key));
  }
  save({ ...asset, prompt: "unreviewed" });
  assert.throws(() => checkImages(dir), /metadata/);
  save({ ...asset, width: 9 });
  assert.throws(() => checkImages(dir), /dimensions/);
  save(asset, asset);
  assert.throws(() => checkImages(dir), /duplicate id/);
  save(asset, { ...asset, id: "another" });
  assert.throws(() => checkImages(dir), /duplicate path/);
});

test("checks files on disk, including type, byte and dimension budgets", t => {
  const { dir, asset, save } = fixture(t);
  save({ ...asset, path: "missing.png" });
  assert.throws(() => checkImages(dir), /ENOENT/);
  save({ ...asset, path: "wrong.jpg" });
  writeFileSync(join(dir, "wrong.jpg"), png);
  assert.throws(() => checkImages(dir), /format/);
  const wide = Buffer.from(png);
  wide.writeUInt32BE(5000, 16);
  save({ ...asset, sha256: hash(wide), width: 5000 });
  writeFileSync(join(dir, asset.path), wide);
  assert.throws(() => checkImages(dir), /4096/);
  truncateSync(join(dir, asset.path), 5 * 1024 * 1024);
  assert.throws(() => checkImages(dir), /budget/);
});

test("rejects symlinked directories even when the destination matches the hash", t => {
  const { dir, asset, save } = fixture(t);
  symlinkSync(resolve(dir, "images"), join(dir, "alias"), "junction");
  save({ ...asset, path: "alias/beacon.png" });
  assert.throws(() => checkImages(dir), /symlink/);
});
