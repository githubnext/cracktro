import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startPreview } from "../serve.mjs";
import { parseCLI, renderSocial } from "./social.mjs";
import { loadPlaywright, withDeckPage } from "./shoot.mjs";

test("social CLI validates inputs and provides browser-free help", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./social.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /1200x630/);
  assert.match(result.stdout, /never edits talk HTML/);
  const options = parseCLI(["http://localhost:4321/talk/og.html", "--out", "card.png", "--timeout", "500"]);
  assert.equal(options.url, "http://localhost:4321/talk/og.html");
  assert.equal(options.timeout, 500);
  assert.equal(options.outFile, join(process.cwd(), "card.png"));
  for (const args of [[], ["https://example.test", "extra"]]) assert.throws(() => parseCLI(args), /One social template URL/);
  assert.throws(() => parseCLI(["javascript:alert(1)"]), /must use/);
  assert.throws(() => parseCLI(["https://example.test", "--out", "card.jpg"]), /\.png/);
  assert.throws(() => parseCLI(["https://example.test", "--timeout", "0"]), /positive integer/);
});

test("social rendering refuses existing assets before launching a browser", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-social-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outFile = join(dir, "custom.png");
  writeFileSync(outFile, "custom");
  await assert.rejects(renderSocial({ url: "http://example.test", outFile }), /Refusing to replace/);
  assert.equal(readFileSync(outFile, "utf8"), "custom");
});

test("social rendering shares shoot's lifecycle, waits for assets, and preserves output on errors", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-social-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outFile = join(dir, "card.png");
  const calls = [];
  let errors, fail = false;
  const page = {
    on(name, callback) { if (name === "pageerror") errors = callback; },
    setDefaultTimeout(value) { calls.push(["timeout", value]); },
    async goto(url, options) { calls.push(["goto", url, options]); return { ok: () => true }; },
    async waitForFunction() { calls.push(["assets"]); },
    async evaluate() { return false; },
    async screenshot(options) {
      calls.push(["screenshot", options]);
      if (fail) errors(new Error("broken template"));
      return Buffer.from("PNG");
    },
  };
  const chromium = { async launch() { return {
    async newPage(options) { calls.push(["page", options]); return page; },
    async close() { calls.push(["close"]); },
  }; } };
  await renderSocial({ url: "http://example.test/og.html", outFile, chromium, log() {} });
  assert.equal(readFileSync(outFile, "utf8"), "PNG");
  assert.deepEqual(calls.find(([name]) => name === "page")[1], { viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce", colorScheme: "light" });
  assert.ok(calls.findIndex(([name]) => name === "assets") < calls.findIndex(([name]) => name === "screenshot"));
  assert.deepEqual(calls.at(-1), ["close"]);
  rmSync(outFile);
  fail = true;
  await assert.rejects(renderSocial({ url: "http://example.test/og.html", outFile, chromium, log() {} }), /broken template/);
  assert.equal(existsSync(outFile), false);
  assert.deepEqual(calls.at(-1), ["close"]);
});

test("withDeckPage retains settled-runtime preparation and the 1280x720 viewport", async () => {
  const calls = [];
  const page = {
    on() {}, setDefaultTimeout() {},
    async goto(url) { assert.equal(new URL(url).searchParams.get("motion"), "0"); },
    async waitForFunction() { calls.push("runtime"); },
    async evaluate() { return [{ id: "intro", index: 0 }]; },
  };
  const chromium = { async launch() { return {
    async newPage(options) { assert.deepEqual(options.viewport, { width: 1280, height: 720 }); return page; },
    async close() { calls.push("close"); },
  }; } };
  await withDeckPage({ url: "https://example.test", chromium }, async (_, slides) => assert.equal(slides[0].id, "intro"));
  assert.deepEqual(calls, ["runtime", "close"]);
});

test("browser renders scaffolded fonts and exact PNG dimensions without a deck runtime", { timeout: 60000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); } catch (error) {
    if (!error.message.startsWith("Playwright is not available.")) throw error;
    t.skip(error.message);
    return;
  }
  if (!process.env.CHROME_PATH && !existsSync(chromium.executablePath())) {
    t.skip("Playwright Chromium is not installed (set CHROME_PATH)");
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), "cracktro-social-browser-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scaffold = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));
  // --dir is repository-relative; use a nested isolated git repository.
  const git = spawnSync("git", ["init", "--quiet", dir]);
  assert.equal(git.status, 0);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, ".github/cracktro.md"), "---\nsocial-image: https://example.test/custom-cover.png\nsocial-image-alt: Custom cover\n---\n");
  const result = spawnSync(process.execPath, [scaffold, "--dir", "deck", "--minimal", "--title", "Social preview"], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const outFile = join(dir, "deck/og.png");
  const url = pathToFileURL(join(dir, "deck/og.html")).href;
  const html = readFileSync(join(dir, "deck/index.html"), "utf8");
  const render = spawnSync(process.execPath, [fileURLToPath(new URL("./social.mjs", import.meta.url)), url, "--out", outFile], { cwd: dir, encoding: "utf8" });
  assert.equal(render.status, 0, render.stderr);
  assert.match(render.stdout, /Rendered social preview at 1200x630/);
  const png = readFileSync(outFile);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.equal(readFileSync(join(dir, "deck/index.html"), "utf8"), html);
  assert.match(html, /og:image" content="https:\/\/example.test\/custom-cover.png"/);
  assert.match(html, /twitter:image" content="https:\/\/example.test\/custom-cover.png"/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  const { server, url: previewURL } = await startPreview({ cwd: dir, dir: "deck", port: 0 });
  try {
    const httpImage = join(dir, "http.png");
    await renderSocial({ url: new URL("og.html", previewURL).href, outFile: httpImage, chromium, log() {} });
    const rendered = readFileSync(httpImage);
    assert.equal(rendered.readUInt32BE(16), 1200);
    assert.equal(rendered.readUInt32BE(20), 630);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
  writeFileSync(join(dir, "deck/og.html"), '<style>body{width:2000px}</style>Too wide');
  await assert.rejects(renderSocial({ url, outFile: join(dir, "overflow.png"), chromium, log() {} }), /overflows 1200x630/);
  assert.equal(existsSync(join(dir, "overflow.png")), false);
  writeFileSync(join(dir, "deck/og.html"), '<img src="missing.png">');
  await assert.rejects(renderSocial({ url, outFile: join(dir, "broken.png"), chromium, log() {} }), /decode|decoded|source image/i);
  assert.equal(existsSync(join(dir, "broken.png")), false);
  writeFileSync(join(dir, "deck/og.html"), '<style>@font-face{font-family:Broken;src:url("./missing.woff2")}body{font-family:Broken}</style>Missing font');
  await assert.rejects(renderSocial({ url, outFile: join(dir, "font.png"), chromium, log() {} }), /font failed to load/);
  assert.equal(existsSync(join(dir, "font.png")), false);
});
