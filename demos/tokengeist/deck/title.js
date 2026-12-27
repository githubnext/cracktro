window.CracktroDeck.slide({
  id: "title", scope: true,
  graph: {
    soundtrack: {
      ghost: { instrument: "glass", motif: "backward", beats: .5, everyBars: 3, gain: .032, cutoff: 1050 },
      afterimage: { instrument: "bloom", motif: ["trace", "imprint", "trace", "fade"], everyBars: 3, gain: .08, cutoff: 1250 },
      shadow: { instrument: "bass", motif: "shadow", everyBars: 3, transpose: -12, gain: .016 },
    },
  },
  css: `
    .tg-title h1 { font-size:98px; }
    .tg-ghost-stage { display:block; width:100%; height:500px; margin:26px 0 6px; overflow:visible; }
    .tg-tablet rect.tg-tab-body { fill:#f4f7fa; stroke:#9baebb; stroke-width:2; }
    .tg-tablet rect.tg-bar { fill:#c4d2dc; }
    .tg-tab-role { fill:#3c556b; font:700 22px ui-monospace,monospace; letter-spacing:.05em; }
    .tg-signal { fill:none; stroke-width:7; stroke-linecap:round; }
    .tg-ghost-body { fill:#edf6fb; stroke:#155276; stroke-width:5; }
    .tg-ghost-tag { fill:#155276; font:700 21px ui-monospace,monospace; letter-spacing:.08em; }
    .tg-ghost-quote { fill:#102d48; font:700 40px Georgia,serif; }
    .tg-ghost-ask { fill:#9d4418; font:700 25px system-ui,sans-serif; }
    .tg-sig-label { fill:#9d4418; font:700 24px ui-monospace,monospace; letter-spacing:.06em; }
    .tg-fog-label { fill:#28465d; font:italic 600 27px Georgia,serif; }
    .tg-signal { animation: tg-trace 1900ms cubic-bezier(.3,.6,.3,1) 250ms both paused; }
    .tg-ghost { animation: tg-rise 700ms ease-out both paused; }
    @keyframes tg-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes tg-rise { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }
    @media (prefers-reduced-motion:reduce) { .tg-signal,.tg-ghost { animation:none; } }
    .motion-off .tg-signal,.motion-off .tg-ghost,.still .tg-signal,.still .tg-ghost { animation:none; }
  `,
  build: ({ h, hbib, uid, url, preview }) => {
    const NS = "http://www.w3.org/2000/svg";
    const s = (tag, attrs = {}, ...kids) => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
      for (const kid of kids) node.append(kid);
      return node;
    };
    // Earlier turns of the synthetic build transcript, oldest first; roles match trace-model.js.
    const earlier = [["T1", "USER", 230, .62], ["T2", "ASSISTANT", 420, .7], ["T3", "TOOL", 610, .79],
      ["T4", "USER", 800, .89], ["T5", "ASSISTANT", 1000, 1]];
    const points = [];
    for (let x = 1236; x >= 120; x -= 6) {
      const t = (1236 - x) / 1116;
      const amp = 4 + 42 * (1 - t) ** 1.4;
      points.push(`${x} ${(232 + amp * Math.sin((1236 - x) / 24)).toFixed(1)}`);
    }
    const tablets = earlier.map(([turn, role, cx, k]) => {
      const w = 170 * k, tall = 128 * k;
      return s("g", { class: "tg-tablet", transform: `translate(${cx - w / 2} ${232 - tall / 2})` },
        s("rect", { class: "tg-tab-body", width: w, height: tall, rx: 14 }),
        s("rect", { class: "tg-bar", x: 18 * k, y: 30 * k, width: 120 * k, height: 14 * k, rx: 7 * k }),
        s("rect", { class: "tg-bar", x: 18 * k, y: 58 * k, width: 134 * k, height: 14 * k, rx: 7 * k }),
        s("rect", { class: "tg-bar", x: 18 * k, y: 86 * k, width: 88 * k, height: 14 * k, rx: 7 * k }));
    });
    const labels = earlier.map(([turn, role, cx]) =>
      s("text", { class: "tg-tab-role", x: cx, y: 340, "text-anchor": "middle" }, `${turn} ${role}`));
    const hem = "q -31 -30 -62 0 q -31 30 -62 0 ".repeat(3);
    const ghost = s("g", { class: "tg-ghost" },
      s("ellipse", { cx: 1436, cy: 250, rx: 235, ry: 228, fill: "#f0f7fb" }),
      s("path", { class: "tg-ghost-body", d: `M1250 470 L1250 200 C1250 92 1338 30 1436 30 C1534 30 1622 92 1622 200 L1622 470 ${hem}Z` }),
      s("text", { class: "tg-ghost-tag", x: 1436, y: 130, "text-anchor": "middle" }, "T6 / AGENT ANSWER"),
      s("text", { class: "tg-ghost-quote", x: 1436, y: 214, "text-anchor": "middle" }, "“Build 42 is"),
      s("text", { class: "tg-ghost-quote", x: 1436, y: 268, "text-anchor": "middle" }, "within budget.”"),
      s("text", { class: "tg-ghost-ask", x: 1436, y: 372, "text-anchor": "middle" }, "sources: ?"));
    const stage = s("svg", { class: "tg-ghost-stage", viewBox: "0 0 1668 500", role: "img",
      "aria-label": "An isolated agent answer, drawn as a ghost, sends a fading signal backward through five earlier turns that grow fainter with distance." },
      s("defs", {},
        s("linearGradient", { id: uid("sig"), gradientUnits: "userSpaceOnUse", x1: 1236, y1: 0, x2: 120, y2: 0 },
          s("stop", { offset: 0, "stop-color": "#9d4418", "stop-opacity": 1 }),
          s("stop", { offset: 1, "stop-color": "#9d4418", "stop-opacity": .12 })),
        s("linearGradient", { id: uid("fog"), gradientUnits: "userSpaceOnUse", x1: 120, y1: 0, x2: 1120, y2: 0 },
          s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": .82 }),
          s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }))),
      s("path", { class: "tg-signal", d: `M${points.join(" L")}`, stroke: url("sig"), pathLength: 1, "stroke-dasharray": "1 1" }),
      ...tablets,
      s("rect", { x: 0, y: 120, width: 1140, height: 240, fill: url("fog") }),
      ...labels,
      s("text", { class: "tg-sig-label", x: 1226, y: 404, "text-anchor": "end" }, "← TRACE BACKWARD"),
      s("text", { class: "tg-fog-label", x: 120, y: 420 }, "The direct signal can fade behind later turns."),
      s("text", { class: "tg-fog-label", x: 120, y: 458 }, "Which earlier turns supplied the facts?"),
      ghost);
    return {
      group: "intro",
      notes: "What: Open on one synthetic agent answer whose sources are unknown.\nWhy: The answer’s direct signal can fade behind later turns that restate earlier facts.\nWhen: Ask which earlier turn they would open first before moving on.",
      el: h("section", { class: "slide tg tg-title" }, h("header", {},
        h("p", { class: "tg-kicker" }, "Tokengeist / multi-turn attribution / arXiv 2607.22610v2"),
        preview(h("h1", {}, "A close match can hide the source"), "title"),
        h("p", { class: "tg-lead" }, "An agent answers after many turns. Which earlier turns actually supplied the claim?")),
      preview(stage, "visual"), h("p", { class: "tg-hint" }, hbib("tokengeist-v2", "Jessica Tang · Shraddha Barke · Sharad Agarwal"), " / 19 Nov 2026 · synthetic transcript shown")),
    };
  },
});
