import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { CracktroSim, nodeWorker } from "../../sim.mjs";

let definition;
globalThis.window = { CracktroDeck: { slide(value) { definition = value; } } };
await import("./feature-statistics.js");

function build(sim) {
  window.CracktroSim = sim;
  const buttons = [], rows = {}, charts = [];
  let status;
  function h(tag, attrs, ...children) {
    const el = {
      textContent: children[0],
      style: {},
      replaceChildren(...nodes) {
        this.children = nodes;
        this.textContent = nodes.map(node => node.textContent ?? node).join(" ");
      },
      setAttribute(name, value) { attrs[name] = value; },
      getAttribute(name) { return attrs[name]; },
      addEventListener(name, handler) { this[name] = handler; },
    };
    if (tag === "button") buttons.push(el);
    if (tag === "article") rows[attrs["data-engine"]] = children.find(node => node.getAttribute("class") === "ct-stat-result");
    if (tag === "svg") charts.push(el);
    if (attrs.role === "status") status = el;
    return el;
  }
  const slide = definition.build({ h, s: h, head: () => null, em: text => text });
  return { slide, buttons, rows, status, charts };
}

test("statistics keeps the five questions readable without workers", () => {
  const { slide, buttons, rows, status } = build();
  slide.enter();
  assert.equal(Object.keys(rows).length, 5);
  assert.ok(buttons.every(button => button.hidden));
  assert.match(status.textContent, /Load sim.js/);
  assert.match(slide.reading.blocks[1].text, /same-day merge/);
});

test("five independent workers advance together, stop at six checks and replay", async t => {
  const { slide, buttons: [flip, next, replay], rows, status, charts } = build({
    ...CracktroSim,
    attach(slide, spec) {
      for (const options of Object.values(spec.sims))
        options.worker = nodeWorker(new URL(`../../engine/${options.model}`, import.meta.url));
      return CracktroSim.attach(slide, spec);
    },
  });
  t.after(() => slide.sims.close());
  async function waitFor(round) {
    const expected = `Round ${round} of 6`;
    for (let i = 0; i < 500 && !status.textContent.startsWith(expected); i++) {
      assert.doesNotMatch(status.textContent, /unavailable/);
      await delay(10);
    }
    assert.ok(status.textContent.startsWith(expected), status.textContent);
  }
  slide.enter();
  await waitFor(1);
  const results = () => Object.values(rows).map(cell => cell.textContent);
  const first = results();
  assert.match(rows.population.textContent, /vs 6 h overall/);
  assert.match(rows.inference.textContent, /^-.*p = 0\./);
  assert.match(rows.bayes.textContent, /Fail · 8.3%/);
  assert.match(rows.regression.textContent, /^\d+\.\d+ min held-out/);
  assert.deepEqual(charts.map(chart => chart.children.length), [20, 4, 6, 13]);
  assert.match(rows.causal.textContent, /^-.*Observed gap/);
  flip.click();
  assert.match(rows.causal.textContent, /^\+.*Paired effect/);
  assert.equal(status.textContent.startsWith("Round 1"), true);
  for (let round = 2; round <= 6; round++) {
    await next.click();
    await waitFor(round);
    if (round === 2) assert.match(rows.bayes.textContent, /Pass · 1.0%/);
  }
  assert.equal(next.getAttribute("aria-disabled"), "true");
  await replay.click();
  await waitFor(1);
  assert.deepEqual(results(), first);
  slide.leave();
  assert.equal(slide.sims.sims, null);
});
