window.CracktroDeck.slide({
  id: "next-step", scope: true,
  css: `
    .ns-stage { display:block; width:100%; height:590px; margin:22px 0 4px; overflow:visible; }
    .ns-paper { fill:#fffdf6; stroke:#9baebb; stroke-width:2; }
    .ns-mono { font:700 19px ui-monospace,monospace; letter-spacing:.06em; fill:#435b70; }
    .ns-row { font:600 25px ui-monospace,monospace; fill:#15283c; }
    .ns-quote { font:400 33px Georgia,serif; fill:#15283c; }
    .ns-big { font:700 128px/1 Georgia,serif; fill:#102d48; letter-spacing:-.04em; }
    .ns-key { font:800 34px ui-monospace,monospace; fill:#102d48; }
    .ns-thread { fill:none; stroke:#155276; stroke-width:6; stroke-linecap:round; opacity:0; }
    .ns-hop circle { fill:#f4f7fa; stroke:#9baebb; stroke-width:4; }
    .ns-hop text { font:700 21px ui-monospace,monospace; fill:#435b70; }
    .ns-veil { fill:#102d48; opacity:0; --cr-tween:opacity 500ms ease; }
    .ns-lens { transform:translate(0px,0px); }
    .ns-lens .ns-glass { fill:#ffffff; fill-opacity:.06; stroke:#102d48; stroke-width:14; }
    .ns-lens .ns-rim { fill:none; stroke:#e1f1f7; stroke-width:4; }
    .ns-lens line { stroke:#102d48; stroke-width:24; stroke-linecap:round; }
    .ns-hit { fill:#e1f1f7; stroke:#155276; stroke-width:3; opacity:0; --cr-tween:opacity 400ms ease; }
    .ns-strike { stroke:#9d4418; stroke-width:12; stroke-linecap:round; opacity:0; }
    .ns-stamp { opacity:0; transform-box:fill-box; transform-origin:center; }
    .ns-stamp rect { fill:#fff8f1; fill-opacity:.92; stroke:#9d4418; stroke-width:9; }
    .ns-stamp .ns-stamp-head { font:900 46px system-ui,sans-serif; letter-spacing:.12em; fill:#9d4418; }
    .ns-stamp .ns-stamp-sub { font:800 24px ui-monospace,monospace; fill:#9d4418; }
    .ns-stage + .tg-status { max-width:1150px; min-height:48px; }
    .ns-label { font:800 18px ui-monospace,monospace; letter-spacing:.12em; fill:#9d4418; }
    .ns-caveat { font:600 21px system-ui,sans-serif; fill:#435b70; }
    .ns-s1 .ns-thread, .ns-s2 .ns-thread { opacity:1; stroke-dasharray:1; animation: ns-draw 1100ms ease-out both paused; }
    .ns-s1 .ns-hop circle, .ns-s2 .ns-hop circle { fill:#e1f1f7; stroke:#155276; }
    .ns-s1 .ns-lens, .ns-s2 .ns-lens { transform:translate(800px,-81px); }
    .ns-s1 .ns-lens { animation: ns-travel 1300ms cubic-bezier(.5,0,.3,1) both paused; }
    .ns-s1 .ns-veil { opacity:.5; }
    .ns-s2 .ns-veil { opacity:.38; }
    .ns-s1 .ns-hit, .ns-s2 .ns-hit { opacity:1; }
    .ns-s2 .ns-strike { opacity:1; animation: ns-fade 300ms ease-out both paused; }
    .ns-s2 .ns-stamp { opacity:1; transform:rotate(-3deg); animation: ns-thump 420ms cubic-bezier(.2,1.4,.4,1) both paused; }
    .ns-s2 .ns-thread { animation:none; }
    @keyframes ns-draw { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes ns-travel { 0% { transform:translate(0px,0px); } 45% { transform:translate(210px,-100px); } 60% { transform:translate(210px,-100px); } 100% { transform:translate(800px,-81px); } }
    @keyframes ns-thump { from { opacity:0; transform:rotate(-3deg) scale(1.7); } to { opacity:1; transform:rotate(-3deg) scale(1); } }
    @keyframes ns-fade { from { opacity:0; } to { opacity:1; } }
    .still .ns-veil, .still .ns-hit, .still .ns-stage * { --cr-tween:none !important; animation:none !important; }
    .motion-off .ns-stage * { animation:none !important; --cr-tween:none !important; }
    @media (prefers-reduced-motion:reduce) { .ns-stage * { animation:none !important; --cr-tween:none !important; } }
  `,
  build: ({ h, frame, stepper, uid, url, preview }) => {
    const svg = (tag, attrs, ...kids) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      for (const kid of kids) node.append(typeof kid === "string" ? document.createTextNode(kid) : kid);
      return node;
    };
    const text = (x, y, cls, value, extra = {}) => svg("text", { x, y, class: cls, ...extra }, value);
    // Lens sits over the claim's "21" at rest; CSS translates it via T5 to the T3 duration row.
    const lensAt = [600, 330], hopAt = [810, 230], rowAt = [1400, 249], figureAt = [150, 300];

    const defs = svg("defs", {},
      svg("marker", { id: uid("tip"), viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto" },
        svg("path", { d: "M0 0 L10 5 L0 10 Z", fill: "#155276" })),
      svg("mask", { id: uid("holes"), maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1668, height: 560 },
        svg("rect", { x: 0, y: 0, width: 1668, height: 560, fill: "#fff" }),
        svg("circle", { class: "ns-hole-row", cx: rowAt[0], cy: rowAt[1], r: 118, fill: "#000" }),
        svg("circle", { class: "ns-hole-claim", cx: figureAt[0], cy: figureAt[1], r: 0, fill: "#000" })));

    const claim = svg("g", { transform: "translate(30 70) rotate(-3 220 170)" },
      svg("rect", { class: "ns-paper", x: 0, y: 0, width: 440, height: 340, rx: 6 }),
      svg("rect", { x: 0, y: 0, width: 440, height: 58, fill: "#edf3f7" }),
      text(24, 38, "ns-mono", "T6 · ASSISTANT · TARGET"),
      text(24, 116, "ns-quote", "“Build 42 ran"),
      text(24, 270, "ns-big", "21"),
      text(200, 270, "ns-quote", "minutes.”"),
      svg("line", { class: "ns-strike", x1: 14, y1: 250, x2: 190, y2: 186 }));

    const zig = Array.from({ length: 11 }, (_, i) => `L ${440 - i * 40} ${i % 2 ? 494 : 510}`).join(" ");
    const receipt = svg("g", { transform: "translate(1140 12)" },
      svg("path", { class: "ns-paper", d: `M0 0 H440 V510 ${zig} L0 510 Z` }),
      ...Array.from({ length: 10 }, (_, i) => svg("circle", { cx: 32 + i * 42, cy: 22, r: 6, fill: "#d6e1e9" })),
      text(28, 64, "ns-mono", "BUILD LOOKUP · TOOL RESULT"),
      svg("line", { x1: 28, y1: 82, x2: 412, y2: 82, stroke: "#9baebb", "stroke-width": 2, "stroke-dasharray": "8 7" }),
      text(28, 118, "ns-row", "turn ............ T3"),
      text(28, 152, "ns-row", "build ........... 42"),
      text(28, 186, "ns-row", "status ...... finished"),
      svg("rect", { class: "ns-hit", x: 14, y: 204, width: 412, height: 66, rx: 10 }),
      text(28, 232, "ns-mono", "duration"),
      text(260, 256, "ns-key", "12 min", { "text-anchor": "middle" }),
      text(28, 304, "ns-mono", "INSPECTION"),
      svg("rect", { x: 14, y: 316, width: 412, height: 154, rx: 10, fill: "none", stroke: "#9baebb", "stroke-width": 2, "stroke-dasharray": "8 7" }),
      text(220, 490, "ns-mono", "— end of record —", { "text-anchor": "middle" }));

    const thread = svg("path", { class: "ns-thread", pathLength: 1, "marker-end": url("tip"),
      d: `M 478 236 C 600 160, 700 190, ${hopAt[0] - 32} ${hopAt[1]} M ${hopAt[0] + 32} ${hopAt[1]} C 960 250, 1040 250, 1146 249` });
    const hop = svg("g", { class: "ns-hop" },
      svg("circle", { cx: hopAt[0], cy: hopAt[1], r: 30 }),
      text(hopAt[0], hopAt[1] + 8, "", "T5", { "text-anchor": "middle" }),
      text(hopAt[0], hopAt[1] + 72, "", "relay hop", { "text-anchor": "middle" }),
      text(hopAt[0], hopAt[1] - 52, "ns-label", "POINTER HELD FIXED", { "text-anchor": "middle" }));

    const veil = svg("rect", { class: "ns-veil", x: 0, y: 0, width: 1668, height: 528, mask: url("holes") });
    const lens = svg("g", { class: "ns-lens" },
      svg("line", { x1: lensAt[0] + 80, y1: lensAt[1] + 80, x2: lensAt[0] + 140, y2: lensAt[1] + 140 }),
      svg("circle", { class: "ns-glass", cx: lensAt[0], cy: lensAt[1], r: 108 }),
      svg("circle", { class: "ns-rim", cx: lensAt[0], cy: lensAt[1], r: 96 }));
    const stamp = svg("g", { class: "ns-stamp" },
      svg("rect", { x: 1172, y: 344, width: 376, height: 132, rx: 14 }),
      text(1360, 400, "ns-stamp-head", "REFUTED", { "text-anchor": "middle" }),
      text(1360, 452, "ns-stamp-sub", "record 12 ≠ claim 21", { "text-anchor": "middle" }));
    const caveat = svg("g", {},
      text(0, 548, "ns-caveat", "ORIGINAL SYNTHETIC EXAMPLE · hypothetical path, assumed not scored · no attribution model run"),
      text(0, 578, "ns-caveat", "Paper, appendix F and Impact Statement: attribution localizes where to look; it does not verify truth."));

    const stage = svg("svg", { class: "ns-stage", viewBox: "0 0 1668 590", role: "img",
      "aria-label": "Original synthetic scene. A claim slip from turn T6 says build 42 ran 21 minutes. A trace thread runs through relay hop T5 to a drawn tool receipt from turn T3 whose duration row reads 12 minutes. A magnifying lens and a REFUTED stamp mark the mismatch." },
      defs, claim, receipt, veil, thread, hop, lens, stamp, caveat);
    const holeClaim = defs.querySelector(".ns-hole-claim");

    const status = h("p", { class: "tg-status", role: "status" });
    const el = frame(h, "04 / synthetic transfer challenge", "The trace finds the receipt that refutes it",
      "The answer now says 21 minutes. Assume the path still runs T6 → T5 → T3.",
      preview(stage, "visual"), status);
    const lines = [
      "Before trusting “21 minutes”, which earlier turn would you open?",
      "The pointer passes T5 and lands on T3’s tool record: 12 minutes.",
      "12 ≠ 21. The path said where to look; reading the record refuted the claim.",
    ];
    return { group: "finale", el,
      notes: "What: Follow a held-fixed synthetic pointer from a drifted 21-minute claim through T5 to T3’s tool record of 12 minutes.\nWhy: Attribution localizes what to inspect; reading the source does the verifying, and here it refutes the claim (paper appendix F and Impact Statement).\nWhen: Pause on the claim and ask which turn to open, then reveal the receipt and stamp; say the path is assumed, not scored.",
      ...stepper(2, { el,
        describe: ["A trace thread runs from the 21-minute claim through T5; the lens lands on T3’s receipt row reading 12 minutes.",
          "The claim’s 21 is struck and a REFUTED stamp reads record 12 ≠ claim 21."],
        onStep(i) {
          stage.classList.toggle("ns-s1", i === 1);
          stage.classList.toggle("ns-s2", i === 2);
          holeClaim.setAttribute("r", i === 2 ? "110" : "0");
          status.textContent = lines[i];
        } }),
    };
  },
});
