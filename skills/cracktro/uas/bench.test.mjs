// Benchmarks for the UAS explorer: parsing, indexing, seeking, aggregation and rendering over synthetic traces of
// increasing size, plus a check that worker-side parsing does not block the main thread. Bounds are generous (CI
// machines vary); the measured numbers are reported as test diagnostics (`node --test --test-reporter=spec`).
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";
import { large } from "./synthetic.mjs";
import { fakeElement, markup } from "./fake-dom.mjs";

const require = createRequire(import.meta.url);
const UAS = require("../engine/uas.js");
const X = require("../engine/uas-explorer.js");
require("../engine/uas-modules.js");

const SIZES = [{ agents: 4, calls: 50 }, { agents: 12, calls: 200 }, { agents: 24, calls: 400 }];
const time = (/** @type {() => any} */ fn, n = 1) => { const t = performance.now(); for (let k = 0; k < n; k++) fn(); return (performance.now() - t) / n; };

for (const size of SIZES) {
  test(`benchmark ${size.agents} agents x ${size.calls} calls`, async t => {
    const text = large(size);
    let T = /** @type {any} */ (null);
    const build = time(() => { T = UAS.build([{ text, name: "bench" }]); });
    const n = T.events.length;
    let i = 0;
    const seek = time(() => UAS.stateAt(T, ((i++ * 7919) % 1000) / 1000 * T.duration), 50);
    const bins = time(() => UAS.query(T, { from: "calls", bins: { n: 200, cumulative: true }, measures: { aic: ["sum", "cost.value"] }, items: { limit: 200 }, groupBy: "model" }));
    const structure = time(() => UAS.structure(T));

    const ex = new X.Explorer({ engine: X.localEngine(UAS, T, { clock: "manual" }) });
    await ex.ready;
    let worst = { id: "", ms: 0 }, total = 0, elements = 0;
    for (const m of X.modules()) {
      const ctx = ex.context({ width: 1400, height: 700 });
      if (m.available && m.available(ctx.struct) !== true) continue;
      const t0 = performance.now();
      const data = await ex.data(m, ctx);
      const el = fakeElement();
      if (m.kind === "view") m.render(el, data, ctx);
      else X.dom.fill(el, m.lane(data, ctx, { x0: 150, x1: 1390, y: 0, h: 46, expanded: true }));
      const ms = performance.now() - t0;
      total += ms;
      if (ms > worst.ms) worst = { id: `${m.kind}:${m.id}`, ms };
      elements = Math.max(elements, (markup(el).match(/<(rect|path|circle|line|text|g|li)\b/g) || []).length);
    }
    await ex.close();
    t.diagnostic(`${n} events (${(text.length / 1e6).toFixed(1)} MB): build ${build.toFixed(0)} ms, seek ${seek.toFixed(2)} ms, binned query ${bins.toFixed(1)} ms, structure ${structure.toFixed(1)} ms, all modules ${total.toFixed(0)} ms (slowest ${worst.id} ${worst.ms.toFixed(0)} ms), max ${elements} elements per module`);
    assert.ok(build < 50 * Math.max(1, n / 1000) + 200, `build ${build} ms`);
    assert.ok(seek < 25, `seek ${seek} ms`);
    assert.ok(bins < 250, `query ${bins} ms`);
    assert.ok(worst.ms < 1500, `${worst.id} ${worst.ms} ms`);
    assert.ok(elements < 3000, `semantic zoom bounds rendered elements (${elements})`);
  });
}

test("parsing a large recording in the worker does not block the main thread", async t => {
  const text = large(SIZES[2]);
  let maxGap = 0, last = performance.now();
  const timer = setInterval(() => { const now = performance.now(); maxGap = Math.max(maxGap, now - last); last = now; }, 5);
  const t0 = performance.now();
  const sim = CracktroSim.create({ name: "bench", worker: nodeWorker(fileURLToPath(new URL("../engine/uas.js", import.meta.url))), config: { inline: [text] }, initTimeout: 60000 });
  try {
    await sim.ready;
    const ready = performance.now() - t0;
    const q0 = performance.now();
    const r = JSON.parse((await sim.commands.Query({ json: JSON.stringify({ from: "calls", bins: { n: 200 }, items: false }) })).json);
    const query = performance.now() - q0;
    const s0 = performance.now();
    await sim.seek({ time: r.bins.at(-1).t1 / 2000 });
    const seek = performance.now() - s0;
    t.diagnostic(`worker ready ${ready.toFixed(0)} ms, query RPC ${query.toFixed(1)} ms, seek RPC ${seek.toFixed(1)} ms, longest main-thread gap ${maxGap.toFixed(0)} ms`);
    assert.ok(r.total > 0);
    assert.ok(maxGap < 250, `main thread stayed responsive (longest gap ${maxGap.toFixed(0)} ms)`);
  } finally {
    clearInterval(timer);
    await sim.close();
  }
});
