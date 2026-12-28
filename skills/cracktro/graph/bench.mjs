#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Measures how fast precomputed graph layouts load and reach their first frame in Chrome (see graph.md).
//
//   node graph/bench.mjs [layout files...] [--runs <n>] [--mbps <n>] [--renderer webgl|svg] [--engine <graph.js>]
//
// Defaults to the #feature-graph demo layout (engine/assets/graph/gh-aw-go.layout.cgl); pass a JSON copy too
// (node graph/layout.mjs <layout.cgl> --out <layout.json>) to compare formats. Each file is served gzip-compressed (as
// most static hosts do), decoded with CracktroGraph.decodeLayout and drawn by a fresh viewer; the report gives the
// median of --runs (default 7) for: fetch (network and body), decode (JSON.parse or the packed decoder), view (viewer
// build: geometry, GPU buffers, shaders) and frame (the next animation frame, waiting for the GPU with a readPixels).
// --mbps throttles the network (for example 40 for a fast 4G link); the default is unthrottled loopback.
// --engine benchmarks another graph.js (for example the previous release's) against the same files.
// Needs Chrome or Chromium (CHROME_PATH).
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { findChrome, launch } from "../perf/perf.mjs";

const ENGINE = new URL("../engine/", import.meta.url);
const DEFAULTS = ["gh-aw-go.layout.cgl"].map(f => fileURLToPath(new URL(`assets/graph/${f}`, ENGINE)));

export function parseArgs(argv) {
  const o = { files: /** @type {string[]} */ ([]), runs: 7, mbps: 0, renderer: "webgl", engine: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--runs") o.runs = Math.max(1, Number(argv[++i]) | 0);
    else if (a === "--mbps") o.mbps = Number(argv[++i]) || 0;
    else if (a === "--renderer") o.renderer = argv[++i];
    else if (a === "--engine") o.engine = resolve(argv[++i]);
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else o.files.push(resolve(a));
  }
  if (!o.files.length) o.files = DEFAULTS.filter(f => existsSync(f));
  return o;
}

const median = (/** @type {number[]} */ a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

export async function bench(argv = process.argv.slice(2), log = console.log) {
  const o = parseArgs(argv);
  const chrome = findChrome();
  if (!chrome) throw new Error("no Chrome/Chromium found (set CHROME_PATH)");
  const files = new Map([
    ["/runtime.js", readFileSync(new URL("runtime.js", ENGINE))],
    ["/graph.js", readFileSync(o.engine || new URL("graph.js", ENGINE))],
  ]);
  const sizes = [];
  o.files.forEach((f, i) => {
    const body = readFileSync(f);
    files.set(`/l${i}`, body);
    sizes.push({ file: basename(f), bytes: statSync(f).size, gzip: gzipSync(body, { level: 9 }).length });
  });
  const gz = new Map([...files].map(([k, v]) => [k, gzipSync(v, { level: 9 })]));
  const html = `<!doctype html><meta charset="utf-8"><div id="v" style="width:1600px;height:900px"></div><script type="module" src="/runtime.js"></script><script type="module" src="/graph.js"></script>`;
  const server = createServer((req, res) => {
    const url = String(req.url).split("?")[0], body = gz.get(url);
    if (!body) { res.setHeader("Content-Type", "text/html"); res.end(html); return; }
    res.setHeader("Content-Type", url.endsWith(".js") ? "text/javascript" : "application/octet-stream");
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Cache-Control", "no-store");
    res.end(body);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(chrome, ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Network.enable");
    await send("Network.setCacheDisabled", { cacheDisabled: true });
    if (o.mbps > 0) await send("Network.emulateNetworkConditions", { offline: false, latency: 20, downloadThroughput: o.mbps * 125000, uploadThroughput: o.mbps * 125000 });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/` });
    await loaded;
    const rows = [];
    for (let i = 0; i < o.files.length; i++) {
      const { result, exceptionDetails } = await send("Runtime.evaluate", {
        awaitPromise: true, returnByValue: true,
        expression: `(async () => {
          const G = CracktroGraph, el = document.getElementById("v"), runs = [];
          const frame = () => new Promise(r => requestAnimationFrame(() => r(performance.now())));
          for (let k = 0; k < ${o.runs + 1}; k++) {
            el.textContent = "";
            await frame();
            const t = {};
            const t0 = performance.now();
            const res = await fetch("/l${i}?" + k);
            const buf = await res.arrayBuffer();
            const t1 = performance.now();
            const layout = G.decodeLayout ? G.decodeLayout(buf) : JSON.parse(new TextDecoder().decode(buf));
            const t2 = performance.now();
            const v = G.view(el, layout, { renderer: ${JSON.stringify(o.renderer)} });
            const t3 = performance.now();
            await frame();
            const gl = el.querySelector("canvas")?.getContext("webgl");
            if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            const t4 = performance.now();
            if (k) runs.push({ fetch: t1 - t0, decode: t2 - t1, view: t3 - t2, frame: t4 - t3, total: t4 - t0, renderer: v.renderer });
            v.destroy();
          }
          return runs;
        })()`,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || JSON.stringify(exceptionDetails));
      const runs = result.value;
      const row = { ...sizes[i], renderer: runs[0].renderer };
      for (const k of ["fetch", "decode", "view", "frame", "total"]) row[k] = Math.round(median(runs.map((/** @type {any} */ r) => r[k])) * 10) / 10;
      rows.push(row);
    }
    log(`graph bench: median of ${o.runs} runs, gzip transfer${o.mbps ? `, ${o.mbps} Mbit/s` : ", loopback"} (ms)`);
    log("file                              bytes      gzip  renderer   fetch  decode    view   frame   total");
    for (const r of rows) log(`${r.file.padEnd(30)}${String(r.bytes).padStart(9)} ${String(r.gzip).padStart(9)}  ${r.renderer.padEnd(8)}${[r.fetch, r.decode, r.view, r.frame, r.total].map(v => String(v).padStart(8)).join("")}`);
    return rows;
  } finally {
    await browser.close();
    server.close();
  }
}

if (isMain(import.meta.url)) {
  bench().catch(err => { console.error(`graph bench: ${err.message}`); process.exitCode = 1; });
}
