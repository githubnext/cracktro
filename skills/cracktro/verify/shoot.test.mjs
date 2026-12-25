import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { captureSlides, launchBrowser, loadPlaywright, parseCLI, PLAYWRIGHT_UNAVAILABLE_MESSAGE, resizeFrames, selectSlides, screenshotURL, shoot, walkSlides, withBrowserPage, withDeckPage, writeMosaic } from "./shoot.mjs";
import { preflightBrowser } from "./preflight.mjs";
import { serve } from "../perf/perf.mjs";

test("CLI help works without optional browser packages", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./shoot.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /1280x720/);
  assert.match(result.stdout, /--theme <light\|dark>/);
  assert.match(result.stdout, /No dependency is installed/);
});

test("missing Playwright error points to canonical setup without suggesting package installs", () => {
  assert.match(PLAYWRIGHT_UNAVAILABLE_MESSAGE, /^Playwright is not available\./);
  assert.match(PLAYWRIGHT_UNAVAILABLE_MESSAGE, /skills\/cracktro\/setup-verify\.md#optional-screenshot-verification/);
  assert.match(PLAYWRIGHT_UNAVAILABLE_MESSAGE, /verifier never installs packages/i);
  assert.doesNotMatch(PLAYWRIGHT_UNAVAILABLE_MESSAGE, /\b(?:npm|npx)\b|install chromium/i);
});

test("launch delegates temporary profile ownership to Playwright, including Chrome/Edge paths with spaces", async () => {
  const calls = [];
  const browser = {};
  const chromium = { async launch(options) { calls.push(options); return browser; } };
  assert.equal(await launchBrowser(chromium, {}), browser);
  assert.deepEqual(calls[0], { headless: true, args: [] });
  for (const executablePath of [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ]) {
    assert.equal(await launchBrowser(chromium, { CHROME_PATH: executablePath, CRACKTRO_SHOOT_CHROME_ARGS: "  --disable-gpu   --mute-audio " }), browser);
    assert.deepEqual(calls.at(-1), { headless: true, executablePath, args: ["--disable-gpu", "--mute-audio"] });
  }
});

test("browser preflight closes a successful launch and returns one actionable blocked record", async () => {
  let closed = false;
  const chromium = {
    executablePath: () => "/mock/chromium",
  };
  const ready = await preflightBrowser({
    cwd: "/mock/project",
    env: {},
    load: async () => chromium,
    launch: async () => ({ close: async () => { closed = true; } }),
  });
  assert.equal(ready.ok, true);
  assert.equal(ready.status, "browser-ready");
  assert.equal(ready.executable, "/mock/chromium");
  assert.equal("entry" in ready, false);
  assert.equal("modules" in ready, false);
  assert.equal(closed, true);

  const blocked = await preflightBrowser({
    load: async () => { throw new Error("Playwright is not available"); },
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, "browser-unavailable");
  assert.match(blocked.error, /not available/);
  assert.match(blocked.recipe, /npm ci --prefix "\$SKILL_DIR"/);
});

test("profile overrides fail before launch with temporary-profile guidance", async () => {
  const chromium = { async launch() { assert.fail("must not launch with a profile override"); } };
  for (const args of ["--user-data-dir=personal", "--disable-gpu --user-data-dir C:\\Users\\someone"]) {
    await assert.rejects(launchBrowser(chromium, { CRACKTRO_SHOOT_CHROME_ARGS: args }), /Do not set --user-data-dir.*Playwright creates and cleans up.*temporary profile/);
  }
});

test("launch errors keep the browser failure and canonical setup guidance", async () => {
  const chromium = { async launch() { throw new Error("executable missing"); } };
  await assert.rejects(launchBrowser(chromium, {}), /Cannot launch Chromium: executable missing.*\n.*CHROME_PATH.*skills\/cracktro\/setup-verify\.md#optional-screenshot-verification/);
});

test("missing Playwright browser falls back to Chrome, preserving launch arguments", async () => {
  const calls = [], browser = {};
  const chromium = { async launch(options) {
    calls.push(options);
    if (!options.channel) throw new Error("Executable doesn't exist at /missing");
    return browser;
  } };
  assert.equal(await launchBrowser(chromium, { CRACKTRO_SHOOT_CHROME_ARGS: "--mute-audio" }), browser);
  assert.deepEqual(calls, [
    { headless: true, args: ["--mute-audio"] },
    { headless: true, channel: "chrome", args: ["--mute-audio"] },
  ]);
});

test("fallback reports both errors and does not override explicit paths or other failures", async () => {
  const calls = [];
  const chromium = { async launch(options) {
    calls.push(options);
    throw new Error(options.channel ? "Chrome missing" : "Executable doesn't exist at /missing");
  } };
  await assert.rejects(launchBrowser(chromium, {}), /Executable doesn't exist at \/missing[\s\S]*Chrome missing[\s\S]*CHROME_PATH[\s\S]*skills\/cracktro\/setup-verify\.md#optional-screenshot-verification/);
  calls.length = 0;
  await assert.rejects(launchBrowser(chromium, { CHROME_PATH: "/explicit" }), /Executable doesn't exist/);
  assert.equal(calls.length, 1);
  const broken = { async launch(options) { assert.equal(options.channel, undefined); throw new Error("sandbox failure"); } };
  await assert.rejects(launchBrowser(broken, {}), /sandbox failure/);
  const coreCalls = [];
  const core = { async launch(options) {
    coreCalls.push(options);
    if (!options.channel) throw new Error("An `executablePath` or `channel` must be specified");
    return {};
  } };
  await launchBrowser(core, {});
  assert.equal(coreCalls[1].channel, "chrome");
});

test("verification closes its browser after page setup, navigation, selection and capture failures", async () => {
  let closed = 0;
  const page = {
    on() {}, setDefaultTimeout() {},
    async goto() { return { ok: () => true }; }, async waitForFunction() {},
    async evaluate() { return [{ index: 0, id: "intro" }]; },
  };
  const browser = { async newPage() { return page; }, async close() { closed++; } };
  const chromium = { async launch() { return browser; } };
  const options = { url: "https://example.test/", chromium };
  assert.equal(await withDeckPage(options, async () => "captured"), "captured");
  assert.equal(closed, 1);
  browser.newPage = async () => { throw new Error("page setup failed"); };
  await assert.rejects(withDeckPage(options, assert.fail), /page setup failed/);
  assert.equal(closed, 2);
  browser.newPage = async () => page;
  page.goto = async () => { throw new Error("navigation failed"); };
  await assert.rejects(withDeckPage(options, assert.fail), /navigation failed/);
  assert.equal(closed, 3);
  page.goto = async () => ({ ok: () => true });
  await assert.rejects(withDeckPage({ ...options, ids: ["missing"] }, assert.fail), /Unknown slide/);
  assert.equal(closed, 4);
  await assert.rejects(withDeckPage(options, async () => { throw new Error("capture failed"); }), /capture failed/);
  assert.equal(closed, 5);
});

test("a deck that fails to start reports the page error with the timeout", async () => {
  const listeners = {};
  const page = {
    on(type, listener) { listeners[type] = listener; }, setDefaultTimeout() {},
    async goto() {
      listeners.pageerror({
        message: "Pass DOM children instead of innerHTML",
        stack: `TypeError: Pass DOM children instead of innerHTML
    at populateElement (https://example.test/talk/runtime.js:151:33)
    at Object.build (https://example.test/talk/deck/title.js?v=3:12:5)
    at https://example.test/talk/deck.js:42:1`,
      });
      return { ok: () => true };
    },
    async waitForFunction() { throw new Error("page.waitForFunction: Timeout 10000ms exceeded."); },
  };
  const chromium = { async launch() { return { async newPage() { return page; }, async close() {} }; } };
  await assert.rejects(withDeckPage({ url: "https://example.test/", chromium }, assert.fail),
    /^Error: Browser errors:\nPass DOM children instead of innerHTML \(deck\/title\.js:12:5\)\npage\.waitForFunction: Timeout/);
});

test("CLI validates URLs, ids and safety options", () => {
  const options = parseCLI(["http://localhost:4321/talk/", "intro,steps", "outro", "--timeout", "500", "--max-steps", "17"]);
  assert.deepEqual(options.ids, ["intro", "steps", "outro"]);
  assert.equal(options.theme, "light");
  assert.equal(options.timeout, 500);
  assert.equal(options.maxSteps, 17);
  assert.equal(parseCLI(["http://localhost:4321/talk/", "--theme", "dark"]).theme, "dark");
  assert.match(parseCLI(["http://localhost:4321/talk/", "--mosaic", "overview.png"]).mosaic, /overview\.png$/);
  assert.equal(parseCLI(["http://localhost:4321/talk/", "--image-width", "640"]).imageWidth, 640);
  assert.deepEqual(
    (({ imageWidth, mosaicWidth }) => ({ imageWidth, mosaicWidth }))(parseCLI(["http://localhost:4321/talk/", "--image-width", "640", "--mosaic", "overview.png", "--mosaic-width", "960"])),
    { imageWidth: 640, mosaicWidth: 960 },
  );
  assert.throws(() => parseCLI(["http://localhost:4321/talk/", "--mosaic", "overview.jpg"]), /\.png file/);
  assert.throws(() => parseCLI(["http://localhost:4321/talk/", "--image-width", "1281"]), /no greater than 1280/);
  assert.throws(() => parseCLI(["http://localhost:4321/talk/", "--mosaic-width", "960"]), /requires --mosaic/);
  assert.throws(() => parseCLI(["http://localhost:4321/talk/", "--mosaic", "overview.png", "--mosaic-width", "0"]), /positive integer/);
  assert.throws(() => parseCLI([]), /URL is required/);
  assert.throws(() => parseCLI(["javascript:alert(1)"]), /must use/);
  assert.throws(() => parseCLI(["https://example.test/", "--theme", "sepia"]), /--theme must be light or dark/);
  assert.throws(() => parseCLI(["https://example.test/", "--max-steps", "0"]), /positive integers/);
});

test("browser color scheme is applied to the context before navigation", async () => {
  let contextOptions, navigated = false;
  const page = {
    on() {},
    setDefaultTimeout() {},
    async goto() { navigated = true; return { ok: () => true }; },
  };
  const chromium = {
    async launch() {
      return {
        async newPage(options) { contextOptions = options; return page; },
        async close() {},
      };
    },
  };
  await withBrowserPage({ url: "https://example.test/", chromium, theme: "dark" }, () => "captured");
  assert.equal(contextOptions.colorScheme, "dark");
  assert.equal(navigated, true);
});

test("selection follows stable ids and rejects unknown ids before walking", () => {
  const slides = [{ index: 0, id: "a" }, { index: 1, id: "b" }];
  assert.deepEqual(selectSlides(slides, ["b", "a", "b"]), [slides[1], slides[0]]);
  assert.equal(selectSlides(slides), slides);
  assert.throws(() => selectSlides(slides, ["typo"]), /Unknown slide id "typo"/);
});

test("screenshot links disable kiosk lobby, embed and presenter modes in query and hash", () => {
  const url = new URL(screenshotURL("https://example.test/talk/?kiosk=1&voice=1&presenter=peer&viewport=1920x1080#later&embed=1&kiosk=1&cc=1&motion=1&skin=space%20skin"));
  assert.equal(url.searchParams.get("kiosk"), null);
  assert.equal(url.searchParams.get("presenter"), null);
  assert.equal(url.searchParams.get("motion"), "0");
  assert.equal(url.searchParams.get("viewport"), "1920x1080");
  assert.equal(url.hash, "#later&skin=space%20skin");
  assert.equal(new URL(screenshotURL("https://example.test/#kiosk=1&embed=1")).hash, "");
});

function fakePage(totals, reported = true, { failSettleAt, cause } = {}) {
  let index = 0, done = 0, settled = false, settleCount = 0;
  const shots = [], calls = [];
  const deck = {
    go(i, options) { done = i < index && !options?.restart ? totals[i] : 0; index = i; settled = false; calls.push(["go", i, options]); },
    state: () => ({ index, id: `s${index}`, steps: reported ? [done, totals[index]] : null, settled }),
    async whenSettled() {
      calls.push(["settle", index, done]);
      if (++settleCount === failSettleAt) throw cause;
      settled = true;
    },
    step() {
      settled = false;
      if (done < totals[index]) { done++; return true; }
      if (index + 1 < totals.length) { index++; done = 0; }
      return false;
    },
  };
  return {
    calls, shots, deck,
    async evaluate(fn, arg) {
      const previous = globalThis.window;
      globalThis.window = { CracktroDeck: { deck: () => deck } };
      try { return await fn(arg); } finally { globalThis.window = previous; }
    },
    async screenshot(options) { shots.push({ ...options, state: deck.state() }); },
  };
}

test("walking captures initial frames and actual steps, not a guessed key count", async () => {
  const page = fakePage([0, 3, 1]);
  const count = await captureSlides(page, [{ index: 0, id: "plain" }, { index: 1, id: "../../step slide" }, { index: 2, id: "last" }], { outDir: "screenshots", log() {} });
  assert.equal(count, 7);
  assert.deepEqual(page.shots.filter(s => s.state.index === 1).map(s => s.state.steps[0]), [0, 1, 2, 3]);
  assert.ok(page.shots.every(s => s.state.settled && s.animations === "disabled"));
  assert.ok(page.shots.every(s => !s.path.includes("../")));
  assert.equal(page.calls.filter(c => c[0] === "go").length, 3);
  assert.ok(page.calls.filter(c => c[0] === "go").every(c => c[2].restart));
});

test("walking reverse selection resets reverse-final entrances to forward initial state", async () => {
  const page = fakePage([2, 1]);
  page.deck.go(1);
  assert.equal(await captureSlides(page, [{ index: 1, id: "last" }, { index: 0, id: "first" }], { outDir: "screenshots", log() {} }), 5);
});

test("walking supports slides that consume steps without a steps indicator", async () => {
  const page = fakePage([2], false);
  assert.equal(await captureSlides(page, [{ index: 0, id: "unreported" }], { outDir: "screenshots", log() {} }), 3);
});

test("settle failures identify the slide and traversal phase while preserving the cause", async () => {
  for (const { id, totals, failSettleAt, phase } of [
    { id: "entry-slide", totals: [0], failSettleAt: 1, phase: "on entry" },
    { id: "advanced-slide", totals: [1], failSettleAt: 2, phase: "after step 1" },
    { id: "finishing-slide", totals: [0], failSettleAt: 2, phase: "while finishing" },
  ]) {
    const cause = new Error("runtime timeout");
    const page = fakePage(totals, true, { failSettleAt, cause });
    await assert.rejects(walkSlides(page, [{ index: 0, id }], { visit: async () => {} }), error => {
      assert.match(error.message, new RegExp(`Slide "${id}" failed to settle ${phase}: runtime timeout`));
      assert.equal(error.cause, cause);
      return true;
    });
  }
});

test("walking fails on unbounded onNext instead of looping forever", async () => {
  const page = fakePage([Infinity], false);
  await assert.rejects(captureSlides(page, [{ index: 0, id: "loop" }], { outDir: "screenshots", maxSteps: 2, log() {} }), /exceeded --max-steps=2/);
  assert.equal(page.shots.length, 3);
});

test("frame downsampling preserves the rendered layout and writes the requested pixel width", async t => {
  const dir = await mkdtemp(join(tmpdir(), "cracktro-resize-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "frame.png");
  await writeFile(path, "source");
  const originalImage = globalThis.Image, originalDocument = globalThis.document;
  const draws = [];
  globalThis.Image = class {
    naturalWidth = 1280;
    naturalHeight = 720;
    async decode() {}
  };
  globalThis.document = {
    createElement() {
      return {
        getContext: () => ({ drawImage: (...args) => draws.push(args) }),
        toDataURL: () => `data:image/png;base64,${Buffer.from("downsampled").toString("base64")}`,
      };
    },
  };
  let closed = false;
  const browser = { async newPage() {
    return { async evaluate(fn, args) { return fn(args); }, async close() { closed = true; } };
  } };
  try {
    await resizeFrames(browser, [{ path }], 640);
  } finally {
    if (originalImage === undefined) delete globalThis.Image;
    else globalThis.Image = originalImage;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
  assert.deepEqual(draws[0].slice(1), [0, 0, 640, 360]);
  assert.equal(await readFile(path, "utf8"), "downsampled");
  assert.equal(closed, true);
});

test("mosaic includes authored final builds and headers but omits built-in references only from tiles", async t => {
  const dir = await mkdtemp(join(tmpdir(), "cracktro-mosaic-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const page = fakePage([0, 2, 1, 0, 0, 0]);
  const slides = [{ index: 0, id: "title" }, { index: 1, id: "header", header: true },
    { index: 2, id: "bibliography" }, { index: 3, id: "ontology" },
    { index: 4, id: "bibliography-2" }, { index: 5, id: "ontology-2" }];
  const classes = [".cover", ".header", ".sources", ".concept", ".cr-bib-auto", ".cr-ontology"];
  Object.assign(page.deck, { kiosk() {}, tour() {}, motion() {}, list: () => slides,
    slides: slides.map(({ id, index }) => ({ id, el: { matches: selector => selector.includes(classes[index]) } })) });
  Object.assign(page, {
    on() {}, setDefaultTimeout() {}, async goto() {}, async waitForFunction() {},
    locator(selector) { assert.equal(selector, ".stage"); return { first: () => ({
      screenshot: async options => { await page.screenshot(options); await writeFile(options.path, "png"); },
    }) }; },
  });
  const tiles = [];
  let closed = 0;
  const compositor = {
    async evaluate(fn, arg) { if (arg) tiles.push(arg); },
    async screenshot({ path, type }) { assert.equal(type, "png"); assert.equal(path, join(dir, "all.png")); },
    async close() { closed++; },
  };
  let launches = 0, mosaicViewport;
  const browser = { async newPage(options) {
    if (!launches++) return page;
    mosaicViewport = options.viewport;
    return compositor;
  }, async close() { closed++; } };
  page.context = () => ({ browser: () => browser });
  const result = await shoot({ url: "https://example.test/", chromium: { launch: async () => browser }, outDir: dir, mosaic: join(dir, "all.png"), mosaicWidth: 960, log() {} });
  assert.deepEqual(result, { slides: 6, frames: 9 });
  assert.equal(mosaicViewport.width, 960);
  assert.deepEqual(tiles.map(tile => tile.label), ["1. title (step 0)", "2. header (step 2)",
    "3. bibliography (step 1)", "4. ontology (step 0)"]);
  assert.ok(page.shots.every(shot => shot.state.settled));
  assert.equal(closed, 2);
  launches = 0;
  tiles.length = 0;
  const args = parseCLI(["https://example.test/", "bibliography,ontology-2", "--refine", "--mosaic", join(dir, "all.png"), "--out", dir]);
  const subset = await shoot({ ...args, chromium: { launch: async () => browser }, log() {} });
  assert.deepEqual(subset, { slides: 2, frames: 3 });
  assert.deepEqual(tiles.map(tile => tile.label), ["3. bibliography (step 1)"]);
  launches = 0;
  await assert.rejects(shoot({ ...args, ids: ["bibliography-2"], chromium: { launch: async () => browser }, log() {} }),
    /only built-in reference slides/);
  assert.throws(() => parseCLI(["https://example.test/", "", "--refine", "--mosaic", "partial.png"]), /repair slide IDs/);
});

test("mosaic rejects empty or oversized inventories and closes its page on image failures", async () => {
  const browser = { async newPage() { assert.fail("must reject before launching"); } };
  await assert.rejects(writeMosaic(browser, [], "empty.png"), /empty deck/);
  await assert.rejects(writeMosaic(browser, Array(416), "huge.png"), /height limit/);
  let closed = false;
  const broken = { async newPage() { return { async evaluate() {}, async close() { closed = true; } }; } };
  await assert.rejects(writeMosaic(broken, [{ path: new URL("./missing-mosaic-frame.png", import.meta.url) }], join(tmpdir(), "missing-mosaic.png")), /ENOENT/);
  assert.equal(closed, true);
});

test("shoot rejects invalid dimensions before opening a browser", async () => {
  const chromium = { async launch() { assert.fail("must reject before launching"); } };
  await assert.rejects(shoot({ url: "https://example.test/", chromium, imageWidth: 0 }), /--image-width must be a positive integer/);
  await assert.rejects(shoot({ url: "https://example.test/", chromium, mosaicWidth: 960 }), /--mosaic-width requires --mosaic/);
});

test("the shared harness catches console and page errors from initial navigation through the visit", async () => {
  for (const phase of ["load", "visit"]) for (const type of ["console", "pageerror", "warning"]) {
    const listeners = new Map(), page = fakePage([0]);
    let closed = false;
    const emit = () => listeners.get(type === "pageerror" ? type : "console")({
      message: "page failed", type: () => type === "warning" ? "warning" : "error", text: () => "console failed",
    });
    Object.assign(page.deck, { kiosk() {}, tour() {}, motion() {}, list: () => [{ id: "s0", index: 0 }] });
    Object.assign(page, {
      on: (event, handler) => listeners.set(event, handler),
      setDefaultTimeout() {},
      async goto() { if (phase === "load") emit(); return { ok: () => true }; },
      async waitForFunction() {},
    });
    const chromium = { async launch() { return { newPage: async () => page, async close() { closed = true; } }; } };
    const run = () => withDeckPage({ chromium, url: "https://example.test/" }, async () => {
      if (phase === "visit") emit();
      return "visited";
    });
    if (type === "warning") assert.equal(await run(), "visited");
    else await assert.rejects(run(), type === "console" ? /Browser errors:\nconsole failed/ : /Browser errors:\npage failed/);
    assert.ok(closed, "Browser must close even after an error");
  }
});

test("loadPlaywright falls back to the global npm root, including @playwright/cli's bundled copy", async () => {
  const { copyFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const root = mkdtempSync(join(tmpdir(), "cracktro-global-"));
  try {
    const skill = join(root, "skill");
    mkdirSync(join(skill, "engine"), { recursive: true });
    mkdirSync(join(skill, "verify"));
    for (const file of ["verify/shoot.mjs", "debug.mjs", "is-main.mjs", "engine/debug.js"]) {
      copyFileSync(new URL(`../${file}`, import.meta.url), join(skill, file));
    }
    const pkg = join(root, "@playwright/cli/node_modules/playwright-core");
    mkdirSync(pkg, { recursive: true });
    writeFileSync(join(pkg, "package.json"), JSON.stringify({ name: "playwright-core", main: "index.js" }));
    writeFileSync(join(pkg, "index.js"), "exports.chromium = { fake: 'global' };");
    const { loadPlaywright: loadIsolatedPlaywright } = await import(pathToFileURL(join(skill, "verify/shoot.mjs")).href);
    const chromium = await loadIsolatedPlaywright(join(root, "project"), root);
    assert.equal(chromium.fake, "global");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const realBrowsers = [
  ["Chrome", ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"]],
  ["Edge", ["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"]],
].map(([name, paths]) => [name, paths.find(path => existsSync(path))]);
const realChromium = await loadPlaywright().catch(() => undefined);
const realSkip = !realChromium ? "Playwright is not installed" : realBrowsers.find(([, path]) => !path)?.[0] && `${realBrowsers.find(([, path]) => !path)[0]} is not installed`;
const profiles = async () => (await readdir(tmpdir())).filter(name => name.startsWith("playwright_chromiumdev_profile-"));

test("@browser real browser renders a complete scaffolded deck into one PNG", {
  skip: !realChromium && "Playwright is not installed", timeout: 60000,
}, async t => {
  const dir = await mkdtemp(join(tmpdir(), "cracktro-mosaic-browser-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const scaffold = spawnSync(process.execPath, [fileURLToPath(new URL("../scaffold.mjs", import.meta.url)), "--dir", "talk", "--minimal"], { cwd: dir, encoding: "utf8" });
  assert.equal(scaffold.status, 0, scaffold.stderr);
  await writeFile(join(dir, "talk", "deck", "first-idea.js"), `
window.CracktroDeck.slide({
  id: "first-idea",
  build: ({ h, reveal }) => {
    const el = h("section", { class: "slide minimal" },
      h("h2", {}, "Stepped content"),
      h("p", { "data-step": 1 }, "Alpha"),
      h("p", { "data-step": 2 }, "Beta"));
    return { group: "story", el, ...reveal(el, 2) };
  },
});
`);
  const server = await serve(dir);
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await launchBrowser(realChromium);
  t.after(() => browser.close());
  const mosaic = join(dir, "images", "deck.png");
  const result = await shoot({ url: `http://127.0.0.1:${server.address().port}/talk/`, browser, outDir: join(dir, "frames"), mosaic, log() {} });
  assert.equal(result.slides, 4, "title, band header, content and finale must all appear");
  assert.equal(result.frames, 6, "the content slide's two reveal steps must be captured");
  const png = await readFile(mosaic);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 984);
  assert.equal(png.readUInt32BE(20), 620);
  const page = await browser.newPage();
  try {
    const colors = await page.evaluate(async png => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      return [[6, 34], [498, 34], [6, 344], [498, 344]].map(([x, y]) =>
        [...ctx.getImageData(x + 240, y + 135, 1, 1).data]);
    }, png.toString("base64"));
    assert.ok(colors.every(pixel => pixel[3] === 255 && pixel.slice(0, 3).join(",") !== "36,41,47"), "every tile contains rendered slide pixels, not the mosaic background");
  } finally {
    await page.close();
  }
});

test("@browser real Chrome and Edge launches use distinct temporary profiles removed on close and navigation failure", { skip: realSkip, timeout: 60000 }, async () => {
  // Playwright places profiles in os.tmpdir(); isolate it from concurrent test files.
  const saved = { TMPDIR: process.env.TMPDIR, TEMP: process.env.TEMP, TMP: process.env.TMP, CHROME_PATH: process.env.CHROME_PATH };
  const root = await mkdtemp(join(tmpdir(), "cracktro-profiles-"));
  Object.assign(process.env, { TMPDIR: root, TEMP: root, TMP: root });
  try {
    const browsers = await Promise.all(realBrowsers.map(([, CHROME_PATH]) => launchBrowser(realChromium, { CHROME_PATH })));
    try {
      assert.equal((await profiles()).length, 2, "expected one temporary profile per concurrent browser");
    } finally {
      await Promise.all(browsers.map(browser => browser.close()));
    }
    assert.deepEqual(await profiles(), []);

    process.env.CHROME_PATH = realBrowsers[0][1];
    await assert.rejects(withBrowserPage({ url: "http://127.0.0.1:9/", timeout: 5000, chromium: realChromium }, () => assert.fail("must not visit")));
    assert.deepEqual(await profiles(), []);
  } finally {
    for (const [key, value] of Object.entries(saved)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    await rm(root, { recursive: true, force: true });
  }
});
