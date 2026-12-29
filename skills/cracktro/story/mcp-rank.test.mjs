import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { createServer, request } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bootstrap, parseCLI, startBridge } from "./mcp-rank.mjs";
import { captureRank, rankBrowser } from "./rank-browser.mjs";
import { extractURL, main } from "./rank.mjs";

test("Rank defaults to MCP in the GitHub sandbox and keeps local drivers explicit", async () => {
  assert.equal(rankBrowser(undefined, { ADC_SANDBOX_ID: "sandbox" }), "mcp");
  assert.equal(rankBrowser(undefined, { PLAYWRIGHT_MCP_SANDBOX: "true" }), "mcp");
  assert.equal(rankBrowser(undefined, {}), "playwright");
  assert.equal(rankBrowser("chrome", {}), "chrome");
  assert.throws(() => rankBrowser("unknown"), /--browser/);
  await assert.rejects(main(["signals", "--extract", "records.json", "--browser", "mcp"]), /--browser requires/);
});

test("MCP bridge accepts only uncredentialed loopback previews", () => {
  const args = ["--slides", "slides.md", "--out", "out", "--url"];
  for (const url of ["https://example.com", "http://example.com", "http://user@localhost/"]) {
    assert.throws(() => parseCLI([...args, url]), /loopback/);
  }
  assert.equal(parseCLI([...args, "http://127.0.0.1:1234/?motion=0"]).url.search, "?motion=1");
});

test("bootstrap appends external engine scripts without preceding import maps", () => {
  const html = bootstrap("<head><script type=\"importmap\">{}</script></head><body></body>", ["s"], "a".repeat(64), 1000);
  assert.match(html, /<script type="module" src="\/\.well-known\/cracktro\/mcp-rank\/extractor\.js"><\/script>/);
  assert.ok(html.indexOf("/errors.js") >= 0 && html.indexOf("/errors.js") < html.indexOf("importmap"));
  assert.ok(html.indexOf("runner.js?") > html.indexOf("importmap"));
  assert.ok(html.indexOf("runner.js?") < html.indexOf("</body>"));
  assert.ok(!html.includes("<script>"));
});

test("browser runner posts the reviewed extractor and capture results with the Chromium build", async t => {
  const saved = { window: globalThis.window, location: globalThis.location, fetch: globalThis.fetch };
  const requests = [];
  const { promise: completed, resolve: finish } = Promise.withResolvers();
  globalThis.location = { origin: "http://127.0.0.1:1234" };
  globalThis.window = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    matchMedia: () => ({ matches: true }),
    CracktroRankErrors: [],
    navigator: { userAgentData: { getHighEntropyValues: async () => ({ fullVersionList: [{ brand: "Chromium", version: "150.0.1.2" }] }) } },
    CracktroDeck: { deck: () => ({
      async whenSettled() {
        await Promise.resolve();
        requests.push({ url: "settled" });
      },
    }) },
    CracktroRank: {
      extract: async ({ only }) => only.map(id => ({ id })),
      capture: async ids => {
        requests.push({ url: "captured" });
        return { saved: ids, indeterminate: [] };
      },
    },
  };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body), version: options.headers["X-Rank-Browser"] });
    if (!url.endsWith("/records.json")) finish();
    return { ok: true };
  };
  try {
    await import("./mcp-rank-runner.js?ids=%5B%22s%22%5D&token=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&timeout=1000");
    await completed;
    assert.deepEqual(requests.map(request => request.url.split("/").pop()), ["records.json", "captured", "settled", "capture-result.json"]);
    assert.deepEqual(requests[0].body, [{ id: "s" }]);
    assert.equal(requests[0].version, "150.0.1.2");
    globalThis.window.CracktroRankErrors.push("startup failure");
    t.mock.method(console, "error", () => {});
    await import("./mcp-rank-runner.js?ids=%5B%5D&extractOnly=1&token=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&timeout=1000");
    assert.match(requests.at(-1).body.message, /Browser errors:.*startup failure/s);
  } finally {
    globalThis.window = saved.window;
    globalThis.location = saved.location;
    globalThis.fetch = saved.fetch;
  }
});

test("live Rank drivers reject invalid hooks exposed when extraction builds a lazy slide", async t => {
  const saved = { window: globalThis.window, location: globalThis.location, fetch: globalThis.fetch };
  t.after(() => Object.assign(globalThis, saved));
  t.mock.method(console, "error", () => {});
  const deck = { list: () => [{ id: "s", index: 0 }], slides: [{}] };
  globalThis.window = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    matchMedia: () => ({ matches: true }), navigator: {}, CracktroRankErrors: [],
    CracktroDeck: { deck: () => deck },
    CracktroRank: { async extract() {
      deck.slides[0] = { enter() {}, steps() {}, onNext() {} };
      return [{ id: "s" }];
    } },
  };
  const issue = /Slide id "s".*missing onPrev\(\)/;
  const page = {
    on() {}, setDefaultTimeout() {}, async goto() {}, async waitForFunction() {}, async addScriptTag() {},
    evaluate: (fn, arg) => fn(arg),
  };
  const browser = { newPage: async () => page };
  await assert.rejects(extractURL({ browser, url: "http://localhost/", ids: ["s"], checkHooks: true }), issue);

  deck.slides[0] = {};
  globalThis.location = { origin: "http://127.0.0.1:1234" };
  const first = Promise.withResolvers();
  globalThis.fetch = async (url, { body }) => {
    first.resolve({ url, message: JSON.parse(body).message });
    return { ok: true };
  };
  await import("./mcp-rank-runner.js?ids=%5B%22s%22%5D&extractOnly=1&hooks=1&token=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&timeout=1000");
  const post = await first.promise;
  assert.match(post.url, /\/error\.json$/);
  assert.match(post.message, issue);
});

async function preview(t, handler) {
  const dir = await mkdtemp(join(tmpdir(), "mcp-rank-"));
  const upstream = createServer(handler ?? ((req, res) => {
    res.writeHead(200, { "content-type": "text/html" }).end("<head><script src=\"deck.js\"></script></head>");
  }));
  await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => upstream.close(resolve)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md");
  await writeFile(slides, "# Slides\n\n## Slides\n\n### S {#s}\n\n#### Summary\n\nOne.\n\n#### Keywords\n\nk\n\n#### Captions\n\n- c\n- d\n");
  const out = join(dir, "out");
  const options = parseCLI(["--slides", slides, "--out", out, "--url", `http://127.0.0.1:${upstream.address().port}/`]);
  return options;
}

async function receiver(url) {
  const page = await (await fetch(url)).text();
  const token = /token=([a-f0-9]{64})/.exec(page)[1];
  const origin = new URL(url).origin;
  const post = (name, body, headers = { origin }) => fetch(`${origin}/.well-known/cracktro/mcp-rank/${token}/${name}`, {
    method: "POST", headers, body,
  });
  const records = [{ id: "s", heading: "S", final: "steps", motion: { reduced: false, accessibility: false }, stepMotion: {} }];
  return { page, post, records, origin };
}

async function fixture(t) {
  const options = await preview(t);
  const bridge = await startBridge(options, { log: () => {} });
  return { bridge, out: options.out, ...await receiver(bridge.url) };
}

test("Rank bridge only forwards origin-form asset paths to the configured preview", async t => {
  const seen = [];
  const options = await preview(t, (req, res) => {
    seen.push([req.headers.host, req.method, req.url]);
    res.writeHead(200, { "content-type": "text/javascript" }).end("export {};");
  });
  const bridge = await startBridge(options);
  const closed = assert.rejects(bridge.done, /closed before extraction/);
  t.after(() => { bridge.close(); return closed; });
  const { origin, host } = new URL(bridge.url);
  for (const path of [`${origin}/deck.js`, `//${host}/deck.js`, "/folder/..//deck.js"]) {
    const status = await new Promise((resolve, reject) => {
      request(origin, { path }, res => {
        res.resume();
        resolve(res.statusCode);
      }).on("error", reject).end();
    });
    assert.equal(status, 400, path);
  }
  const asset = "/runtime/deck.js?v=1%202";
  assert.equal(await (await fetch(origin + asset)).text(), "export {};");
  assert.equal((await fetch(origin + asset, { method: "HEAD" })).headers.get("content-type"), "text/javascript");
  assert.deepEqual(seen, [[options.url.host, "GET", asset], [options.url.host, "HEAD", asset]]);
});

test("Rank bridge rejects preview redirects without following them", async t => {
  const seen = [];
  const options = await preview(t, (req, res) => {
    seen.push(req.url);
    res.writeHead(302, { location: "/elsewhere" }).end();
  });
  const bridge = await startBridge(options);
  const failure = assert.rejects(bridge.done, /Preview redirects/);
  assert.equal((await fetch(bridge.url)).status, 500);
  await failure;
  assert.deepEqual(seen, ["/?motion=1"]);
});

for (const stop of ["timeout", "close", "client abort"]) {
  test(`Rank bridge releases stalled preview connections on ${stop}`, { timeout: 3000 }, async t => {
    const started = Promise.withResolvers(), disconnected = Promise.withResolvers();
    // Wait for the proxy to receive bytes, not just for the preview to send them.
    const responses = channel("http.client.response.finish");
    const onResponse = ({ response }) => response.once("data", started.resolve);
    responses.subscribe(onResponse);
    t.after(() => responses.unsubscribe(onResponse));
    const preview = createServer((req, res) => {
      res.once("close", disconnected.resolve);
      if (stop === "close") started.resolve();
      else res.write("partial page");
    });
    await new Promise(resolve => preview.listen(0, "127.0.0.1", resolve));
    t.after(() => { preview.close(); preview.closeAllConnections(); });
    if (stop === "timeout") t.mock.timers.enable({ apis: ["setTimeout"] });
    const url = `http://127.0.0.1:${preview.address().port}/`;
    const bridge = await startBridge({ url, ids: ["s"], timeout: 1 });
    const failure = assert.rejects(bridge.done, stop === "timeout" ? /Timed out/ : /closed before extraction/);
    const closed = Promise.withResolvers();
    const client = request(bridge.url).on("error", () => {}).on("close", closed.resolve);
    t.after(() => { bridge.close(); client.destroy(); });
    client.end();
    await started.promise;
    if (stop === "timeout") t.mock.timers.tick(60_001);
    else if (stop === "close") bridge.close();
    else client.destroy();
    await Promise.all([closed.promise, disconnected.promise]);
    bridge.close();
    await failure;
  });
}

test("Rank MCP sends handoff to stderr and returns raw records without waiting for JPEGs", async t => {
  const { url } = await preview(t);
  const { promise, resolve } = Promise.withResolvers();
  const output = [];
  const result = main(["extract", "--browser", "mcp", "--url", url.href], line => output.push(line), { notify: resolve });
  const target = (await promise).split(" ").at(-1);
  const { page, post, records } = await receiver(target);
  assert.match(page, /extractOnly=1/);
  await post("records.json", JSON.stringify(records));
  assert.equal(await result, 0);
  assert.deepEqual(JSON.parse(output.join("")), records);
});

test("playwright-cli drives a private named session and closes it on navigation failure", async t => {
  const { url } = await preview(t);
  const calls = [];
  const exec = async (_, args) => {
    const command = args.slice(args.findIndex(arg => arg.startsWith("-s=")));
    calls.push(command);
    return { stdout: command[1] === "goto" ? "### Error\nnavigation failed" : "" };
  };
  await assert.rejects(captureRank("playwright-cli", { url, timeout: 1000 }, undefined, { exec }), /navigation failed/);
  assert.deepEqual(calls.map(args => args[1]), ["open", "resize", "goto", "close"]);
  assert.equal(new Set(calls.map(args => args[0])).size, 1);
  assert.deepEqual(calls[1].slice(2), ["1280", "720"]);
  assert.match(calls[2][2], /^http:\/\/127\.0\.0\.1:\d+\/\?motion=1$/);
});

test("direct Chrome drives the same extraction over a private CDP pipe and closes", async t => {
  const { url } = await preview(t);
  let closed = false;
  const chrome = {
    findChrome: () => "test",
    launch: () => ({
      async send(method, params) {
        if (method === "Page.navigate") {
          const { post, records, page } = await receiver(params.url);
          assert.match(page, /hooks=1/);
          await post("records.json", JSON.stringify(records));
        }
        return {};
      },
      async close() { closed = true; },
    }),
  };
  const result = await captureRank("chrome", { url, timeout: 1000, checkHooks: true }, undefined, { chrome });
  assert.equal(result.records[0].id, "s");
  assert.equal(closed, true);
});

test("MCP bridge validates, receives and saves complete extraction and captures", async t => {
  const { bridge, out, post, records, origin } = await fixture(t);
  assert.equal((await post("records.json", JSON.stringify(records), { origin: "http://evil.test" })).status, 403);
  assert.equal((await post("s.jpg", "data:image/jpeg;base64,/9j/2Q==")).status, 400);
  assert.equal((await post("records.json", JSON.stringify(records))).status, 200);
  assert.equal((await post("records.json", JSON.stringify(records))).status, 400);
  assert.equal((await post("s.jpg", "data:image/jpeg;base64,/9j/2Q==")).status, 200);
  assert.equal((await post("capture-result.json", JSON.stringify({ saved: ["s"], indeterminate: [] }))).status, 200);
  await bridge.done;
  assert.deepEqual(JSON.parse(await readFile(join(out, "records.json"), "utf8")), records);
  assert.deepEqual(await readFile(join(out, "s.jpg")), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  assert.ok(origin.startsWith("http://127.0.0.1:"));
});

test("MCP bridge fails closed for reduced motion", async t => {
  const { bridge, post, records } = await fixture(t);
  records[0].motion.reduced = true;
  const failure = assert.rejects(bridge.done, /reduced motion/);
  assert.equal((await post("records.json", JSON.stringify(records))).status, 500);
  await failure;
});

test("MCP bridge fails closed for missing captures", async t => {
  const { bridge, post, records } = await fixture(t);
  assert.equal((await post("records.json", JSON.stringify(records))).status, 200);
  const failure = assert.rejects(bridge.done, /coverage/);
  assert.equal((await post("capture-result.json", JSON.stringify({ saved: [], indeterminate: ["s"] }))).status, 500);
  await failure;
});

test("heading drift blocks completion but retains the raw extract for liveness", async t => {
  const { bridge, out, post, records } = await fixture(t);
  records[0].heading = "Drift";
  assert.equal((await post("records.json", JSON.stringify(records))).status, 200);
  assert.equal((await post("s.jpg", "data:image/jpeg;base64,/9j/2Q==")).status, 200);
  const failure = assert.rejects(bridge.done, /rendered heading/);
  assert.equal((await post("capture-result.json", JSON.stringify({ saved: ["s"], indeterminate: [] }))).status, 200);
  await failure;
  assert.deepEqual(JSON.parse(await readFile(join(out, "records.json"), "utf8")), records);
});
