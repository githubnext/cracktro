window.CracktroDeck.slide({
  id: "four-loops",
  scope: true,
  css: `
    .fl-root .pd-stage > svg { display: block; width: 100%; height: 100%; }
    .fl-surface { fill: var(--pd-panel-2); }
    .fl-groove { fill: #02040a; transform-box: view-box; transform-origin: 0 360px; transition: transform 1.4s cubic-bezier(.4, 0, .3, 1), fill-opacity 1.4s ease; }
    .fl-floor { transition: transform 1.4s cubic-bezier(.4, 0, .3, 1); }
    .fl-rut { fill: none; stroke: var(--pd-path); stroke-width: 6; stroke-linecap: round; }
    .fl-newp { transform-box: view-box; transform-origin: 0 360px; transition: transform 1.4s cubic-bezier(.4, 0, .3, 1); }
    .fl-newf { transition: transform 1.4s cubic-bezier(.4, 0, .3, 1); }
    .fl-new { fill: none; stroke: var(--pd-option); stroke-width: 5; stroke-linecap: round; stroke-dasharray: 2 12; vector-effect: non-scaling-stroke; }
    .fl-flag { fill: var(--pd-option); }
    .fl-pole { stroke: var(--pd-option); stroke-width: 3; }
    .fl-lbl { fill: var(--pd-muted); font: 700 16px/1 var(--mono); letter-spacing: .03em; }
    .fl-newl { fill: var(--pd-option); font: 700 18px/1 var(--mono); }
    .fl-n { fill: var(--pd-path); font: 800 22px/1 var(--display); }
    .fl-t { fill: var(--pd-ink); font: 600 18px/1 var(--sans); }
    .fl-engine { fill: var(--pd-panel-2); stroke: var(--pd-path); stroke-width: 3; }
    .fl-gear { fill: none; stroke: var(--pd-path); stroke-width: 5; stroke-dasharray: 5 5; }
    .fl-hub { fill: var(--pd-path); }
    .fl-cart rect { fill: var(--pd-panel-2); stroke: var(--pd-ink); stroke-width: 3; }
    .fl-cart circle { fill: var(--pd-ink); }
    .fl-pipe { fill: none; stroke: var(--pd-option); stroke-width: 9; stroke-linecap: square; stroke-linejoin: round; }
    .fl-bolt { fill: var(--pd-ink); }
    .fl-person { fill: var(--pd-ink); }
    .fl-plug rect { fill: var(--pd-panel-2); stroke: var(--pd-option); stroke-width: 3; }
    .fl-plug path { stroke: var(--pd-option); stroke-width: 5; stroke-linecap: round; }
    .fl-plug text { fill: var(--pd-option); font: 800 15px/1 var(--mono); }
    .fl-polish { fill: none; stroke: var(--pd-ink); stroke-width: 6; stroke-linecap: round; opacity: .85; }
    .fl-shine { fill: none; stroke: #fff; stroke-width: 6; stroke-linecap: round; stroke-dasharray: .1 .9; }
    .fl-sign path { fill: var(--pd-panel-2); stroke: var(--pd-path); stroke-width: 3; stroke-linejoin: round; }
    .fl-sign text { fill: var(--pd-path); font: 800 15px/1 var(--mono); }
    .fl-post { stroke: var(--pd-muted); stroke-width: 6; stroke-linecap: round; }
    .fl-dot { fill: none; stroke: var(--pd-ink); stroke-width: 12; stroke-linecap: round; stroke-dasharray: .001 .999; }
    .fl-fog ellipse { fill: var(--pd-imprint); opacity: .82; }
    .fl-fogk { fill: var(--pd-imprint); font: 800 22px/1 var(--display); }
    .fl-ret { fill: none; stroke: var(--pd-path); stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 14 10; transition: stroke-width 1.4s ease; }
    .fl-reth { fill: var(--pd-path); }
    .fl-retl { fill: var(--pd-path); font: 800 18px/1 var(--sans); }
    .fl-root[data-step="0"] .fl-groove { transform: scaleY(0.1); fill-opacity: 0.3; } .fl-root[data-step="0"] .fl-floor { transform: translateY(10px); }
    .fl-root[data-step="0"] .fl-newp { transform: scaleY(1); } .fl-root[data-step="0"] .fl-newf { transform: translateY(0px); }
    .fl-root[data-step="1"] .fl-groove { transform: scaleY(0.24); fill-opacity: 0.45; } .fl-root[data-step="1"] .fl-floor { transform: translateY(24px); }
    .fl-root[data-step="1"] .fl-newp { transform: scaleY(1.08); } .fl-root[data-step="1"] .fl-newf { transform: translateY(-15px); }
    .fl-root[data-step="2"] .fl-groove { transform: scaleY(0.38); fill-opacity: 0.6; } .fl-root[data-step="2"] .fl-floor { transform: translateY(38px); }
    .fl-root[data-step="2"] .fl-newp { transform: scaleY(1.16); } .fl-root[data-step="2"] .fl-newf { transform: translateY(-30px); }
    .fl-root[data-step="3"] .fl-groove { transform: scaleY(0.52); fill-opacity: 0.72; } .fl-root[data-step="3"] .fl-floor { transform: translateY(52px); }
    .fl-root[data-step="3"] .fl-newp { transform: scaleY(1.24); } .fl-root[data-step="3"] .fl-newf { transform: translateY(-46px); }
    .fl-root[data-step="4"] .fl-groove { transform: scaleY(0.66); fill-opacity: 0.85; } .fl-root[data-step="4"] .fl-floor { transform: translateY(66px); }
    .fl-root[data-step="4"] .fl-newp { transform: scaleY(1.316); } .fl-root[data-step="4"] .fl-newf { transform: translateY(-60px); }
    .fl-root[data-step="5"] .fl-groove { transform: scaleY(0.66); fill-opacity: 0.85; } .fl-root[data-step="5"] .fl-floor { transform: translateY(66px); }
    .fl-root[data-step="5"] .fl-newp { transform: scaleY(1.316); } .fl-root[data-step="5"] .fl-newf { transform: translateY(-60px); }
    .fl-root[data-step="0"] .fl-ret { stroke-width: 3; }
    .fl-root[data-step="1"] .fl-ret { stroke-width: 5; }
    .fl-root[data-step="2"] .fl-ret { stroke-width: 7; }
    .fl-root[data-step="3"] .fl-ret { stroke-width: 9; }
    .fl-root[data-step="4"] .fl-ret { stroke-width: 11; }
    .fl-root[data-step="5"] .fl-ret { stroke-width: 11; }
    .fl-root.active .fl-ret { animation: fl-flow 1.2s linear infinite; }
    @keyframes fl-flow { to { stroke-dashoffset: -24; } }
    .fl-pay:not([data-on]), .fl-fogg:not([data-on]) { visibility: hidden; }
    .fl-pay[data-on]:not([data-now]) { opacity: .62; }
    .fl-root.active .fl-cartm { animation: fl-roll 4s linear infinite; }
    .fl-root.active .fl-dot { animation: fl-lap 4s linear infinite; }
    .fl-root.active .fl-p1[data-now] .fl-pipe { stroke-dasharray: 1; animation: fl-draw 1.4s ease-out both; }
    .fl-root.active .fl-p1[data-now] .fl-bolt { animation: fl-pop .4s ease-out both; animation-delay: 1.2s; }
    .fl-root.active .fl-p2[data-now] .fl-plug { animation: fl-drop .6s cubic-bezier(.3, 1.4, .5, 1) both; }
    .fl-root:is([data-step="0"], [data-step="1"], [data-step="2"]) .fl-polishg { visibility: hidden; }
    .fl-root:is([data-step="4"], [data-step="5"]) .fl-polishg { opacity: .62; }
    .fl-root.active[data-step="3"] .fl-polish { stroke-dasharray: 1; animation: fl-draw 1.4s ease-out both; }
    .fl-root.active .fl-shine { animation: fl-lap 1.6s linear infinite; }
    .fl-root.active .fl-p4[data-now] .fl-sign { animation: fl-pop .6s ease-out both; }
    .fl-root.active .fl-p4[data-on] .fl-walker { animation: fl-march 2.4s linear infinite; }
    .fl-root.active .fl-fogg[data-on] .fl-fog { animation: fl-drift 5s ease-in-out infinite alternate; }
    @keyframes fl-roll { from { transform: translateX(0); } to { transform: translateX(760px); } }
    @keyframes fl-lap { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1; } }
    @keyframes fl-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes fl-pop { from { opacity: 0; transform: scale(.2); } to { opacity: 1; transform: none; } }
    @keyframes fl-drop { from { opacity: 0; transform: translateY(-46px); } to { opacity: 1; transform: none; } }
    @keyframes fl-march { from { transform: translateX(0); } to { transform: translateX(40px); } }
    @keyframes fl-drift { from { transform: translateX(0); } to { transform: translateX(-40px); } }
    html.motion-off .fl-root *, .fl-root.cr-still * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .fl-root * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; } }
  `,
  build({ hbib, h, s, stepper, frame }) {
    const ret = "M1090 360 H1092 Q1110 360 1110 378 V452 Q1110 470 1092 470 H48 Q30 470 30 452 V372";
    const person = (x, y, cls = "fl-person") => s("g", { class: cls, transform: `translate(${x} ${y})` },
      s("circle", { cx: 0, cy: -16, r: 7 }), s("path", { d: "M-10 6 Q-10 -6 0 -6 Q10 -6 10 6 Z" }));
    const label = (x, y, n, t, anchor = "start") => [
      s("text", { class: "fl-n", x, y, "text-anchor": anchor }, n),
      s("text", { class: "fl-t", x, y: y + 24, "text-anchor": anchor }, t)];

    const scene = [
      s("g", { class: "fl-newp" }, s("path", { class: "fl-new", d: "M150 360 C230 360 250 170 340 170 H900" })),
      s("g", { class: "fl-newf" },
        s("path", { class: "fl-pole", d: "M906 172 V122" }),
        s("path", { class: "fl-flag", d: "M906 122 L934 132 L906 142 Z" }),
        s("text", { class: "fl-newl", x: 892, y: 156, "text-anchor": "end" }, "new CI")),
      s("path", { class: "fl-ret", d: ret }),
      s("path", { class: "fl-reth", d: "M16 388 L30 366 L44 388 Z" }),
      s("text", { class: "fl-retl", x: 60, y: 458 }, "each payoff feeds more use"),
      s("rect", { class: "fl-surface", x: 30, y: 352, width: 920, height: 8, rx: 4 }),
      s("rect", { class: "fl-groove", x: 150, y: 360, width: 800, height: 100 }),
      s("g", { class: "fl-floor" },
        s("path", { class: "fl-rut", d: "M150 360 H950" }),
        s("g", { class: "fl-polishg" },
          s("path", { class: "fl-polish", pathLength: 1, d: "M620 352 H930" }),
          s("path", { class: "fl-shine", pathLength: 1, d: "M620 352 H930" })),
        s("g", { class: "fl-cartm" }, s("g", { class: "fl-cart" },
          s("rect", { x: 160, y: 331, width: 44, height: 20, rx: 4 }),
          s("circle", { cx: 172, cy: 354, r: 4 }), s("circle", { cx: 192, cy: 354, r: 4 })))),
      s("rect", { class: "fl-engine", x: 950, y: 316, width: 140, height: 92, rx: 14 }),
      s("circle", { class: "fl-gear", cx: 1020, cy: 362, r: 22 }),
      s("circle", { class: "fl-hub", cx: 1020, cy: 362, r: 8 }),
      s("text", { class: "fl-lbl", x: 1020, y: 432, "text-anchor": "middle" }, "old CI"),
      s("path", { class: "fl-dot", pathLength: 1, d: ret }),
    ];
    const pays = [
      s("g", { class: "fl-pay fl-p1" },
        s("path", { class: "fl-pipe", pathLength: 1, d: "M400 322 V300 H560 V322" }),
        s("path", { class: "fl-pipe", pathLength: 1, d: "M480 322 V300" }),
        s("path", { class: "fl-pipe", pathLength: 1, d: "M560 300 H600 V350" }),
        ...[[400, 300], [480, 300], [560, 300], [600, 300], [600, 348]].map(([cx, cy]) => s("circle", { class: "fl-bolt", cx, cy, r: 5 })),
        ...[400, 480, 560].map(x => person(x, 350)),
        ...label(400, 250, "1 Coordination", "every team's scripts bolt on")),
      s("g", { class: "fl-pay fl-p2" },
        ...["lint", "deploy", "cache"].map((t, i) => s("g", { class: "fl-plug", style: `animation-delay:${i * .35}s` },
          s("path", { d: `M995 ${316 - i * 34} v-6 M1045 ${316 - i * 34} v-6` }),
          s("rect", { x: 968, y: 282 - i * 34, width: 104, height: 28, rx: 6 }),
          s("text", { x: 1020, y: 301 - i * 34, "text-anchor": "middle" }, t))),
        ...label(1020, 176, "2 Complementarity", "add-ons fit only it", "middle")),
      s("g", { class: "fl-pay fl-p3" },
        ...label(775, 250, "3 Learning", "practice wears it smooth", "middle")),
      s("g", { class: "fl-pay fl-p4" },
        s("path", { class: "fl-post", d: "M130 350 V262" }),
        s("g", { class: "fl-sign" }, s("path", { d: "M84 262 H160 L176 276 L160 290 H84 Z" }),
          s("text", { x: 126, y: 281, "text-anchor": "middle" }, "old CI")),
        ...[40, 70, 100].map(x => person(x, 350, "fl-person fl-walker")),
        ...label(30, 200, "4 Expectations", "all follow the sign")),
    ];
    const fogG = s("g", { class: "fl-fogg" },
      s("g", { class: "fl-fog" }, ...[[300, 190, 90, 40], [450, 112, 110, 36], [620, 108, 110, 36], [780, 114, 110, 36], [920, 104, 90, 40]].map(([cx, cy, rx, ry]) => s("ellipse", { cx, cy, rx, ry }))),
      s("text", { class: "fl-fogk", x: 30, y: 30 }, "Fog hides the new road but digs no rut"),
      s("text", { class: "fl-lbl", x: 30, y: 56 }, "ambiguity · power · complexity: no loop back (p. 13)"));

    const svg = s("svg", { viewBox: "0 0 1120 490", preserveAspectRatio: "xMidYMid meet", role: "img",
      "aria-label": "A CI road forks: a dashed new branch climbs to new CI; the old branch is a groove to the old CI with a cart in it and a return loop labelled each payoff feeds more use. Four payoffs appear one at a time, and each makes the groove deeper and darker, sinks the cart lower and lifts the new road further away: pipes bolted between teams, add-ons stacked on the old CI, practice polishing the groove smooth, and teams following a signpost to the old CI. Fog then veils the new road; the groove does not deepen and fog adds no loop." },
      ...scene, ...pays, fogG);

    const el = frame("Self-reinforcing mechanisms · PDF pp. 10–13", "Four payoffs each wear the old CI\u2019s rut deeper",
      "Any one payoff feeds more use and digs the rut; they often combine (p. 12).",
      svg,
      h("span", {}, [hbib("sydow-2009", "Sydow et al. (2009)"), " · pp. 10–13 · our examples · depth schematic"]));
    el.classList.add("fl-root");
    const describe = [
      "A CI road forks. A dashed new branch climbs to new CI; the old branch is a shallow groove to the old CI, with a cart rolling in it. A return loop, each payoff feeds more use, runs from the old CI back to the start.",
      "Coordination: pipes bolted between three teams plug into the old road. Everyone's scripts assume the old CI. The groove gets deeper and darker, the cart sits lower and the new road rises further away.",
      "Complementarity: add-ons (lint, deploy, cache) stack onto the old CI and fit only it. The groove deepens again.",
      "Learning: practice polishes the groove floor smooth; it deepens again and the new road climbs further.",
      "Adaptive expectations: a signpost points to the old CI and teams follow it. The groove is deepest now. Loops often combine (p. 12).",
      "Fog veils the new road: ambiguity, power and complexity. The groove does not deepen and fog adds no loop of its own: fog alone digs no rut (p. 13).",
    ];
    return {
      el, group: "loops",
      notes: "What: One illustrated fork. Each self-reinforcing mechanism (pp. 10–12) is a distinct physical payoff on the old branch: coordination = pipes between teams, complementarity = stacked add-ons, learning = practice polishing the groove, adaptive expectations = a signpost everyone follows. Each deepens the groove and lifts the new road (schematic). Fog last, digging nothing: enhancing contexts are neither necessary nor sufficient (p. 13). Loops often combine (p. 12). Software examples are ours.\nWhy: A path claim needs a named payoff that feeds back; ambiguity or power is fog, not a loop.\nWhen: After each payoff, ask the room which tool in their org it holds.",
      ...stepper(5, {
        el,
        describe,
        onStep(i) {
          pays.forEach((p, k) => {
            if (k + 1 <= i) p.dataset.on = ""; else delete p.dataset.on;
            if (k + 1 === i) p.dataset.now = ""; else delete p.dataset.now;
          });
          if (i === 5) fogG.dataset.on = ""; else delete fogG.dataset.on;
        },
      }),
    };
  },
});
