/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "wire",
  scope: true,
  css: `
    .jd-split { grid-template-columns: 1.15fr 1fr; }
    .wire-scope { display:flex; flex-direction:column; justify-content:space-between; padding:12px 20px 16px 0; }
    .wire-scope svg { width:100%; font:600 25px ui-monospace,monospace; }
    .wire-scope text { fill:#c0d5cd; }
    .wire-scope [data-current="true"] text { fill:#ffda99; }
    .wire-scope .phase { font-size:32px; font-weight:600; color:#ffda99; }
    .wire-scope .reply { display:grid; grid-template-columns:220px auto; border-top:1px solid #57796c; padding-top:18px; }
    .wire-scope .reply b { color:#aef28b; font:600 29px ui-monospace,monospace; }
  `,
  build({ h, s, svgLabel, frame, stepper }) {
    const { el: bench, enter, leave } = benchPanel(h, "wire");
    const phases = [
      ["Wait", "100–200 µs", 200, "Listen first. Wait a random interval on an idle wire."],
      ["Start", "~12 µs", 362, "Pull the line low to signal a new frame."],
      ["Gap", "~50 µs", 424, "Leave a gap before sending the first byte."],
      ["UART data", "10 µs / byte", 634, "Even an empty read sends 16 bytes of headers."],
      ["Stop", "~12 µs", 806, "End the frame. A reply needs its own turn."],
    ];
    const label = svgLabel({ "text-anchor": "middle" });
    const nodes = phases.map(([name, duration, x], i) => {
      const y = i === 1 || i === 4 ? 260 : 47;
      return s("g", {}, label(x, y, name), label(x, y + 33, duration));
    });
    const marker = s("g", { "data-cr-chart-mark": "cursor", transform: "translate(200 0)" },
      s("rect", { x: -15, y: 94, width: 30, height: 139, fill: "#ffda99", opacity: .2 }),
      s("path", { d: "M0 95V232", stroke: "#ffda99", "stroke-width": 6 }),
      s("circle", { cy: 100, r: 10, fill: "#ffda99" }));
    const wave = s("svg", { viewBox: "0 0 880 315", role: "img", "data-cr-chart": "transmission",
      "aria-label": "Example 16-byte read with 150 microseconds of idle time. Start low, gap high, UART data simplified, stop low." },
    s("path", { d: "M50 123H350V205H374V123H474V205H490V123H510V205H538V123H555V205H572V123H609V205H628V123H639V205H683V123H709V205H734V123H746V205H772V123H794V205H818V123H858",
      fill: "none", stroke: "#aef28b", "stroke-width": 7, "stroke-linejoin": "round" }),
    ...nodes, marker);
    const phase = h("div", { class: "phase" }, phases[0][3]);
    const timeline = h("div", { class: "wire-scope" },
      h("div", { class: "jd-eyebrow" }, "ONE READ / 16 BYTES · SCHEMATIC, NOT LIVE TIMING"),
      wave, phase,
      h("div", { class: "reply" }, h("b", {}, "CRC-ACK"), "I received that frame."),
      h("div", { class: "reply" }, h("b", {}, "Report"), "Here’s the temperature."));
    const el = frame({ number: 6, topic: "TRACE / SINGLE-WIRE SERIAL",
      title: "One wire means waiting your turn.", lead: "A random wait reduces collisions. Two devices can still start together.",
      body: h("div", { class: "jd-split" }, timeline, bench), graphic: wave,
      sources: [["PLDI 2024 · §4.4, §5.4.1", "https://doi.org/10.1145/3656405"]] });
    const steps = stepper(4, { el, describe: phases.slice(1).map(p => p[3]),
      onStep(step) {
        nodes.forEach((node, i) => { node.dataset.current = String(i === step); });
        phase.textContent = phases[step][3];
      },
    });
    const graph = {
      operators: { cursor: { op: "StepRise", params: { count: 4 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
      } },
      stepMs: 850, stillMs: 0,
      render(frame) {
        let x = phases[0][2];
        for (let i = 1; i < phases.length; i++)
          x += (phases[i][2] - phases[i - 1][2]) * frame.values[`--reveal-${i}`];
        marker.setAttribute("transform", `translate(${x} 0)`);
      },
    };
    return { ...steps, leave, group: "trace", el, graph,
      notes: "What: The playhead follows a single read from an idle line to the stop pulse.\nWhy: Headers, spacing and every reply cost time even when a read has no payload.\nWhen: Plug a thermometer and request an ACK, then find both the receipt and report.",
      enter(...args) {
        steps.enter(...args);
        enter();
      },
    };
  },
});
