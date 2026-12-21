window.CracktroDeck.slide({
  id: "your-story", scope: true,
  css: `
    .tg-rail { display:block; width:100%; height:560px; margin:22px 0 4px; overflow:visible; }
    .tg-rail .tg-reveal-later { visibility:hidden; }
    .tg-track { fill:none; stroke:#c4d2dc; stroke-width:12; stroke-linecap:round; }
    .tg-track.tg-far { stroke:#e3eaef; stroke-dasharray:22 16; }
    .tg-track.tg-pruned { stroke:#c4d2dc; stroke-dasharray:18 14; }
    .tg-run { fill:none; stroke:#155276; stroke-width:12; stroke-linecap:round; }
    .tg-chev { fill:none; stroke:#fff; stroke-width:5; stroke-linecap:round; stroke-linejoin:round; }
    .tg-stop { fill:#fff; stroke:#155276; stroke-width:6; }
    .tg-stop.tg-far { stroke:#c4d2dc; }
    .tg-claim { fill:#155276; }
    .tg-claim-text { fill:#fff; font:700 24px ui-monospace,monospace; letter-spacing:.06em; }
    .tg-role { fill:#15283c; font:700 23px system-ui,sans-serif; }
    .tg-hop { fill:#435b70; font:700 21px ui-monospace,monospace; }
    .tg-faint { fill:#7d909f; font:italic 600 24px Georgia,serif; }
    .tg-rule { fill:#fff8f1; stroke:#9d4418; stroke-width:4; }
    .tg-rule-num { fill:#9d4418; }
    .tg-rule-num-text { fill:#fff; font:700 30px Georgia,serif; }
    .tg-rule-title { fill:#9d4418; font:750 25px system-ui,sans-serif; letter-spacing:.12em; }
    .tg-rule-text { fill:#15283c; font:600 25px system-ui,sans-serif; }
    .tg-boom { stroke:#9d4418; stroke-width:18; stroke-dasharray:16 12; }
    .tg-boom-post { fill:#9d4418; }
    .tg-lever { stroke:#9d4418; stroke-width:8; stroke-linecap:round; }
    .tg-cut { stroke:#9d4418; stroke-width:7; stroke-linecap:round; }
    .tg-buffer { fill:#28465d; }
    .tg-engine { animation:tg-stop-train 700ms ease-out both; }
    .tg-engine.tg-reveal-later { animation:none; }
    @keyframes tg-stop-train { from { transform:translateX(110px); } to { transform:none; } }
    .tg-run { animation:tg-run 1100ms ease-out both; }
    .tg-run.tg-late { animation-delay:900ms; }
    .tg-gate { animation:tg-drop 520ms ease-out 1700ms both; }
    @keyframes tg-run { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes tg-drop { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:none; } }
    @media (prefers-reduced-motion:reduce) { .tg-run,.tg-gate,.tg-engine { animation:none; } }
    .motion-off .tg-run,.motion-off .tg-gate,.motion-off .tg-engine,.still .tg-run,.still .tg-gate,.still .tg-engine { animation:none; }
  `,
  build: ({ h, frame, stepper, uid }) => {
    const NS = "http://www.w3.org/2000/svg";
    const s = (tag, attrs = {}, ...kids) => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
      for (const kid of kids) node.append(kid);
      return node;
    };
    const t = (cls, x, y, text, anchor = "middle") => s("text", { class: cls, x, y, "text-anchor": anchor }, text);
    const chev = (x, y) => s("path", { class: "tg-chev", d: `M${x + 9} ${y - 12}L${x - 5} ${y}L${x + 9} ${y + 12}` });
    const stop = (x, y, far) => s("circle", { class: far ? "tg-stop tg-far" : "tg-stop", cx: x, cy: y, r: 17 });
    const rule = (id, x, y, w, num, title, lines) => s("g", { class: "tg-gate", id },
      s("rect", { class: "tg-rule", x, y, width: w, height: 82 + lines.length * 34, rx: 16 }),
      s("circle", { class: "tg-rule-num", cx: x + 38, cy: y + 38, r: 22 }),
      t("tg-rule-num-text", x + 38, y + 48, num),
      t("tg-rule-title", x + 74, y + 47, title, "start"),
      ...lines.map((line, i) => t("tg-rule-text", x + 28, y + 88 + i * 34, line, "start")));
    const upper = "M1240 300C1160 300 1150 130 1050 130L880 130";
    const pruned = "M1240 300C1170 300 1170 440 1090 440L1040 440";
    const rail = s("svg", { class: "tg-rail", viewBox: "0 0 1668 560", role: "img",
      "aria-label": "Rail-map analogy read right to left. From the claim, the trace reaches a turn with a switch: the strongest branch and a branch within the relative cutoff continue, a weaker branch is pruned. The upper branch ends at a user turn, an origin. The main line is closed by a depth-limit barrier; earlier turns beyond it are not visited." },
      s("path", { class: "tg-track tg-far", d: "M760 300L90 300" }),
      s("path", { class: "tg-track", d: "M1560 300L760 300" }),
      s("path", { class: "tg-track", d: upper }),
      s("path", { class: "tg-track tg-pruned", d: pruned }),
      s("path", { class: "tg-run", d: "M1560 300L770 300", pathLength: 1, "stroke-dasharray": "1 1" }),
      s("path", { class: "tg-run tg-late", d: upper, pathLength: 1, "stroke-dasharray": "1 1" }),
      ...[1450, 1150, 980].map(x => chev(x, 300)), chev(1150 - 160, 130),
      s("rect", { class: "tg-buffer", x: 862, y: 104, width: 16, height: 52, rx: 4 }),
      s("path", { class: "tg-lever", d: "M870 116L846 96M870 144L846 164" }),
      ...[620, 450, 280, 110].map(x => stop(x, 300, true)),
      t("tg-faint", 365, 262, "earlier turns, not visited"),
      stop(1300, 300), stop(1080, 300), stop(900, 300), stop(960, 130),
      s("circle", { class: "tg-claim", cx: 1580, cy: 300, r: 58 }),
      t("tg-claim-text", 1580, 309, "CLAIM"),
      t("tg-role", 1580, 214, "target span"),
      t("tg-role", 1300, 262, "assistant"), t("tg-hop", 1300, 352, "hop 1"),
      t("tg-role", 1080, 262, "assistant"), t("tg-hop", 1080, 352, "hop 2"),
      t("tg-role", 900, 262, "assistant"), t("tg-hop", 900, 352, "hop d_max"),
      t("tg-role", 960, 94, "user turn: origin"), t("tg-hop", 960, 176, "hop 2"),
      s("path", { class: "tg-cut", d: "M1016 418l40 44M1056 418l-40 44" }),
      t("tg-hop", 1100, 500, "pruned: < α × strongest"),
      t("tg-hop", 1125, 216, "kept: ≥ α × strongest", "end"),
      s("g", { class: "tg-gate" },
        s("rect", { class: "tg-boom-post", x: 778, y: 228, width: 18, height: 150, rx: 6 }),
        s("line", { class: "tg-boom", x1: 787, y1: 238, x2: 787, y2: 368 })),
      s("path", { class: "tg-lever", d: "M1240 300L1206 248" }),
      s("circle", { class: "tg-rule-num", cx: 1240, cy: 300, r: 11 }),
      rule(uid("cutoff"), 1180, 18, 486, "1", "RELATIVE CUTOFF α", ["At each turn, keep a branch only if", "score ≥ α × that turn’s strongest."]),
      rule(uid("depth"), 250, 384, 560, "2", "DEPTH LIMIT d_max", ["After d_max hops back, the trail ends,", "even if earlier turns remain."]));
    const [farTrack, , upperTrack, prunedTrack, , upperRun, , , , upperChev,
      upperBuffer, upperLever, far1, far2, far3, far4, farLabel, , , , upperStop,
      , , , , , , , , , upperRole, upperHop, cut, prunedLabel, keptLabel,
      gate, switchLever, switchDot, cutoffRule, depthRule] = rail.children;
    const forks = [upperTrack, prunedTrack, upperRun, upperChev, upperBuffer, upperLever, upperStop,
      upperRole, upperHop, cut, prunedLabel, keptLabel, switchLever, switchDot, cutoffRule];
    const train = s("g", { class: "tg-engine", "aria-hidden": "true" },
      s("path", { d: "M818 298 L838 273 H901 V242 H973 V312 H818 Z", fill: "#155276" }),
      s("rect", { x: 915, y: 254, width: 43, height: 23, rx: 4, fill: "#e1f1f7" }),
      s("rect", { x: 843, y: 253, width: 16, height: 23, fill: "#155276" }),
      s("circle", { cx: 854, cy: 315, r: 12, fill: "#102d48", stroke: "#fff", "stroke-width": 3 }),
      s("circle", { cx: 951, cy: 315, r: 12, fill: "#102d48", stroke: "#fff", "stroke-width": 3 }));
    rail.append(train);
    const barrier = [farTrack, far1, far2, far3, far4, farLabel, gate, depthRule, train];
    const el = frame(h, "Story / read right to left", "Cut weak branches. Stop at the hop limit.",
      "The scorer stays fixed. Follow the arrows backward to see what stops the trace.",
      rail, h("p", { class: "tg-hint" }, "Rail-map analogy, no measured values. User and system turns are origins."));
    return { group: "story", header: true, el,
      notes: "What: Introduce the two rules the story band varies: the relative cutoff and the depth limit.\nWhy: The scorer stays fixed, so any difference comes from how far and how widely the trace follows it.\nWhen: Trace the map right to left, then ask which rule could keep a real origin out of reach.",
      ...stepper(2, { el, describe: ["The relative cutoff trims weak branches.", "The hop limit closes the line."],
        onStep(i) {
          for (const [parts, step] of [[forks, 1], [barrier, 2]]) {
            for (const part of parts) part.classList.toggle("tg-reveal-later", i < step);
          }
        } }),
    };
  },
});
