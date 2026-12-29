import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
import { TEST_STORAGE_ARGS } from "../perf/perf.mjs";

const pdf = readFileSync(new URL("./pdf.js", import.meta.url), "utf8");
const runtime = readFileSync(new URL("./runtime.js", import.meta.url), "utf8");
const fixture = readFileSync(new URL("./pdf.browser.fixture.html", import.meta.url), "utf8");
const script = readFileSync(new URL("./pdf.browser.fixture.js", import.meta.url), "utf8");

function launch(workspace) {
  const proc = spawn(process.env.CHROME_PATH, [
    "--headless=new", "--remote-debugging-pipe", "--no-first-run", "--no-default-browser-check",
    ...TEST_STORAGE_ARGS,
    `--user-data-dir=${join(workspace, "profile")}`, `--crash-dumps-dir=${join(workspace, "crashes")}`,
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
  let serial = 0, buffer = "", stderr = "", dead = null;
  const pending = new Map(), listeners = new Set();
  proc.stderr.on("data", data => stderr = (stderr + data).slice(-2000));
  proc.stdio[3].on("error", () => {});
  proc.stdio[4].on("data", data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id) {
        const request = pending.get(message.id);
        if (request) {
          pending.delete(message.id);
          clearTimeout(request.timer);
          message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
        }
      } else for (const listener of listeners) listener(message);
    }
  });
  const exited = new Promise(done => proc.once("close", done));
  const fail = error => {
    dead = error;
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(error);
    }
    pending.clear();
  };
  proc.on("error", fail);
  proc.on("exit", () => fail(new Error(`Chromium exited: ${stderr}`)));
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    const id = ++serial;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}; ${stderr}`));
    }, 30000);
    pending.set(id, { resolve, reject, timer });
    proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
  return {
    send, listeners,
    async close() {
      await send("Browser.close").catch(() => {});
      proc.kill();
      await exited;
    },
  };
}

test("PDF pictures preserve styles and assets and a failed export retries with srcdoc blocked", {
  skip: !process.env.CHROME_PATH && "Set CHROME_PATH to run the optional real-browser checks",
  timeout: 30000,
}, async () => {
  const workspace = join(tmpdir(), `.cr-pdf-${randomBytes(4).toString("hex")}`);
  mkdirSync(workspace);
  const server = createServer(async (req, res) => {
    if (/^\/fonts\/(MonaSansVF|MonaspaceNeonVF)\.(woff2?|pdf\.json)$/.test(req.url)) {
      res.setHeader("Content-Type", req.url.endsWith(".json") ? "application/json" : `font/${req.url.split(".").pop()}`);
      return res.end(readFileSync(new URL(`.${req.url}`, import.meta.url)));
    }
    if (req.url === "/pdf-picture.html") {
      res.setHeader("Content-Type", "text/html");
      return res.end(fixture);
    }
    if (req.url === "/pdf.js" || req.url === "/runtime.js") {
      res.setHeader("Content-Type", "text/javascript");
      return res.end(req.url === "/pdf.js" ? pdf : runtime);
    }
    if (req.url === "/pdf-picture.js") {
      res.setHeader("Content-Type", "text/javascript");
      return res.end(script);
    }
    if (["/graph.js", "/ontology.js", "/msagl.js"].includes(req.url)) {
      res.setHeader("Content-Type", "text/javascript");
      if (req.url === "/ontology.js") await new Promise(resolve => setTimeout(resolve, 350));
      return res.end(readFileSync(new URL(`.${req.url}`, import.meta.url)));
    }
    if (req.url === "/stripes.png") {
      res.setHeader("Content-Type", "image/png");
      // Two pixels: red, green.
      return res.end(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DA8J8BAAf/Af8Bf4mnAAAAAElFTkSuQmCC", "base64"));
    }
    if (req.url?.startsWith("/pdf-picture.svg?")) {
      res.setHeader("Content-Type", "image/svg+xml");
      return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="#e24a36"/></svg>');
    }
    res.statusCode = 404;
    res.end("Not found");
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const browser = launch(workspace);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("Page.enable");
    await send("DOM.enable");
    const loaded = new Promise((done, reject) => {
      const timer = setTimeout(() => {
        browser.listeners.delete(listener);
        reject(new Error("PDF picture fixture did not load"));
      }, 10000);
      const listener = event => {
        if (event.sessionId === sessionId && event.method === "Page.loadEventFired") {
          clearTimeout(timer);
          browser.listeners.delete(listener);
          done();
        }
      };
      browser.listeners.add(listener);
    });
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/pdf-picture.html` });
    await loaded;
    const deadline = Date.now() + 10000;
    let result;
    while (Date.now() < deadline) {
      const { root } = await send("DOM.getDocument", { depth: 1 });
      const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "#result" });
      const { attributes } = await send("DOM.getAttributes", { nodeId });
      const status = attributes[attributes.indexOf("data-status") + 1];
      if (status === "done" || status === "error") {
        const value = attributes[attributes.indexOf("data-result") + 1];
        if (status === "error") throw new Error(value);
        result = JSON.parse(value);
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.ok(result, "PDF picture fixture did not finish");
    assert.equal(result.compatMode, "CSS1Compat");
    assert.match(result.stageStyle, /border-top-left-radius:3px/);
    assert.equal(result.literal, result.url);
    assert.deepEqual(result.selected, ["4"], "pictures keep the live select choice");
    assert.deepEqual(result.checked, [true, false, true, false], "pictures keep current checkbox and radio states, not their defaults");
    assert.match(result.imageSrc, /^data:image\/svg\+xml/);
    assert.match(result.backgroundImage, /background-image:url\("data:image\/svg\+xml/);
    assert.deepEqual(result.backgroundPixel, [226, 74, 54, 255]);
    assert.deepEqual(result.imagePixel, [226, 74, 54, 255]);
    assert.deepEqual(result.pseudoPixel, [31, 136, 61, 255]);
    assert.match(result.missingFont, /PDF export failed: could not embed font MonaSans/);
    assert.deepEqual(result.fonts, ["MonaSans", "MonaspaceNeon"]);
    assert.match(result.missing, /PDF export failed: One: could not embed image "generated"/);
    assert.match(result.failure, /PDF export failed: One: the slide picture did not load/);
    assert.match(result.retry, /Downloaded .+ \(3 pages,/);
    assert.equal(result.pages, 3);
    assert.ok(result.referencePaper > 20000 && result.referenceInk > 100, "bibliography page contains visible paper and reference text");
    assert.ok(result.graphInk > 100, "ontology page contains the graph, even on first entry");
    assert.deepEqual(result.labels, ["Made by AI", "Made by AI", null]);
    assert.ok(result.green > 220, "PDF shows the focused green half");
    assert.ok(result.white > 100 && result.dark > 4000, "PDF preserves disclosure ink and backing");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
    rmSync(workspace, { recursive: true, force: true });
  }
});
