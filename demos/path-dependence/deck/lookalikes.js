window.CracktroDeck.slide({
  id: "lookalikes",
  scope: true,
  css: `
    .la-root .pd-stage > svg { display: block; width: 100%; height: 100%; }
    .la-team { fill: var(--pd-ink); font: 800 26px/1 var(--display); }
    .la-sub { fill: var(--pd-muted); font: 600 18px/1 var(--sans); }
    .la-div { stroke: var(--pd-rule); stroke-width: 2; stroke-dasharray: 4 8; }
    .la-bed { fill: none; stroke: var(--pd-panel-2); stroke-width: 30; stroke-linecap: round; }
    .la-tie { stroke: var(--pd-rule); stroke-width: 4; }
    .la-rail { fill: none; stroke: var(--pd-muted); stroke-width: 3; }
    .la-booth { fill: var(--pd-panel-2); stroke: var(--pd-lock); stroke-width: 3; stroke-linejoin: round; }
    .la-sign rect { fill: var(--pd-panel-2); stroke: var(--pd-lock); stroke-width: 3; }
    .la-sign text { fill: var(--pd-lock); font: 800 15px/1 var(--mono); }
    .la-post { stroke: var(--pd-muted); stroke-width: 6; stroke-linecap: round; }
    .la-arm { fill: var(--pd-lock); transform-box: view-box; transform-origin: 330px 199px; transition: transform 1s cubic-bezier(.3, 1.3, .5, 1) .9s; }
    .la-root:not([data-step="0"]) .la-arm { transform: rotate(78deg); }
    .la-arm-stripe { fill: var(--pd-bg); }
    .la-armB { fill: var(--pd-lock); transform-box: view-box; transform-origin: 962px 226px; transition: transform 1s cubic-bezier(.3, 1.3, .5, 1) .9s; }
    .la-root:not([data-step="0"]) .la-armB { transform: translateY(-50px); }
    .la-fee { fill: var(--pd-lock); font: 800 16px/1 var(--mono); opacity: 0; }
    .la-root:is([data-step="0"], [data-step="1"]) .la-f1, .la-root[data-step="3"] .la-f4 { opacity: 1; }
    .la-root.active[data-step="2"] .la-f1 { opacity: 1; animation: la-off .01s steps(1) 1.8s forwards; }
    .la-root.active[data-step="2"] .la-f2 { animation: la-on .01s steps(1) 1.8s forwards, la-off .01s steps(1) 3.6s forwards; }
    .la-root.active[data-step="2"] .la-f3 { animation: la-on .01s steps(1) 3.6s forwards, la-off .01s steps(1) 5.4s forwards; }
    .la-root.active[data-step="2"] .la-f4 { animation: la-on .01s steps(1) 5.4s forwards; }
    .la-root[data-step="2"]:not(.active) .la-f4 { opacity: 1; }
    @keyframes la-on { to { opacity: 1; } }
    @keyframes la-off { to { opacity: 0; } }
    .la-root[data-step="1"] .la-bad2, .la-root:not([data-step="1"]) .la-bad1 { visibility: hidden; }
    .la-coin { fill: var(--pd-path); visibility: hidden; }
    .la-coin .la-ring { fill: none; stroke: var(--pd-bg); stroke-width: 3; }
    .la-root:not([data-step="0"]) .la-coin { visibility: visible; }
    .la-cart rect { fill: var(--pd-panel-2); stroke: var(--pd-ink); stroke-width: 3; }
    .la-cart circle { fill: var(--pd-muted); }
    .la-cart text { fill: var(--pd-ink); font: 800 15px/1 var(--mono); }
    .la-cartA { transition: transform 1.6s cubic-bezier(.4, 0, .3, 1) 1.5s; }
    .la-root:not([data-step="0"]) .la-cartA { transform: translateX(300px); }
    .la-stuck { fill: var(--pd-lock); font: 800 16px/1 var(--mono); letter-spacing: .05em; }
    .la-root:not([data-step="0"]) .la-stuckA { visibility: hidden; }
    .la-ok { fill: var(--pd-option); font: 800 21px/1 var(--sans); }
    .la-bad { fill: var(--pd-path); font: 800 21px/1 var(--sans); }
    .la-root[data-step="0"] :is(.la-ok, .la-bad, .la-try) { visibility: hidden; }
    .la-try { fill: var(--pd-ink); opacity: 0; }
    .la-loop { fill: none; stroke: var(--pd-path); stroke-width: 8; stroke-linecap: round; }
    .la-root[data-step="3"] .la-loop { stroke-width: 26; }
    .la-head { fill: var(--pd-path); stroke: var(--pd-bg); stroke-width: 4; stroke-linejoin: round; transform-box: fill-box; transform-origin: center; transition: transform 1.6s ease 1s; }
    .la-root:is([data-step="2"], [data-step="3"]) .la-head { transform: scale(1.6); }
    .la-ll { fill: var(--pd-ink); font: 700 18px/1 var(--sans); }
    .la-pl { fill: var(--pd-option); font: 700 18px/1 var(--sans); }
    .la-exit { fill: none; stroke: var(--pd-option); stroke-width: 5; stroke-linecap: round; stroke-dasharray: 2 12; }
    .la-flag, .la-flag2 { fill: var(--pd-option); }
    .la-exit, .la-flag, .la-flagt { transition: opacity 1.6s ease 1s; }
    .la-root:is([data-step="2"], [data-step="3"]) .la-exit { opacity: .28; }
    .la-newl { fill: var(--pd-option); font: 700 16px/1 var(--mono); }
    .la-run { fill: none; stroke: var(--pd-ink); stroke-width: 22; stroke-linecap: round; stroke-dasharray: .001 .999; }
    .la-root[data-step="0"] .la-run { stroke-dashoffset: -.62; }
    .la-root:not([data-step="3"]) .la-lamps { visibility: hidden; }
    .la-lamp circle { fill: none; stroke: var(--pd-muted); stroke-width: 3; }
    .la-lamp text { fill: var(--pd-muted); font: 700 19px/1 var(--sans); }
    .la-lamp.on circle { fill: var(--pd-path); stroke: var(--pd-path); }
    .la-lamp.on text { fill: var(--pd-ink); }
    .la-root.active:not([data-step="0"]) .la-coin { animation: la-drop .8s cubic-bezier(.5, 0, .7, 1) both; }
    .la-root.active:not([data-step="0"]) .la-run { animation: la-lap 1.8s linear infinite; }
    .la-root.active:not([data-step="0"]) .la-try { animation: la-try 1.8s linear infinite; }
    .la-root.active[data-step="2"] .la-loop { animation: la-grow 7.2s linear both; }
    .la-root.active[data-step="3"] .la-lamp { animation: la-fade .7s ease-out both; }
    .la-root.active[data-step="3"] .la-t1 { animation-delay: .9s; }
    .la-root.active[data-step="3"] .la-t2 { animation-delay: 1.8s; }
    @keyframes la-drop { from { transform: translateY(-40px); opacity: 0; } 60% { opacity: 1; } to { transform: none; opacity: 1; } }
    @keyframes la-grow { from { stroke-width: 8; } to { stroke-width: 26; } }
    @keyframes la-try { 0%, 44% { opacity: 0; transform: none; } 50% { opacity: 1; transform: none; } 58% { opacity: 1; transform: translateX(34px); } 68% { opacity: 0; transform: none; } 100% { opacity: 0; } }
    @keyframes la-lap { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -1; } }
    @keyframes la-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    html.motion-off .la-root *, .la-root.cr-still * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .la-root * { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const lamps = (cls, x0, labels, on) => s("g", { class: `la-lamps ${cls}` },
      ...labels.map((label, i) => {
        const x = x0 + [0, 150, 330][i];
        return s("g", { class: `la-lamp la-t${i} ${on[i] ? "on" : "off"}` },
          s("circle", { cx: x, cy: 413, r: 11 }),
          s("text", { x: x + 20, y: 420 }, label));
      }));
    const cart = (x, y, cls) => s("g", { class: `la-cart ${cls}` },
      s("rect", { x, y, width: 70, height: 36, rx: 8 }),
      s("text", { x: x + 35, y: y + 24, "text-anchor": "middle" }, "CI"),
      s("circle", { cx: x + 16, cy: y + 40, r: 7 }), s("circle", { cx: x + 54, cy: y + 40, r: 7 }));
    const Y = 250;
    const teamA = [
      s("text", { class: "la-team", x: 20, y: 34 }, "Team A · stuck at a toll"),
      s("text", { class: "la-sub", x: 20, y: 62 }, "one migration bill stands in the way"),
      s("path", { class: "la-bed", d: `M30 ${Y} H520` }),
      ...Array.from({ length: 17 }, (_, i) => s("path", { class: "la-tie", d: `M${40 + i * 29} ${Y - 14} V${Y + 14}` })),
      s("path", { class: "la-rail", d: `M30 ${Y - 6} H520 M30 ${Y + 6} H520` }),
      s("path", { class: "la-booth", d: "M350 236 V150 L380 128 L410 150 V236 Z" }),
      s("g", { class: "la-sign" }, s("rect", { x: 352, y: 90, width: 156, height: 28, rx: 5 }),
        s("text", { x: 430, y: 109, "text-anchor": "middle" }, "MIGRATION BILL")),
      s("g", { class: "la-coin" }, s("circle", { cx: 380, cy: 170, r: 16 }), s("circle", { class: "la-ring", cx: 380, cy: 170, r: 9 })),
      s("path", { class: "la-post", d: "M330 199 V240" }),
      s("g", { class: "la-arm" }, s("rect", { x: 210, y: 193, width: 124, height: 12, rx: 4 }),
        ...[226, 258, 290].map(x => s("rect", { class: "la-arm-stripe", x, y: 193, width: 12, height: 12 }))),
      s("path", { class: "la-post", d: `M532 ${Y + 4} V${Y - 52}`, style: "stroke: var(--pd-option); stroke-width: 3" }),
      s("path", { class: "la-flag2", d: `M532 ${Y - 52} L556 ${Y - 44} L532 ${Y - 36} Z` }),
      s("text", { class: "la-newl", x: 520, y: Y + 42, "text-anchor": "end" }, "new CI"),
      cart(140, 196, "la-cartA"),
      s("text", { class: "la-stuck la-stuckA", x: 175, y: 296, "text-anchor": "middle" }, "STUCK"),
      s("text", { class: "la-ok", x: 20, y: 374 }, "Paid once: the track is clear for good."),
    ];
    const CX = 830, CY = 205, R = 92;
    const loopD = `M${CX - R} ${CY} A${R} ${R} 0 1 1 ${CX + R} ${CY} A${R} ${R} 0 1 1 ${CX - R} ${CY}`;
    const teamB = [
      s("text", { class: "la-team", x: 600, y: 34 }, "Team B · stuck in a loop"),
      s("text", { class: "la-sub", x: 600, y: 62 }, "use pays off, so they use it more"),
      s("path", { class: "la-exit", d: `M${CX + R + 14} ${CY} H1080` }),
      s("path", { class: "la-post la-flagt", d: "M1086 211 V163", style: "stroke: var(--pd-option); stroke-width: 3" }),
      s("path", { class: "la-flag", d: "M1086 163 L1110 171 L1086 179 Z" }),
      s("text", { class: "la-newl", x: 1080, y: 237, "text-anchor": "end" }, "new CI"),
      s("path", { class: "la-loop", d: loopD }),
      s("path", { class: "la-head", d: `M${CX + R - 24} ${CY - 26} L${CX + R} ${CY + 2} L${CX + R + 24} ${CY - 26} Z` }),
      s("path", { class: "la-head", d: `M${CX - R + 24} ${CY + 26} L${CX - R} ${CY - 2} L${CX - R - 24} ${CY + 26} Z` }),
      s("text", { class: "la-ll", x: CX, y: CY - R - 22, "text-anchor": "middle" }, "use the old CI"),
      s("text", { class: "la-pl", x: CX, y: CY + R + 36, "text-anchor": "middle" }, "scripts & know-how pile up"),
      s("path", { class: "la-booth", d: "M972 192 V150 L992 136 L1012 150 V192 Z" }),
      s("g", { class: "la-coin" }, s("circle", { cx: 992, cy: 166, r: 11 }), s("circle", { class: "la-ring", cx: 992, cy: 166, r: 6 })),
      ...["$", "$$", "$$$", "$$$$"].map((f, i) => s("text", { class: `la-fee la-f${i + 1}`, x: 992, y: 126, "text-anchor": "middle" }, `EXIT ${f}`)),
      s("g", { class: "la-armB" }, s("rect", { x: 957, y: 180, width: 10, height: 50, rx: 3 }), s("rect", { class: "la-arm-stripe", x: 957, y: 196, width: 10, height: 10 })),
      s("path", { class: "la-run", pathLength: 1, d: loopD }),
      s("circle", { class: "la-try", cx: CX + R, cy: CY, r: 10 }),
      s("text", { class: "la-stuck la-stuckB", x: CX, y: CY + 6, "text-anchor": "middle" }, "STUCK"),
      s("text", { class: "la-bad la-bad1", x: 600, y: 374 }, "Paid once, still circling."),
      s("text", { class: "la-bad la-bad2", x: 600, y: 374 }, "Paid once, still circling: starve the loop."),
    ];
    const svg = s("svg", { viewBox: "0 0 1120 470", preserveAspectRatio: "xMidYMid meet", role: "img",
      "aria-label": "Two stuck CI teams side by side. Team A's cart waits at a toll gate marked migration bill; one payment lifts the barrier and the cart rolls on. Team B's cart circles a loop, use the old CI then scripts and know-how pile up, and the loop thickens each lap while the exit to new CI stays unused." },
      s("path", { class: "la-div", d: "M560 20 V430" }),
      ...teamA, ...teamB,
      lamps("la-lA", 30, ["open start", "no escalation", "no lock-in: it left"], [true, false, false]),
      lamps("la-lB", 610, ["open start", "escalation", "lock-in"], [true, true, true]),
      );

    const el = frame("Look-alikes · PDF pp. 8–10", "Pay a toll once and you're free; a loop raises the price",
      "Both start equally stuck. What does one payment fix? Our example.",
      svg,
      h("span", {}, "Sydow, Schreyögg & Koch (2009) · pp. 8–10"));
    el.classList.add("la-root");
    const describe = [
      "Two CI carts, both marked stuck. Team A's waits at a toll gate labelled migration bill. Team B's sits on a loop: use the old CI, then scripts and know-how pile up. An exit to new CI is open beside it.",
      "Each team pays once. A coin drops into Team A's booth, the barrier lifts and the cart rolls on to new CI: paid once, the track is clear for good. A coin drops into a booth at Team B's exit too and its barrier lifts, but its cart keeps circling and bounces off the exit every lap: paid once, still circling.",
      "Team B's loop grows thicker lap after lap, the exit fee on its booth climbs from one dollar sign to four, and the dotted exit to new CI fades; the new CI flag stays bright. Team B is still stuck, and only starving the loop will help.",
      "Both outcome lines stay. Below them the three tells light one at a time: Team A has an open start but no escalation and no lock-in, since it left; Team B lights open start, escalation and lock-in. Team B's loop keeps turning.",
    ];
    return {
      el, group: "loops",
      notes: "What: Two equally stuck CI teams (our example). Team A faces a one-time migration bill, a toll paid once. Team B is in a use → payoff loop that thickens with each lap. The paper (pp. 8–10) separates path dependence from six look-alikes: imprinting and escalating commitment lack an open start; sunk cost, structural inertia and institutionalizing lack escalation; reactive sequences are a chain, not a loop.\nWhy: Calling every sticky thing path dependence empties the term and aims at the wrong fix.\nWhen: Ask the room which team they are, and what keeps it going.",
      ...stepper(3, { el, describe }),
    };
  },
});
