/* global CracktroDeck */
import { loadPanel } from "../panels.mjs";

const model = new URL("../models/wire-load.js", import.meta.url).href;
CracktroDeck.slide({
  id: "tradeoffs",
  build({ h, frame }) {
    const load = loadPanel(h);
    const comparison = h("div", { class: "jd-card" },
      h("h3", {}, "Pick the bus for the job"),
      h("p", {}, "Jacdac: typically under 500 µs latency in the published setup; discovery and interchangeable services add overhead."),
      h("p", {}, "I²C: 100/400 kHz modes; short board links and commonly fixed peripheral addresses. SPI: 50 MHz or more on some parts, often one select line per target."),
      h("p", {}, "Conventional designs can omit a service MCU per module. Historical PADAUK examples list $0.03–$0.08 per chip, not module prices."),
      h("p", {}, "CRC catches corrupted frames; optional ACKs help detect missed ones but cost extra wire time."));
    return { group: "fit", el: frame({ number: 8, topic: "FIT / THROUGHPUT, LATENCY & COST",
      title: "Spend wire time where it matters.", lead: "Increase rate, payload or device count until demand exceeds the wire budget.",
      body: h("div", { class: "jd-split" }, comparison, load.el), graphic: load.graphic,
      sources: [["PLDI 2024 · §5.3–5.4", "https://doi.org/10.1145/3656405"], ["NXP I²C specification", "https://www.nxp.com/docs/en/user-guide/UM10204.pdf"]] }),
      leave: load.leave, graph: { sim: { sims: { wire: { model, seed: 1 } }, ready: load.ready } },
    };
  },
});
