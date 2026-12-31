import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startPreview } from "../serve.mjs";
import { loaderBody } from "../scaffold.mjs";
import { parseCLI, renderSocial } from "./social.mjs";
import { socialCard } from "./social-card.mjs";
import { loadPlaywright, withDeckPage } from "./shoot.mjs";

// 600x315 two-tone PNG for the browser-free card checks.
const cover = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAlgAAAE7AQAAAAAplcIYAAAAT0lEQVR42u3MMQEAAAwCIPuX3kLoCQFIAAAAAAAAAAAAAACgdDsul8vlcrlcLpfL5XK5XC6Xy+VyuVwul8vlcrlcLpfL5XK5XC6Xy+VytR6max5pgXY7MwAAAABJRU5ErkJggg==", "base64");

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

test("workspace member layouts control social thumbnail rendering", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-workspace-social-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "talk"));
  writeFileSync(join(dir, "cracktro.workspace.json"), JSON.stringify({ roots: ["talk"] }));
  writeFileSync(join(dir, "talk", "Cracktro.md"), "---\ntitle: Trace\nthumbnailGeneration: off\n---\n");
  const outFile = join(dir, "talk", "og.png");
  const chromium = { launch() { assert.fail("must refuse before opening Chromium"); } };
  await assert.rejects(renderSocial({ url: "http://example.test/talk/og.html", outFile, chromium }), /thumbnailGeneration: off/);
  assert.equal(existsSync(outFile), false);
});

test("social-card reads the workspace member's Cracktro.md", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-workspace-social-card-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const member = join(dir, "talk");
  const deck = join(member, "public");
  mkdirSync(deck, { recursive: true });
  writeFileSync(join(dir, "cracktro.workspace.json"), JSON.stringify({ roots: ["talk"] }));
  writeFileSync(join(member, "Cracktro.md"), "---\ndeck: public\nurl: https://example.test/talk/\nthumbnailGeneration: off\n---\n");
  writeFileSync(join(member, "slides.md"), "# A short talk\n");
  writeFileSync(join(deck, "deck.js"), "export {};\n");
  writeFileSync(join(deck, "favicon.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"></svg>');
  writeFileSync(join(deck, "index.html"), '<!doctype html><html><head><link rel="icon" href="./favicon.svg"></head><body></body></html>');
  const logs = [];
  await socialCard({ root: member, log: message => logs.push(message) });
  assert.ok(logs.includes("Social card skipped: thumbnailGeneration: off and no existing cover."));
});

test("social rendering refuses existing assets before launching a browser", async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-social-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outFile = join(dir, "custom.png");
  writeFileSync(outFile, "custom");
  await assert.rejects(renderSocial({ url: "http://example.test", outFile }), /Refusing to replace/);
  assert.equal(readFileSync(outFile, "utf8"), "custom");
});

function socialFixture(t, url, image = "", flags = "") {
  const root = mkdtempSync(join(tmpdir(), "cracktro-card-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/cracktro.md"), `---\ndeck: public/talk\nurl: ${url}\nsocial-image: ${image}\nsocial-image-alt: 'A "trace" & its <origin>'\n${flags}---\n`);
  const scaffold = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [scaffold, "--root", root, "--minimal", "--title", "Trace"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const deck = join(root, "public/talk");
  return { options: { root, log() {} }, deck, index: join(deck, "index.html") };
}

test("social card repairs a text-only head without touching unrelated markup or the existing image", async t => {
  const { options, deck, index } = socialFixture(t, "https://example.test/repo/talk?utm=share");
  const original = readFileSync(index, "utf8");
  const comment = `<!-- <meta property="og:image" content="ignored.png"> -->`;
  const html = original.replace("<head>", `<head>${comment}`).replaceAll("\n", "\r\n");
  writeFileSync(index, html);
  const file = join(deck, "og.png");
  await assert.rejects(socialCard(options), /Missing social image/);
  writeFileSync(file, cover.subarray(0, 24));
  await assert.rejects(socialCard({ ...options, write: true }), /Truncated/);
  assert.equal(readFileSync(index, "utf8"), html);
  writeFileSync(file, cover);
  await assert.rejects(socialCard(options), /twitter:card/);
  await socialCard({ ...options, write: true });
  const updated = readFileSync(index, "utf8");
  assert.ok(updated.includes(comment));
  assert.match(updated, /<img class="ld-thumbnail" src="\.\/og.png" alt="Trace"/);
  assert.equal(updated.slice(updated.indexOf('<div class="ld-bar">')), html.slice(html.indexOf('<div class="ld-bar">')));
  assert.doesNotMatch(updated, /(?<!\r)\n/);
  assert.match(updated, /name="twitter:card" content="summary_large_image"/);
  for (const attr of ['property="og:image', 'name="twitter:image']) {
    assert.ok(updated.includes(`${attr}" content="https://example.test/repo/talk/og.png"`));
    assert.ok(updated.includes(`${attr}:alt" content="A &quot;trace&quot; &amp; its &lt;origin&gt;"`));
  }
  await socialCard(options);
  await socialCard({ ...options, write: true });
  assert.equal(readFileSync(index, "utf8"), updated);
  assert.deepEqual(readFileSync(file), cover);
  writeFileSync(index, updated.replace("<head>", `<head><meta content='https://cdn.test/custom.png' property='og:image'>`));
  await assert.rejects(socialCard({ ...options, write: true }), /Existing custom og:image/);
});

test("favicon sync repairs missing links without changing the artwork or a host icon", async t => {
  const { options, deck, index } = socialFixture(t, "");
  writeFileSync(join(deck, "og.png"), cover);
  const icon = join(deck, "favicon.svg");
  const artwork = readFileSync(icon, "utf8");
  const template = join(deck, "og.html");
  for (const file of [index, template]) {
    const html = readFileSync(file, "utf8").replace(/<link rel="icon"[^>]+>/, "<!-- <link rel='icon' href='unused.svg'> -->");
    writeFileSync(file, html);
  }
  await assert.rejects(socialCard(options), /Missing favicon link/);
  await socialCard({ ...options, write: true });
  await socialCard(options);
  for (const file of [index, template]) assert.match(readFileSync(file, "utf8"), /rel="icon" href="\.\/favicon.svg"/);
  assert.equal(readFileSync(icon, "utf8"), artwork);
  const custom = readFileSync(index, "utf8").replace('href="./favicon.svg"', 'href="/brand.svg"');
  writeFileSync(index, custom);
  await socialCard({ ...options, write: true });
  assert.equal(readFileSync(index, "utf8"), custom);
  rmSync(icon);
  await assert.rejects(socialCard({ ...options, write: true }), /themed SVG favicon/);
});

test("thumbnail opt-out skips rendering but reuses existing default and custom covers", async t => {
  const url = "https://example.test/talk/";
  const flags = "thumbnailGeneration: off\n";
  const { options, deck, index } = socialFixture(t, url, "", flags);
  const original = readFileSync(index, "utf8");
  await socialCard({ ...options, write: true });
  assert.equal(readFileSync(index, "utf8"), original);
  assert.equal(existsSync(join(deck, "og.html")), false);
  const outFile = join(deck, "og.png");
  await assert.rejects(renderSocial({ url, outFile }), /thumbnailGeneration: off/);
  assert.equal(existsSync(outFile), false);
  writeFileSync(outFile, cover);
  await socialCard({ ...options, write: true });
  assert.match(readFileSync(index, "utf8"), /class="ld-thumbnail" src="\.\/og.png"/);
  assert.deepEqual(readFileSync(outFile), cover);
  rmSync(outFile);
  await assert.rejects(socialCard(options), /Missing social image/);
  await socialCard({ ...options, write: true });
  assert.equal(readFileSync(index, "utf8"), original);
  await socialCard(options);
  const supplied = socialFixture(t, url, `${url}poster.png`, flags);
  writeFileSync(join(supplied.deck, "poster.png"), cover);
  await socialCard({ ...supplied.options, write: true });
  assert.match(readFileSync(supplied.index, "utf8"), /class="ld-thumbnail" src="\.\/poster.png"/);
});

test("a template from another deck cannot override the output deck's thumbnail opt-out", async t => {
  const source = socialFixture(t, "");
  const target = socialFixture(t, "", "", "thumbnailGeneration: off\n");
  const url = pathToFileURL(join(source.deck, "og.html")).href;
  const outFile = join(target.deck, "og.png");
  const chromium = { launch() { assert.fail("must refuse before opening Chromium"); } };
  await assert.rejects(renderSocial({ url, outFile, chromium }), /thumbnailGeneration: off/);
  assert.equal(existsSync(outFile), false);
});

test("a local-only deck uses the thumbnail without advertising a guessed public URL", async t => {
  const { options, deck, index } = socialFixture(t, "");
  writeFileSync(join(deck, "og.png"), cover);
  await assert.rejects(socialCard(options), /Loading screen is out of sync/);
  await socialCard({ ...options, write: true });
  const html = readFileSync(index, "utf8");
  assert.match(html, /class="ld-thumbnail" src="\.\/og.png"/);
  assert.doesNotMatch(html, /og:image|twitter:image/);
  await assert.rejects(socialCard({ ...options, live: true }), /published url/);
});

test("social card reports stock, supported, and skipped custom loader thumbnail states", async t => {
  const stock = socialFixture(t, "");
  writeFileSync(join(stock.deck, "og.png"), cover);
  const stockLogs = [];
  await socialCard({ ...stock.options, write: true, log: message => stockLogs.push(message) });
  assert.ok(stockLogs.includes("Stock loader thumbnail synchronized: ./og.png."));
  stockLogs.length = 0;
  await socialCard({ ...stock.options, log: message => stockLogs.push(message) });
  assert.ok(stockLogs.includes("Stock loader thumbnail checked: ./og.png."));

  const supported = socialFixture(t, "");
  writeFileSync(join(supported.deck, "og.png"), cover);
  const stockMarkup = loaderBody("Trace");
  const supportedMarkup = stockMarkup
    .replace(/<p class="ld-kicker">[^<]*<\/p>\s*<p class="ld-title">[^<]*<\/p>/, '<img class="ld-thumbnail" src="./og.png" alt="Trace">');
  assert.match(supportedMarkup, /<img class="ld-thumbnail" src="\.\/og\.png" alt="Trace">/);
  const supportedHtml = readFileSync(supported.index, "utf8");
  assert.ok(supportedHtml.includes(stockMarkup));
  writeFileSync(supported.index, supportedHtml.replace(stockMarkup, supportedMarkup));
  const supportedLogs = [];
  await socialCard({ ...supported.options, write: true, log: message => supportedLogs.push(message) });
  assert.ok(supportedLogs.includes("Supported loader thumbnail synchronized: ./og.png."), supportedLogs.join("\n"));

  const custom = socialFixture(t, "");
  writeFileSync(join(custom.deck, "og.png"), cover);
  const customMarkup = `<div id="cracktro-loader" role="status"><p>Preparing the presentation</p><div class="ld-bar"><i></i></div></div>${stockMarkup.slice(stockMarkup.indexOf("<script>"))}`;
  const customHtml = readFileSync(custom.index, "utf8");
  assert.ok(customHtml.includes(stockMarkup));
  const expectedCustom = customHtml.replace(stockMarkup, customMarkup);
  writeFileSync(custom.index, expectedCustom);
  const customLogs = [];
  await socialCard({ ...custom.options, write: true, log: message => customLogs.push(message) });
  assert.ok(customLogs.some(message => /Custom loading screen skipped:.*not checked or updated/.test(message)));
  assert.equal(readFileSync(custom.index, "utf8"), expectedCustom);

  const noLoader = socialFixture(t, "");
  writeFileSync(join(noLoader.deck, "og.png"), cover);
  const noLoaderHtml = readFileSync(noLoader.index, "utf8");
  assert.ok(noLoaderHtml.includes(stockMarkup));
  writeFileSync(noLoader.index, noLoaderHtml.replace(stockMarkup, ""));
  await assert.doesNotReject(socialCard({ ...noLoader.options, write: true }));
  assert.doesNotMatch(readFileSync(noLoader.index, "utf8"), /id="cracktro-loader"/);
});

test("live social check reads anonymous static HTML and rejects an HTML fallback or wrong image type", async t => {
  let html, mime = "image/png";
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(req.url);
    const page = req.url === "/repo/";
    res.writeHead(200, { "Content-Type": page ? "text/html; charset=utf-8" : mime });
    res.end(page || mime === "text/html" ? html : cover);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { options, index, deck } = socialFixture(t, `${origin}/repo/`, `${origin}/cards/cover.png?a=1&b=2`);
  await socialCard({ ...options, write: true });
  assert.equal(existsSync(join(deck, "og.png")), false);
  assert.deepEqual(requests, []);
  html = readFileSync(index, "utf8");
  const live = () => socialCard({ ...options, live: true });
  await live();
  assert.deepEqual(requests, ["/repo/", "/cards/cover.png?a=1&b=2"]);
  mime = "text/html";
  await assert.rejects(live(), /got text\/html/);
  mime = "image/jpeg";
  await assert.rejects(live(), /matching its Content-Type/);
  html = html.replace(/<meta property="og:image" [^>]+>/, "");
  await assert.rejects(live(), /matching og:image/);

  const disabled = socialFixture(t, `${origin}/repo/`, "", "thumbnailGeneration: off\n");
  html = readFileSync(index, "utf8").replaceAll(`${origin}/cards/cover.png?a=1&amp;b=2`, `${origin}/repo/og.png`);
  mime = "text/html";
  await assert.rejects(socialCard({ ...disabled.options, live: true }), /got text\/html/);
  assert.equal(requests.at(-1), "/repo/og.png");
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

test("@browser browser renders scaffolded fonts and exact PNG dimensions without a deck runtime", { timeout: 60000 }, async t => {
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
  const { options, deck } = socialFixture(t, "https://example.test/repo/talk/", "", "imageGeneration: off\n");
  const scaffold = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));
  const card = fileURLToPath(new URL("./social-card.mjs", import.meta.url));
  const sync = spawnSync(process.execPath, [card, "--write"], { cwd: options.root, encoding: "utf8" });
  assert.equal(sync.status, 0, sync.stderr);
  await socialCard(options);
  const stage = spawnSync(process.execPath, [scaffold, "--root", options.root, "--stage", "site"], { encoding: "utf8" });
  assert.equal(stage.status, 0, stage.stderr);
  const published = join(options.root, "site/talk");
  assert.deepEqual(readFileSync(join(published, "og.png")), readFileSync(join(deck, "og.png")));
  assert.deepEqual(readFileSync(join(published, "favicon.svg")), readFileSync(join(deck, "favicon.svg")));
  const head = readFileSync(join(published, "index.html"), "utf8");
  assert.match(head, /property="og:image" content="https:\/\/example.test\/repo\/talk\/og.png"/);
  assert.match(head, /property="og:image:width" content="1200"/);
  assert.match(head, /property="og:image:height" content="630"/);
  assert.match(head, /property="og:image:type" content="image\/png"/);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-social-browser-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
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
