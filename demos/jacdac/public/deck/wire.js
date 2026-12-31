/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "wire",
  build({ h, s, frame, stepper }) {
    const { el: bench, enter, leave } = benchPanel(h, "wire");
    const phases = ["1 · Idle/backoff: 100–200 µs", "2 · Start pulse: ~12 µs", "3 · Gap: ~50 µs",
      "4 · UART data: 10 µs per byte", "5 · Stop pulse: ~12 µs"];
    const nodes = phases.map(label => h("span", {}, label));
    const marker = s("circle", { cx: 28, cy: 12, r: 8 });
    const wave = s("svg", { class: "jd-wave", viewBox: "0 0 430 74", role: "img",
      "aria-label": "Schematic transmission, not a time scale. Idle high, start low, gap high, data, stop low." },
    s("path", { d: "M4 28H81V58H110V28H160V58H177V28H192V58H220V28H260V58H282V28H312V58H340V28H425" }), marker);
    const timeline = h("div", { class: "jd-card jd-wireband" }, h("h3", {}, "One transmission"),
      wave, ...nodes, h("p", {}, "Random spacing helps avoid collisions. An ACK confirms receipt, not execution."));
    const el = frame({ number: 6, topic: "TRACE / SINGLE-WIRE SERIAL",
      title: "The wire has one speaker at a time.", lead: "Step through the wire budget, then request an ACK and find the separate report.",
      body: h("div", { class: "jd-split" }, timeline, bench), graphic: wave,
      sources: [["PLDI 2024 · §4.4, §5.4.1", "https://doi.org/10.1145/3656405"]] });
    const steps = stepper(4, { el, describe: phases.slice(1),
      onStep(step) {
        nodes.forEach((node, i) => { node.dataset.current = String(i === step); });
        marker.style.transform = `translateX(${[0, 65, 105, 198, 300][step]}px)`;
      },
    });
    return { ...steps, leave, group: "trace", el, enter(...args) {
      steps.enter(...args);
      enter();
    } };
  },
});
