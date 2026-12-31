/* global CracktroDeck */
import { loadPanel } from "../panels.mjs";

const model = new URL("../models/wire-load.js", import.meta.url).href;
// Each cell is a published figure or a specification property; see refresh/wire-budget.md.
const columns = ["Jacdac", "I²C", "SPI", "Direct wiring"];
const rows = [
  ["Throughput", "1 Mbaud shared; ~384 µs + 10 µs/B per packet", "100 k / 400 k / 1 M / 3.4 Mbit/s modes", "50 MHz+ on some parts; no single spec", "Pin speed; no framing"],
  ["Latency", "Typically <500 µs, published setup", "Controller starts every transfer", "Controller clocks every transfer", "Host samples the pin"],
  ["Module RAM", "64–96 B PADAUK; ~3 kB C99 STM32", "Fixed-function target; host driver per part", "Fixed-function target; host driver per part", "None; host firmware only"],
  ["Cost", "+1 MCU per module ($0.03–0.08, historical)", "2 shared wires + pull-ups", "3 shared wires + 1 select per target", "1+ host pin per signal"],
  ["Reliability", "CRC per frame; optional ACK; loss typically <1%", "ACK bit per byte; no CRC", "No protocol ACK or CRC", "Electrical only; no framing"],
  ["Composability", "64-bit IDs advertise services; roles rebind on hot-plug", "7-bit address fixed per part; clashes possible", "No discovery; select line per target", "Rewire and reflash per design"],
];

CracktroDeck.slide({
  id: "tradeoffs",
  build({ h, frame }) {
    const load = loadPanel(h);
    const table = h("table", { class: "jd-compare" },
      h("caption", {}, "Bus trade-offs from published measurements and specifications"),
      h("thead", {}, h("tr", {}, h("td", {}), ...columns.map(name => h("th", { scope: "col" }, name)))),
      h("tbody", {}, ...rows.map(([name, ...cells]) =>
        h("tr", {}, h("th", { scope: "row" }, name), ...cells.map(text => h("td", {}, text))))));
    const comparison = h("div", { class: "jd-card jd-compare-card" }, table,
      h("p", {}, "No column wins everywhere: Jacdac spends wire time and a module MCU to buy discovery and hot-plug."));
    return { group: "fit", el: frame({ number: 8, topic: "FIT / THROUGHPUT, LATENCY, RAM, COST, RELIABILITY, COMPOSABILITY",
      title: "Spend wire time where it matters.", lead: "Compare the buses, then push Jacdac load past its wire budget.",
      body: h("div", { class: "jd-split jd-split-wide" }, comparison, load.el), graphic: load.graphic,
      sources: [["PLDI 2024 · §5.3–5.4", "https://doi.org/10.1145/3656405"], ["Jacdac protocol", "https://jacdac.github.io/jacdac-docs/reference/protocol/"],
        ["NXP I²C UM10204", "https://www.nxp.com/docs/en/user-guide/UM10204.pdf"], ["PADAUK firmware", "https://github.com/microsoft/jacdac-padauk"]] }),
      leave: load.leave, graph: { sim: { sims: { wire: { model, seed: 1 } }, ready: load.ready } },
    };
  },
});
