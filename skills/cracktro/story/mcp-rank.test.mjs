import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bootstrap, parseCLI, startBridge } from "./mcp-rank.mjs";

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
  assert.ok(html.indexOf("runner.js?") > html.indexOf("importmap"));
  assert.ok(html.indexOf("runner.js?") < html.indexOf("</body>"));
  assert.ok(!html.includes("<script>"));
});

test("browser runner polls the reviewed extractor and posts both results", async () => {
  const saved = { window: globalThis.window, location: globalThis.location, fetch: globalThis.fetch };
  const requests = [];
  let phase;
  let finish;
  const completed = new Promise(resolve => { finish = resolve; });
  globalThis.location = { origin: "http://127.0.0.1:1234" };
  globalThis.window = {
    CracktroDeck: { deck: () => ({}) },
    CracktroRank: {
      start: () => { phase = "records"; },
      shoot: () => { phase = "captures"; },
      state: () => ({ done: true, at: 0, total: 1 }),
      result: () => phase === "records" ? [{ id: "s" }] : { saved: ["s"], indeterminate: [] },
    },
  };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body) });
    if (url.endsWith("/capture-result.json")) finish();
    return { ok: true };
  };
  try {
    await import("./mcp-rank-runner.js?ids=%5B%22s%22%5D&token=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&timeout=1000");
    await Promise.race([completed, new Promise((_, reject) => setTimeout(() => reject(new Error("runner timed out")), 1500))]);
    assert.deepEqual(requests.map(request => request.url.split("/").pop()), ["records.json", "capture-result.json"]);
    assert.deepEqual(requests[0].body, [{ id: "s" }]);
  } finally {
    globalThis.window = saved.window;
    globalThis.location = saved.location;
    globalThis.fetch = saved.fetch;
  }
});

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "mcp-rank-"));
  const upstream = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html" }).end("<head><script src=\"deck.js\"></script></head>");
  });
  await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => upstream.close(resolve)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const slides = join(dir, "slides.md");
  await writeFile(slides, "# Slides\n\n## Slides\n\n### S {#s}\n\n#### Summary\n\nOne.\n\n#### Keywords\n\nk\n\n#### Captions\n\n- c\n- d\n");
  const out = join(dir, "out");
  const options = parseCLI(["--slides", slides, "--out", out, "--url", `http://127.0.0.1:${upstream.address().port}/`]);
  const bridge = await startBridge(options, { log: () => {} });
  const page = await (await fetch(bridge.url)).text();
  const token = /token=([a-f0-9]{64})/.exec(page)[1];
  const origin = new URL(bridge.url).origin;
  const post = (name, body, headers = { origin }) => fetch(`${origin}/.well-known/cracktro/mcp-rank/${token}/${name}`, {
    method: "POST", headers, body,
  });
  const records = [{ id: "s", heading: "S", final: "steps", motion: { reduced: false, accessibility: false }, stepMotion: {} }];
  return { bridge, out, post, records, origin };
}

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
