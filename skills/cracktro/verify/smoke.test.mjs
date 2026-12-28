import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkSlides, parseCLI, smoke } from "./smoke.mjs";
import { loadPlaywright } from "./shoot.mjs";
import { findChrome } from "../perf/perf.mjs";
import { walk } from "./walk.mjs";
import { main as rank } from "../story/rank.mjs";

test("smoke CLI parses deck URL, optional slide ids, and timeout without a browser", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./smoke.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /No packages are installed/);
  assert.equal(parseCLI(["https://example.test/talk/", "--timeout", "123"]).timeout, 123);
  assert.deepEqual(parseCLI(["https://example.test/talk/", "intro,outro", "bonus"]), {
    url: "https://example.test/talk/",
    ids: ["intro", "outro", "bonus"],
    timeout: 10000,
  });
  for (const args of [[], ["file:///deck/index.html"], ["https://example.test", "--timeout", "0"]]) {
    assert.throws(() => parseCLI(args));
  }
});

test("smoke rejects empty decks and invalid ids before browser navigation", async () => {
  const page = { evaluate() { assert.fail("Should validate ids first"); } };
  await assert.rejects(checkSlides(page, []), /no slides/);
  await assert.rejects(checkSlides(page, [{ id: " " }]), /nonempty stable id/);
  await assert.rejects(checkSlides(page, [{ id: "intro" }, { id: "intro" }]), /Duplicate slide id/);
});

test("@browser smoke exercises real static runtime hash links and detects browser failures", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); } catch (error) {
    t.skip(`Browser prerequisite unavailable: ${error.message}`);
    return;
  }
  const chrome = findChrome() || chromium.executablePath();
  if (!existsSync(chrome)) {
    t.skip(`Browser prerequisite unavailable: no Chromium at ${chrome}; set CHROME_PATH.`);
    return;
  }
  const driver = chromium;
  chromium = { launch: options => driver.launch({ ...options, executablePath: chrome }) };
  const engineFiles = new Map(["runtime.js", "soundtrack.js", "operators/Ambient.js", "worker/expression.js"].map(file =>
    [`/${file}`, readFileSync(new URL(`../engine/${file}`, import.meta.url))]));
  const server = createServer((req, res) => {
    if (engineFiles.has(req.url)) {
      res.setHeader("Content-Type", "text/javascript");
      return res.end(engineFiles.get(req.url));
    }
    if (req.url === "/talk/deck/title.js") {
      res.setHeader("Content-Type", "text/javascript");
      return res.end('CracktroDeck.h("div", null, "Title");');
    }
    if (req.url === "/favicon.ico") {
      res.writeHead(204);
      return res.end();
    }
    if (new URL(req.url, "http://localhost").pathname === "/not-found/") {
      res.writeHead(404);
      return res.end("missing");
    }
    const mode = new URL(req.url, "http://localhost").searchParams.get("mode");
    res.setHeader("Content-Type", "text/html");
    res.end(`<!doctype html><link rel="icon" href="data:,"><body><script type="module" src="/runtime.js"></script>
<template id="art"><svg><rect width="10" height="10"/><foreignObject width="10" height="10"><div><custom-label>Label</custom-label><unknownhtml>HTML</unknownhtml></div></foreignObject></svg></template>
${mode === "exception" ? '<script type="module" src="./deck/title.js"></script>' : ""}
<script type="module">
${mode === "console" ? 'console.error("startup console failure");' : ""}
const { h } = CracktroDeck;
const svg = document.getElementById("art").content.firstElementChild;
CracktroDeck.create({
  slides: ["intro", "last slide"].map(id => ({
    id, group: "main", el: h("section", { class: "slide" }, h("h1", {}, id), id === "last slide" ? svg : null),
    enter() {
      if (id !== "last slide") return;
      ${mode === "enter" ? 'console.error("slide entry failure");' : ""}
      ${mode === "svg-root" ? 'this.el.append(document.createElement("svg"));' : ""}
      ${mode === "svg-child" ? 'svg.append(document.createElement("rect"));' : ""}
      ${mode === "svg-nested" ? 'svg.querySelector("div").append(document.createElement("svg"));' : ""}
      ${mode === "dom-string" ? 'this.el.append(String(h("div", {})));' : ""}
    },
    ${mode === "steps-missing" ? '...(id === "last slide" ? { onNext: () => false } : {}),' : ""}
    ${mode === "no-enter" ? '...(id === "last slide" ? { enter: undefined, onNext: () => false, onPrev: () => false, steps: () => [0, 0] } : {}),' : ""}
    ${mode === "steps-tuple" ? '...(id === "last slide" ? { onNext: () => false, onPrev: () => false, steps: () => [2, 1] } : {}),' : ""}
  })),
  themes: { main: { light: false } }
});
${mode === "broken" ? 'addEventListener("hashchange", () => { if (location.hash.includes("last")) CracktroDeck.deck().go(0); });' : ""}
</script>`);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/talk/`;
  const run = suffix => smoke({ url: url + suffix, timeout: 5000, chromium, log() {} });
  assert.deepEqual(await run(""), { slides: 2 });
  assert.deepEqual(await smoke({ url: `${url}?mode=enter`, ids: ["intro"], timeout: 5000, chromium, log() {} }), { slides: 1 });
  await assert.rejects(smoke({ url: `${url}?mode=enter`, ids: ["last slide"], timeout: 5000, chromium, log() {} }), /slide entry failure/);
  await assert.rejects(smoke({ url, ids: ["missing"], timeout: 5000, chromium, log() {} }), /Unknown slide id "missing"/);
  for (const [mode, message] of [
    ["console", /startup console failure/],
    ["exception", /Cannot convert undefined or null to object \(deck\/title\.js:1:\d+\)/],
    ["enter", /slide entry failure/],
    ["broken", /Slide id "last slide" did not resolve/],
    ["svg-root", /Slide id "last slide".*<svg>.*namespace/],
    ["svg-child", /Slide id "last slide".*<rect>.*namespace/],
    ["svg-nested", /Slide id "last slide".*<svg>.*namespace/],
    ["dom-string", /Slide id "last slide".*stringified DOM node.*\[object HTMLDivElement\]/],
    ["steps-missing", /Slide id "last slide".*invalid stepped-slide contract: missing steps, onPrev\(\)/],
    ["steps-tuple", /Slide id "last slide".*invalid stepped-slide contract: steps\(\) returned invalid tuple/],
  ]) {
    await assert.rejects(run(`?mode=${mode}`), message);
  }
  await assert.rejects(smoke({ url: new URL("/not-found/", url).href, chromium, log() {} }), /HTTP 404/);
  const noEnter = `${url}?mode=no-enter`;
  const missingEnter = /Slide id "last slide" has an invalid stepped-slide contract: missing enter\(\)/;
  assert.deepEqual(await walk({ url: noEnter, ids: ["intro"], chromium, log() {} }), { slides: 1, frames: 1 });
  await assert.rejects(walk({ url: noEnter, chromium, log() {} }), missingEnter);
  const browser = await chromium.launch({ headless: true });
  try {
    await assert.rejects(rank(["liveness", "--url", noEnter], () => {}, { browser }), missingEnter);
  } finally {
    await browser.close();
  }
});
