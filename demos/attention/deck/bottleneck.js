window.CracktroDeck.slide({
  id: "bottleneck",
  experience: {
    soundtrack: {
      handoff: { instrument: "pluck", motif: "chain", everyBars: 2, transpose: 12, gain: .008, cutoff: 1400 },
      direct: { instrument: "glass", notes: [69, 71, 73, 76], gain: .007, cutoff: 2400, cue: { step: 2 } },
    },
  },
  scope: true,
  css: `
    .bottleneck-slide { padding:70px 120px; }
    .slide.attention.bottleneck-slide .kicker { margin-bottom:22px; }
    .bottleneck-slide.active .kicker { animation:none; }
    .bottleneck-slide .path-controls { display:flex; align-items:center; gap:14px; margin:24px 0 36px; font-size:26px; }
    .bottleneck-slide button { padding:8px 18px; border:2px solid #61dafb; border-radius:8px; background:#102740; color:#edf8ff; font:700 23px var(--mono); cursor:pointer; }
    .bottleneck-slide button[aria-pressed="true"] { background:#61dafb; color:#102740; }
    .bottleneck-slide button:focus-visible { outline:4px solid #ffd166; outline-offset:4px; }
    .bottleneck-slide svg { display:block; width:100%; height:575px; }
    .bottleneck-slide .path-pulse { animation:path-run var(--travel) linear both; }
    @keyframes path-run { from { transform:translateX(0); } to { transform:translateX(1000px); } }
    .bottleneck-slide.cr-still .path-pulse, .still .bottleneck-slide .path-pulse,
    .motion-off .bottleneck-slide .path-pulse { animation:none; transform:translateX(1000px); }
    @media (prefers-reduced-motion:reduce) {
      .bottleneck-slide .path-pulse { animation:none; transform:translateX(1000px); }
    }
  `,
  build: ({ h, s, stepper, uid, url }) => {
    const blue = "#61dafb", gold = "#ffd166", white = "#edf8ff", muted = "#b5d0e0", slate = "#4e718a";
    const start = 425, end = start + 1000;
    const lengths = [4, 6];
    const buttons = lengths.map(length => h("button", { type:"button", "aria-pressed":"false" }, `${length} positions`));
    const stage = s("svg", { viewBox:"0 0 1680 575", role:"img" });
    const text = (x, y, value, size, fill = white, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":700, "text-anchor":anchor }, value);
    const line = (x1, x2, y, color, arrow) =>
      s("line", { x1, x2, y1:y, y2:y, stroke:color, "stroke-width":5, "marker-end":arrow ? url(arrow) : null });
    const pulse = (y, color, duration) => s("g", { class:"path-pulse", style:`--travel:${duration}ms` },
      s("circle", { cx:start, cy:y, r:35, fill:"none", stroke:color, "stroke-width":6 }));
    let count = 6, step = 0;
    const paint = () => {
      const xs = Array.from({ length:count }, (_, i) => start + i * (end - start) / (count - 1));
      stage.replaceChildren(
        s("defs", {}, ...[["chain", blue], ["shortcut", gold]].map(([name, color]) =>
          s("marker", { id:uid(name), markerWidth:5, markerHeight:5, refX:4, refY:2.5, orient:"auto" },
            s("path", { d:"M0 0 L5 2.5 L0 5 Z", fill:color })))),
        s("rect", { x:0, y:0, width:1680, height:245, rx:20, fill:"#102740" }),
        s("rect", { x:0, y:264, width:1680, height:243, rx:20, fill:"#102740" }),
        text(32, 63, "RECURRENCE", 26, blue),
        text(32, 125, step ? `${count - 1} handoffs` : "How many", 44),
        text(32, 163, step ? "one state at a time" : "handoffs?", 25, muted),
        text(32, 327, "SELF-ATTENTION", 26, gold),
        text(32, 389, step === 2 ? "1 handoff" : "Same endpoints", 44),
        text(32, 427, step === 2 ? "a direct connection" : "Can it skip the line?", 25, muted),
        ...xs.slice(1).map((x, i) => line(xs[i] + 30, x - 34, 128, step ? blue : slate, step ? "chain" : null)),
        ...xs.map((x, i) => s("g", {},
          s("circle", { cx:x, cy:128, r:27, fill:"#102740", stroke:step ? blue : slate, "stroke-width":4 }),
          text(x, 198, `h${i + 1}`, 25, white, "middle"))),
        text(start, 232, "first state", 24, muted, "middle"),
        text(end, 232, "last state", 24, muted, "middle"),
        line(start, end - 32, 387, step === 2 ? gold : slate, step === 2 ? "shortcut" : null),
        ...[start, end].map(x => s("circle", { cx:x, cy:387, r:23, fill:"#102740", stroke:step === 2 ? gold : slate, "stroke-width":4 })),
        text(start, 464, "first position", 24, muted, "middle"),
        text(end, 464, "last query", 24, muted, "middle"),
        ...(step ? [pulse(128, blue, (count - 1) * 320)] : []),
        ...(step === 2 ? [pulse(387, gold, 320)] : []),
        text(32, 559, "Dependency path only, not a runtime benchmark.", 25, muted));
      buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(count === lengths[i])));
      stage.setAttribute("aria-label", `${count} positions. ${step ? `The first recurrent state reaches the last through ${count - 1} sequential handoffs.` : "Predict how many recurrent handoffs the first state needs to reach the last."} ${step === 2 ? "In one self-attention layer the last query can read the first position directly when permitted." : "Next, compare the same endpoints with self-attention."} Path depth is not a runtime measurement.`);
    };
    buttons.forEach((button, i) => button.addEventListener("click", () => { count = lengths[i]; paint(); }));
    const el = h("section", { class:"slide attention bottleneck-slide" },
      h("p", { class:"kicker" }, "Paths to context"),
      h("h2", {}, "Recurrence makes the last word wait in line"),
      h("div", { class:"path-controls" }, h("span", {}, "Change the sequence length:"), ...buttons),
      stage);
    return {
      group:"mechanism", stepNav:true, el,
      ...stepper(2, {
        el,
        describe:[
          "Trace the chain from the first hidden state to the last: every intermediate state must hand off.",
          "Race the same dependency in one self-attention layer: the last query can read the first position directly."
        ],
        onStep(next) { step = next; paint(); }
      }),
      notes:"What: Follow information from the first position to the last by two routes.\nWhy: Each recurrent state depends on the preceding one; a query can read a permitted position directly.\nWhen: Try both lengths. The race shows dependency depth, not elapsed compute time.",
    };
  },
});
