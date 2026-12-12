import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { CracktroSim, nodeWorker } from "../../sim.mjs";

function starterModel() {
  let slide, config;
  const element = (tag, attrs = {}, ...children) => ({
    tag, attrs, children, dataset: { step: "0" },
    replaceChildren() {}, setAttribute() {}, querySelectorAll() { return []; },
  });
  const window = {
    CracktroDeck: { slide(value) { slide = value; } },
    CracktroSim: { attach(value, options) { config = options; return value; } },
  };
  // A scaffolded deck keeps slides in deck/ beside the engine's assets/; point currentScript there.
  const src = new URL("../../engine/deck/feature-simulation.js", import.meta.url).href;
  runInNewContext(readFileSync(new URL("./feature-simulation.js", import.meta.url), "utf8"), { window, document: { currentScript: { src } }, URL });
  slide.build({
    h: element,
    s: element,
    head: () => element("header"),
    em: text => element("em", {}, text),
    at: (_step, value) => value,
    steps: () => ({ steps: [], enter() {}, onNext() {}, onPrev() {} }),
  });
  return { model: fileURLToPath(config.sims.queue.model), config: config.sims.queue.config };
}

const until = async predicate => {
  const end = Date.now() + 5000;
  while (!predicate()) {
    if (Date.now() > end) throw new Error("timed out waiting for queue simulation");
    await new Promise(resolve => setTimeout(resolve, 10));
  }
};

test("more agents move the backlog to review without raising merged throughput", async () => {
  const { model, config } = starterModel();
  const results = [];
  for (const agents of [1, 2, 4]) {
    const sim = CracktroSim.create({ name: `review-queue-${agents}`, worker: nodeWorker(model), config });
    try {
      await sim.ready;
      await sim.input({ agents });
      await sim.step(192);
      await until(() => sim.latest()?.position.step === 192);
      const state = sim.latest().state;
      results.push({
        prep: state.prepQueue / 16,
        review: state.reviewQueue / 16,
        merged: state.merged / 16,
      });
    } finally {
      await sim.close();
    }
  }
  assert.deepEqual(results, [
    { prep: 84, review: 0, merged: 60 },
    { prep: 24, review: 0, merged: 120 },
    { prep: 0, review: 24, merged: 120 },
  ]);
});
