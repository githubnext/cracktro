/* global CracktroDeck */
import { loadPanel } from "../panels.mjs";

const model = new URL("../models/wire-load.js", import.meta.url).href;
// Each cell is a published figure or a specification property; see refresh/wire-budget.md.
const columns = ["Jacdac", "I²C", "SPI", "Direct wiring"];
const rows = [
  ["Throughput", "1 Mbaud shared; ~384 µs + 10 µs/B per packet", "100 k / 400 k / 1 M / 3.4 Mbit/s modes", "50 MHz+ on some parts; no single spec", "Pin speed; no framing"],
  ["Latency", "Typically <500 µs, published setup", "Controller starts every transfer", "Controller clocks every transfer", "Host samples the pin"],
  ["Module RAM", "64–96 B PADAUK; ~3 kB C99 STM32", "Device-specific; may be fixed-function", "Device-specific; may be fixed-function", "None for a bare sensor or actuator"],
  ["Cost", "+1 MCU per module ($0.03–0.08, historical)", "2 shared wires + pull-ups", "3 shared wires + 1 select per target", "1+ host pin per signal"],
  ["Reliability", "Frame CRC; optional ACK; no loss guarantee", "ACK/NACK bit per byte; no base CRC", "No base ACK or CRC", "Electrical only; no framing"],
  ["Composability", "Device advertisements; role rebinding on hot-plug", "Usually 7-bit; fixed addresses can clash", "No discovery; select line per target", "Firmware and pins tied to design"],
];

CracktroDeck.slide({
  id: "tradeoffs",
  scope: true,
  css: `
    .budget { height:100%; display:grid; grid-template-rows:auto 1fr; gap:18px; }
    .budget-switch { display:flex; align-items:center; justify-content:space-between; }
    .budget-model { display:grid; align-content:space-between; gap:18px; }
    .budget-equation { display:grid; align-items:center; grid-template-columns:1fr 100px 1fr 100px 1.4fr;
      font-size:31px; font-weight:650; text-align:center; font-variant-numeric:tabular-nums; }
    .budget-equation > b { font-size:70px; color:#93b4a8; }
    .budget-equation strong { display:block; font-size:84px; letter-spacing:-.05em; line-height:1.16; }
    .budget-equation .budget-long { font-size:66px; line-height:1.48; }
    .budget-equation span { font:24px ui-monospace,monospace; color:#d5e5dc; }
    .budget-equation .jd-status { margin:0; color:inherit; font-size:22px; }
    .budget-equation .jd-status strong { font-size:96px; }
    .budget-ads { color:#ffda99; }
    .budget-reports { color:#aef28b; }
    .budget-strip { position:relative; display:flex; height:82px; margin:30px 4px 42px;
      background:#25483f; outline:2px solid #71968a; }
    .budget-strip [data-cr-chart-mark] { background:currentColor; transform-origin:left; }
    .budget-strip .budget-ads { width:var(--ad-share); animation:budget-fill 320ms ease-out both paused; }
    .budget-strip .budget-reports { width:var(--report-share); animation:budget-fill 720ms 320ms ease-out both paused; }
    @keyframes budget-fill { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    @media (prefers-reduced-motion:reduce) { .budget-strip [data-cr-chart-mark] { animation:none; } }
    :is(.still,.motion-off,.cr-still) .budget-strip [data-cr-chart-mark] { animation:none; }
    .budget-strip::before { content:""; position:absolute; inset:0;
      background:repeating-linear-gradient(to right,transparent 0 calc(10% - 2px),#10232255 calc(10% - 2px) 10%);
      width:var(--capacity); }
    .budget-strip::after { content:""; position:absolute; left:calc(var(--capacity) - 3px); top:-10px; bottom:-12px; border-left:5px solid; }
    .budget-limit { position:absolute; left:max(0px,calc(var(--capacity) - 117px)); top:100px; white-space:nowrap;
      font:600 23px ui-monospace,monospace; }
    .jd-load-graphic[data-over="true"] .budget-excess { position:absolute; inset:0 0 0 var(--capacity);
      background:repeating-linear-gradient(135deg,#f7a8a4 0 15px,#813b34 15px 23px); }
    .jd-load-graphic[data-over="true"] .jd-status { color:#f7a8a4; }
    .budget-controls { display:grid; grid-template-columns:repeat(3,1fr); gap:70px; border-top:1px solid #57796c; padding-top:22px; }
    .budget-controls label { display:grid; grid-template-columns:1fr auto; gap:16px; font-size:26px; }
    .budget-controls b { color:#aef28b; }
    .budget-controls input[type="range"] { width:100%; grid-column:1/-1; margin:0; }
    .budget-method { color:#c0d5cd; font-size:22px; }
    .budget .jd-compare-card { padding:14px 22px; }
    .budget .jd-compare { font-size:24px; line-height:1.2; }
    .budget .jd-compare :is(td,th) { padding:6px 8px; }
    .budget .jd-compare tbody th { font-size:23px; }
    .budget .jd-compare thead th { font-size:26px; }
    .budget .jd-compare caption { font-size:22px; }
  `,
  build({ h, frame }) {
    const load = loadPanel(h);
    const table = h("table", { class: "jd-compare" },
      h("caption", {}, "Bus trade-offs from published measurements and specifications"),
      h("thead", {}, h("tr", {}, h("td", {}), ...columns.map(name => h("th", { scope: "col" }, name)))),
      h("tbody", {}, ...rows.map(([name, ...cells]) =>
        h("tr", {}, h("th", { scope: "row" }, name), ...cells.map(text => h("td", {}, text))))));
    const comparison = h("div", { class: "jd-card jd-compare-card" }, table,
      h("p", {}, "No column wins everywhere: Jacdac spends wire time and a module MCU to buy discovery and hot-plug."));
    comparison.hidden = true;
    const heading = h("div", { class: "jd-eyebrow" }, "ONE SECOND ON THE WIRE / ESTIMATE");
    const toggle = h("button", { type: "button", "aria-expanded": "false", onclick() {
      comparison.hidden = !comparison.hidden;
      load.el.hidden = !comparison.hidden;
      toggle.setAttribute("aria-expanded", String(!comparison.hidden));
      toggle.textContent = comparison.hidden ? "Compare buses" : "Back to wire budget";
      heading.textContent = comparison.hidden ? "ONE SECOND ON THE WIRE / ESTIMATE" : "REFERENCE / PUBLISHED FIGURES AND SPECIFICATIONS";
    } }, "Compare buses");
    const body = h("div", { class: "budget" }, h("div", { class: "budget-switch" }, heading, toggle), load.el, comparison);
    const el = frame({ number: 8, topic: "FIT / WIRE BUDGET",
      title: "Jacdac spends wire time on discovery.", lead: "Modules advertise their services on the same wire that carries sensor reports.",
      body, graphic: load.graphic,
      sources: [["PLDI 2024 · §5.3–5.4", "https://doi.org/10.1145/3656405"], ["Jacdac protocol", "https://jacdac.github.io/jacdac-docs/reference/protocol/"],
        ["NXP I²C UM10204", "https://www.nxp.com/docs/en/user-guide/UM10204.pdf"], ["PADAUK firmware", "https://github.com/microsoft/jacdac-padauk"]] });
    return { group: "fit", el,
      notes: `What: Advertisements and sensor reports must fit on the same wire.
Why: Jacdac trades a little bandwidth for discovering modules as they plug in.
When: Increase the report rate and device count, then open Compare buses for the published reference.`,
      leave: load.leave, graph: {
        sim: { sims: { wire: { model, seed: 1 } }, ready: load.ready },
      },
    };
  },
});
