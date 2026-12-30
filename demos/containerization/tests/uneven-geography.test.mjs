import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../../../skills/cracktro/sim.mjs";

let definition;
globalThis.CracktroDeck = {
  stepper(count, options = {}) {
    let i = 0;
    return {
      steps: () => [i, count],
      enter(dir = 1) { i = dir < 0 ? count : 0; options.onStep?.(i); },
      onStep: options.onStep,
    };
  },
};
globalThis.window = {
  CracktroDeck: { ...globalThis.CracktroDeck, slide: slide => { definition = slide; } },
};
await import("../deck/uneven-geography.js");

class Element {
  constructor(tag, attributes = {}, children = []) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children;
    this.listeners = new Map();
    this.disabled = Boolean(attributes.disabled);
    this.checked = false;
    this.value = attributes.value ?? "";
    this.textContent = children.filter(child => typeof child === "string").join("");
  }
  append(...children) { this.children.push(...children); }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
}

const h = (tag, attributes, ...children) =>
  new Element(tag, attributes, children.flat(Infinity));
const descendants = node => [
  node,
  ...node.children.filter(child => child instanceof Element).flatMap(descendants),
];
const text = node => [
  typeof node === "string" ? node : "",
  ...node.children.map(child => child instanceof Element ? text(child) : String(child)),
].join(" ");

function worker(delivered, backlog, perPort) {
  const state = {
    tick: 20,
    generated: delivered + backlog,
    delivered,
    backlog,
    ports: Object.entries(perPort).map(([id, value]) => ({ id, backlog: value })),
  };
  return {
    status: "READY",
    reset: async () => {},
    seek: async () => {},
    latest: () => ({ state, position: { step: 20 } }),
  };
}

test("the selected intervention uses deterministic accepted network-worker snapshots", async () => {
  const model = new URL("../sim/network.js", import.meta.url);
  const sims = [
    ["open", { noDisruption: true }],
    ["closure", {}],
    ["alternate", { redundancy: true }],
  ].map(([name, config]) => [name, CracktroSim.create({
    name: `uneven-geography-${name}`,
    worker: nodeWorker(model),
    seed: 73,
    config,
  })]);
  try {
    await Promise.all(sims.map(([, sim]) => sim.ready));
    const states = await Promise.all(sims.map(async ([name, sim]) => {
      const target = stateAt(sim, 20);
      await sim.seek({ step: 20 });
      return [name, await target];
    }));
    const byName = Object.fromEntries(states);
    assert.deepEqual(byName.open.demand, byName.closure.demand);
    assert.deepEqual(byName.closure.demand, byName.alternate.demand);
    for (const [name, state] of states) {
      assert.equal(state.tick, 20, `${name} accepted tick`);
      assert.equal(state.generated, state.delivered + state.backlog);
    }
    assert.equal(byName.closure.alternateTransfers, 0);
    assert.ok(byName.alternate.alternateTransfers > 0);
    assert.equal(byName.open.ports.find(port => port.id === "H").closed, false);
    assert.equal(byName.alternate.ports.find(port => port.id === "H").closed, true);
  } finally {
    await Promise.all(sims.map(([, sim]) => sim.close()));
  }
});

test("prediction and route intervention compare accepted synthetic node outcomes", async () => {
  const built = definition.build({ h });
  const nodes = descendants(built.el);
  const tables = nodes.filter(node => node.tag === "table");
  assert.equal(tables.length, 2);
  assert.ok(tables.some(table => /backlog by fictional network node/.test(table.getAttribute("aria-label"))));
  assert.match(text(built.el), /SYNTHETIC SCENARIOS/);
  assert.match(text(built.el), /not port measurements/i);
  assert.match(text(built.el), /no outcome here is a real-world winners-and-losers measure/i);

  const select = nodes.find(node => node.tag === "select");
  const radios = nodes.filter(node => node.tag === "input");
  const run = nodes.find(node => node.tag === "button" && /Run comparison/.test(node.textContent));
  const reset = nodes.find(node => node.tag === "button" && node.textContent === "Reset");
  const result = nodes.find(node => node.getAttribute("class") === "geography-result");
  const status = nodes.find(node => node.getAttribute("class") === "cr-status geography-status");
  assert.ok(select);
  assert.ok(radios.length === 3);
  assert.ok(run && run.disabled);
  assert.ok(reset);

  const sim = built.graph.sim;
  assert.equal(sim.autostart, false);
  assert.equal(Object.keys(sim.sims).length, 3);
  assert.ok(Object.values(sim.sims).every(spec => spec.model.endsWith("/sim/network.js") && spec.seed === 73));
  sim.ready({
    open: worker(100, 12, { A: 2, B: 2, H: 2, R: 2, X: 2, Y: 2 }),
    closure: worker(75, 37, { A: 10, B: 10, H: 10, R: 2, X: 3, Y: 2 }),
    alternate: worker(90, 22, { A: 4, B: 4, H: 2, R: 4, X: 4, Y: 4 }),
  });
  assert.equal(run.disabled, true);

  select.value = "alternate";
  select.listeners.get("change")();
  radios[0].checked = false;
  radios[1].checked = true;
  radios[1].listeners.get("change")();
  assert.equal(run.disabled, false);
  await run.listeners.get("click")();

  assert.match(result.textContent, /Prediction: fewer delivered units/);
  assert.match(text(tables[0]), /90/);
  assert.match(text(tables[1]), /R · Alternate hub/);
  assert.match(text(tables[1]), /\+2/);
  assert.match(result.textContent, /not a real-world winners-and-losers measure/i);
  assert.match(run.textContent, /Replay same comparison/);
  assert.equal(select.disabled, true);
  await run.listeners.get("click")();
  assert.match(result.textContent, /Prediction: fewer delivered units/);
  await reset.listeners.get("click")();
  assert.equal(select.disabled, false);
  assert.equal(run.disabled, true);
  assert.match(status.textContent, /no historical data is loaded/i);

  assert.deepEqual(built.steps(), [0, 2]);
  built.onStep(1);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(select.value, "closure");
  assert.match(text(tables[0]), /75/);
  built.onStep(2);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(select.value, "alternate");
  assert.match(text(tables[0]), /90/);
});

test("identical accepted snapshots use the same-delivery result wording", async () => {
  const built = definition.build({ h });
  const nodes = descendants(built.el);
  const select = nodes.find(node => node.tag === "select");
  const radios = nodes.filter(node => node.tag === "input");
  const run = nodes.find(node => node.tag === "button" && /Run comparison/.test(node.textContent));
  const result = nodes.find(node => node.getAttribute("class") === "geography-result");
  const makeSameSnapshot = () => worker(100, 12, { A: 2, B: 2, H: 2, R: 2, X: 2, Y: 2 });
  const handles = {
    open: makeSameSnapshot(),
    closure: worker(75, 37, { A: 10, B: 10, H: 10, R: 2, X: 3, Y: 2 }),
    alternate: makeSameSnapshot(),
  };
  assert.deepEqual(handles.open.latest().state, handles.alternate.latest().state);
  built.graph.sim.ready(handles);

  select.value = "alternate";
  select.listeners.get("change")();
  radios[2].checked = true;
  radios[2].listeners.get("change")();
  await run.listeners.get("click")();

  assert.match(result.textContent, /delivered the same number of units as the hub-open reference/);
  assert.doesNotMatch(result.textContent, /units than the hub-open reference/);
});

test("evidence boundaries, source links, guide and deck registration are explicit", async () => {
  const nodes = descendants(definition.build({ h }).el);
  const links = nodes.filter(node => node.tag === "a").map(node => node.getAttribute("href"));
  const guide = await readFile(new URL("../slides/uneven-geography.md", import.meta.url), "utf8");
  const dossier = JSON.parse(await readFile(new URL("../stories/uneven-geography.json", import.meta.url), "utf8"));
  const bls = JSON.parse(await readFile(new URL("../references/bls-1568.json", import.meta.url), "utf8"));
  const inventory = JSON.parse(await readFile(new URL("../references/los-angeles-air-emissions-2023.json", import.meta.url), "utf8"));
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(links.some(link => link === "https://researchrepository.ilo.org/esploro/outputs/journalArticle/Longshoremen-and-the-modernisation-of-cargo/995274990002676"));
  assert.ok(links.some(link => link === "https://openknowledge.worldbank.org/entities/publication/87d77e6d-6b7b-4bbe-b292-ae0f3b4827e8"));
  assert.ok(links.some(link => link === "https://www.bts.gov/ports"));
  assert.ok(links.some(link => link === bls.URL));
  assert.ok(links.some(link => link === inventory.URL));
  assert.match(text(definition.build({ h }).el), /page-level claim review is pending/i);
  const slideText = text(definition.build({ h }).el);
  assert.match(slideText, /October 18, 1960/);
  assert.match(slideText, /\$29 million fund, including \$1\.5 million agreed in 1959, financed over 5\.5 years/);
  assert.match(slideText, /protect fully registered longshoremen/);
  assert.match(slideText, /nominal 1960 USD—not realized job losses/i);
  assert.match(slideText, /Executive Summary \/ Table ES\.5/);
  assert.match(slideText, /15% above 2005/);
  assert.match(slideText, /not a causal estimate/i);
  assert.match(slideText, /pollutant units and exact magnitudes could not be checked, so none are reproduced/i);
  assert.match(slideText, /printed p\. 5 \(PDF p\. 12\)/i);
  assert.ok(guide.includes("hub-open reference"));
  assert.ok(guide.includes("page-level claim review is pending"));
  assert.ok(guide.includes("Table ES.5"));
  assert.ok(guide.includes("rights/reuse terms were not checked"));
  const sourceUrl = item => item.source.match(/\]\(([^)]+)\)/)?.[1];
  assert.ok(dossier.evidence.some(item => item.id === "mechanization-contract" && sourceUrl(item) === bls.URL));
  assert.ok(dossier.evidence.some(item => item.id === "port-emissions-inventory" && sourceUrl(item) === inventory.URL));
  assert.ok(dossier.evidence.some(item => sourceUrl(item) === "https://researchrepository.ilo.org/esploro/outputs/journalArticle/Longshoremen-and-the-modernisation-of-cargo/995274990002676"));
  assert.ok(dossier.evidence.some(item => sourceUrl(item) === "https://openknowledge.worldbank.org/entities/publication/87d77e6d-6b7b-4bbe-b292-ae0f3b4827e8"));
  assert.ok(dossier.evidence.some(item => sourceUrl(item) === "https://www.bts.gov/ports"));
  assert.ok(html.includes('src="./deck/uneven-geography.js"'));
});
