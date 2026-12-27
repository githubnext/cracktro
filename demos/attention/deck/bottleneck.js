window.CracktroDeck.slide({
  id: "bottleneck",
  graph: {
    soundtrack: {
      handoff: { instrument: "pluck", motif: "chain", everyBars: 2, transpose: 12, gain: .008, cutoff: 1400 },
      direct: { instrument: "glass", notes: [69, 71, 73, 76], gain: .007, cutoff: 2400, cue: { step: 2 } },
    },
  },
  scope: true,
  css: `
    .bottleneck-slide { padding:70px 120px; }
    .bottleneck-slide .kicker { margin-bottom:22px; }
    .bottleneck-slide.active .kicker { animation:none; }
    .bottleneck-slide h2 { max-width:1600px; }
    .bottleneck-slide .comparison-controls { display:flex; align-items:center; gap:14px; margin-top:26px; font-size:23px; }
    .bottleneck-slide .comparison-controls span { color:var(--muted); background:#102740; padding:6px 10px; border-radius:6px; }
    .bottleneck-slide button { padding:8px 18px; border:2px solid #61dafb; border-radius:8px; background:#102740; color:#edf8ff; font:700 23px var(--mono); cursor:pointer; }
    .bottleneck-slide button[aria-pressed="true"] { background:#61dafb; color:#102740; }
    .bottleneck-slide button:focus-visible { outline:4px solid #ffd166; outline-offset:4px; }
    .bottleneck-slide .comparison-stage { width:100%; height:620px; margin-top:10px; }
    .bottleneck-slide .comparison-stage svg { width:100%; height:100%; }
    .bottleneck-slide .comparison-stage text { paint-order:stroke; stroke:#102740; stroke-width:6px; stroke-linejoin:round; }
    .bottleneck-slide .dependency { stroke-dasharray:12 8; animation: dependency-flow 1.4s linear 2 paused; }
    @keyframes dependency-flow { from { stroke-dashoffset:40; } to { stroke-dashoffset:0; } }
    .still .bottleneck-slide .dependency, .motion-off .bottleneck-slide .dependency { animation:none; }
    @media (prefers-reduced-motion:reduce) { .bottleneck-slide .dependency { animation:none; } }
  `,
  build: ({ h, s, stepper, uid, url, preview }) => {
    const blue = "#61dafb", gold = "#ffd166", white = "#edf8ff", muted = "#cbe0ea";
    const text = (x, y, value, size = 25, fill = white, weight = 600, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":weight, "text-anchor":anchor }, value);
    const stage = s("svg", { viewBox:"0 0 1680 620", role:"img" });
    const buttons = [4, 6].map(count => h("button", { type:"button", "aria-pressed":"false" }, `${count} positions`));
    let count = 6;
    let step = 0;
    const paint = () => {
      const start = 470, end = 1510;
      const recurrentColor = step >= 2 ? "#789bae" : blue;
      const xs = Array.from({ length:count }, (_, i) => start + i * (end - start) / (count - 1));
      const recurrent = xs.map((x, i) => s("g", {},
        s("rect", { x:x-49, y:145, width:98, height:62, rx:31, fill:"#102740", stroke:recurrentColor, "stroke-width":4 }),
        text(x, 185, `h${i+1}`, 27, white, 700, "middle")));
      const handoffs = xs.slice(1).map((x, i) => s("line", {
        x1:xs[i]+52, y1:176, x2:x-58, y2:176, stroke:recurrentColor, "stroke-width":5,
        "marker-end":url("recurrent-arrow"), class:"dependency"
      }));
      const inputs = xs.map((x, i) => s("g", {},
        s("rect", { x:x-32, y:448, width:64, height:64, rx:32, fill:"#102740", stroke:gold, "stroke-width":3 }),
        text(x, 489, String(i+1), 25, white, 700, "middle")));
      const links = xs.map((x, i) => s("line", {
        x1:x, y1:443, x2:end-270+i*330/(count-1), y2:338, stroke:gold, "stroke-width":5,
        "marker-end":url("attention-arrow"), class:"dependency"
      }));
      stage.replaceChildren(
        s("defs", {},
          s("marker", { id:uid("recurrent-arrow"), markerWidth:8, markerHeight:8, refX:7, refY:4, orient:"auto" },
            s("path", { d:"M0 0 L8 4 L0 8 Z", fill:recurrentColor })),
          s("marker", { id:uid("attention-arrow"), markerWidth:4, markerHeight:4, refX:3.5, refY:2, orient:"auto" },
            s("path", { d:"M0 0 L4 2 L0 4 Z", fill:gold }))),
        text(20, 65, "RECURRENCE", 26, recurrentColor, 800),
        text(20, 104, "state = running context", 22, step >= 2 ? recurrentColor : muted),
        text(20, 176, step >= 1 ? `${count-1} hops` : "How many hops", step >= 1 ? 52 : 29, white, 800),
        text(20, 220, step >= 1 ? "path length to last state" : "to the last state?", 23, muted),
        ...recurrent,
        ...(step >= 1 ? handoffs : []),
        text(20, 325, "SELF-ATTENTION", 26, gold, 800),
        text(20, 364, "query seeks relevant positions", 22, muted),
        text(20, 438, step >= 2 ? "1 hop" : "Compare the path", step >= 2 ? 52 : 29, step >= 2 ? gold : white, 800),
        text(20, 495, step >= 2 ? "path length, not runtime" : "to the same endpoint", 23, muted),
        ...(step >= 2 ? [text(20, 527, "per position, including itself", 23, muted)] : []),
        ...(step >= 2 ? links : []),
        ...inputs,
        s("rect", { x:end-290, y:265, width:380, height:65, rx:32, fill:"#102740", stroke:gold, "stroke-width":4 }),
        text(end-100, 306, "last query", 25, white, 700, "middle"),
        text(470, 560, "Each number is a position; arrows show possible information paths.", 22, muted),
        text(470, 598, "Path depth is not runtime: attention also compares positions and uses memory.", 22, muted));
      buttons.forEach((button, i) => button.setAttribute("aria-pressed", String([4, 6][i] === count)));
      stage.setAttribute("aria-label", `${count} positions. ${step >= 1 ? `A unidirectional recurrent model passes information to the last state through ${count-1} sequential handoffs.` : "Predict how information reaches the last recurrent state."} ${step >= 2 ? "In one self-attention layer the last query can directly attend to each shown position, including itself." : "Compare with self-attention next."} Path depth is not a runtime measurement.`);
    };
    buttons.forEach((button, i) => button.addEventListener("click", () => { count = [4, 6][i]; paint(); }));
    const el = h("section", { class:"slide attention bottleneck-slide" },
      h("p", { class:"kicker" }, "Paths to context"),
      preview(h("h2", {}, "Recurrence serializes the path to context"), "title", [.05, .05, .90, .28]),
      h("div", { class:"comparison-controls" }, h("span", {}, "Compare sequence lengths:"), ...buttons),
      h("div", { class:"comparison-stage" },
        preview(stage, "visual", [.04, .36, .92, .59], [.23, .18, .75, .67])));
    paint();
    return {
      group:"mechanism", stepNav:true, el,
      ...stepper(2, {
        el,
        describe:[
          "A unidirectional recurrent model passes information through each successive hidden state.",
          "The last query can attend directly to every shown position in one self-attention layer."
        ],
        onStep(next) { step = next; paint(); }
      }),
      notes:"What: Compare paths to the last position in recurrence and self-attention.\nWhy: The recurrent hidden state depends on the preceding state; a self-attention layer connects permitted positions directly.\nWhen: Reveal each path, then change the sequence length. Path depth is not a speed benchmark.",
    };
  },
});
