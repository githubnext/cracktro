import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { CracktroSim, nodeWorker } from "../../sim.mjs";

let definition;
globalThis.window = { CracktroDeck: { slide(value) { definition = value; }, reducedMotion: () => false } };
await import("./feature-statistics.js");

function build(sim) {
  window.CracktroSim = sim;
  const buttons = [], rows = {}, charts = [], previews = [];
  let status;
  function h(tag, attrs, ...children) {
    const el = {
      tag, children,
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
    if (attrs["data-cr-chart"] !== undefined && tag === "svg") charts.push(el);
    if (attrs["data-cr-preview"] === "visual") previews.push(el);
    if (attrs.role === "status") status = el;
    return el;
  }
  const slide = definition.build({ h, s: h, head: () => null, em: text => text });
  if (slide.graph.sim) sim.attach(slide, slide.graph.sim);
  return { slide, buttons, rows, status, charts, previews };
}

test("statistics keeps the five questions readable without workers", () => {
  const { slide, buttons, rows, status, previews } = build();
  assert.equal(previews.length, 1);
  assert.equal(previews[0].tag, "svg");
  assert.deepEqual(previews[0].children.filter(node => node.tag === "text").map(node => node.textContent),
    ["Hard PRs", "Extra review", "Merge time"]);
  slide.enter();
  assert.equal(Object.keys(rows).length, 5);
  assert.ok(buttons.every(button => button.hidden));
  assert.match(status.textContent, /Load sim.js/);
  assert.match(slide.reading.blocks[1].text, /same-day merge/);
});

test("five workers render shared reports, loop together, pause, replay and stop on leave", async t => {
  const sample = ms => slide.tick(0, { values: { "--round-ms": ms } });
  const { slide, buttons: [flip, next, replay, playback], rows, status, charts } = build({
    ...CracktroSim,
    attach(slide, spec) {
      for (const options of Object.values(spec.sims))
        options.worker = nodeWorker(new URL(`../../engine/${options.model}`, import.meta.url));
      return CracktroSim.attach(slide, {
        ...spec,
        ready(workers) {
          // Hide duplicate estimates; retain domain data for plots, counts and held-out scores.
          const views = {};
          for (const [name, worker] of Object.entries(workers)) {
            views[name] = {
              ...worker,
              latest() {
                const { position, state } = worker.latest();
                const { report, sample, last, observations, scores, samples } = state;
                return { position, state: { report, sample, last, observations, scores, samples } };
              },
            };
          }
          return spec.ready(views);
        },
      });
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
  const { population, inference, regression, causal } = slide.sims.sims;
  const [overall, survey] = population.latest().state.report.estimates;
  const [difference] = inference.latest().state.report.estimates;
  const [gap, effect] = causal.latest().state.report.estimates;
  assert.equal(rows.population.textContent, `${survey.estimate.toFixed(1)} h surveyed vs ${overall.estimate} h overall`);
  assert.equal(rows.inference.textContent, `${difference.estimate.toFixed(1)} min difference · p = ${difference.test.pValue.toFixed(3)}`);
  assert.ok(charts[1].children[2].getAttribute("x1") < charts[1].children[2].getAttribute("x2"));
  assert.match(rows.bayes.textContent, /Fail · 8.3%/);
  assert.match(rows.regression.textContent, /^\d+\.\d+ min held-out/);
  assert.match(charts[3].getAttribute("aria-label"), /linear regression/);
  assert.deepEqual(charts.map(chart => chart.children.length), [20, 4, 6, 13]);
  assert.ok(gap.estimate < 0 && effect.estimate > 0);
  assert.equal(rows.causal.textContent, `${(100 * gap.estimate).toFixed(1)} pp Observed gap`);
  flip.click();
  assert.equal(rows.causal.textContent, `+${(100 * effect.estimate).toFixed(1)} pp Paired effect`);
  assert.equal(status.textContent.startsWith("Round 1"), true);
  sample(499);
  assert.match(status.textContent, /Round 1/);
  sample(500);
  sample(500);
  await waitFor(2);
  assert.match(rows.bayes.textContent, /Pass · 1.0%/);
  playback.click();
  sample(1000);
  assert.match(status.textContent, /Round 2/);
  await replay.click();
  await waitFor(1);
  assert.deepEqual(results(), first);
  const random = CracktroSim.prng(42);
  for (let round = 1; round <= 6; round++) {
    if (round > 1) await next.click();
    await waitFor(round);
    const split = CracktroSim.statistics.partition(12, 4, 0, random);
    const { observations } = regression.latest().state;
    assert.deepEqual(observations.filter(row => row.split === "validation").map(row => row.index), split.validation);
    sample(1000 + round * 500);
    assert.match(status.textContent, new RegExp(`Round ${round}`));
  }
  assert.equal(next.getAttribute("aria-disabled"), "true");
  playback.click();
  sample(4500);
  await waitFor(1);
  assert.deepEqual(results(), first);
  window.CracktroDeck.reducedMotion = () => true;
  sample(0);
  assert.equal(playback.textContent, "Resume");
  await next.click();
  await waitFor(2);
  slide.leave();
  sample(5000);
  assert.equal(slide.sims.sims, null);
  slide.enter();
  await waitFor(1);
  assert.equal(playback.textContent, "Resume");
  sample(500);
  assert.match(status.textContent, /Round 1/);
  slide.leave();
});
