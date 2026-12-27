window.CracktroDeck.slide({
  id: "three-phases",
  scope: true,
  css: `
    .tp-stage { display: grid; grid-template-rows: 424px minmax(0, 1fr); height: 100%; }
    .tp-art { display: block; width: 1516px; height: 424px; overflow: visible; }
    .tp-art text { fill: var(--pd-ink); }
    .tp-art .tp-muted { fill: var(--pd-muted); }
    .tp-art .tp-mono { font-family: var(--mono); letter-spacing: .03em; }
    .tp-p2, .tp-p3 { opacity: 0; --cr-tween: opacity .5s ease; }
    .tp-x:not([data-step="0"]) .tp-p2, .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 { opacity: 1; }
    .tp-pop { opacity: 0; transform: scale(.2); transform-box: fill-box; transform-origin: center; --cr-tween: opacity .35s ease, transform .35s ease; }
    .tp-x .tp-p1 .tp-pop, .tp-x:not([data-step="0"]) .tp-p2 .tp-pop,
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 .tp-pop { opacity: var(--o, 1); transform: none; }
    .tp-wipe { transform: scaleX(0); transform-box: fill-box; transform-origin: left center; --cr-tween: transform 1.8s cubic-bezier(.3,.1,.3,1); }
    .tp-x .tp-p1 .tp-wipe, .tp-x:not([data-step="0"]) .tp-p2 .tp-wipe,
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 .tp-wipe { transform: none; }
    .tp-cards, .tp-def { grid-area: 2 / 1; --cr-tween: opacity .5s ease; }
    .tp-cards { display: grid; grid-template-columns: 433px 577px 1fr; gap: 0; }
    .tp-x[data-step="3"] .tp-cards { opacity: 0; }
    .tp-card { padding: 14px 26px 0 22px; border-left: 4px solid var(--c); opacity: 0; --cr-tween: opacity .5s ease .2s;
      font: 500 29px/1.22 var(--sans); color: var(--pd-muted); white-space: nowrap; }
    .tp-card[data-p="3"] { white-space: normal; }
    .tp-card b { display: block; color: var(--c); font: 750 24px/1.2 var(--mono); letter-spacing: .05em; margin-bottom: 8px; }
    .tp-card strong { color: var(--pd-ink); font-weight: 700; }
    .tp-card p + p { margin-top: 8px; }
    .tp-x .tp-card[data-p="1"], .tp-x:not([data-step="0"]) .tp-card[data-p="2"],
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-card[data-p="3"] { opacity: 1; }
    .tp-def { opacity: 0; align-self: center; padding: 0 10px; }
    .tp-x[data-step="3"] .tp-def { opacity: 1; }
    .tp-def blockquote { margin: 0; font: 700 42px/1.24 var(--sans); color: var(--pd-ink); letter-spacing: -.01em; }
    .tp-def span { white-space: nowrap; } .tp-def .k3 { color: var(--pd-lock); } .tp-def .k2 { color: var(--pd-path); } .tp-def .k1 { color: var(--pd-imprint); }
    .tp-def cite { display: block; margin-top: 14px; font: 650 22px/1.2 var(--mono); color: var(--pd-muted); font-style: normal; }
    .tp-x.cr-still .tp-wipe, .tp-x.cr-still .tp-pop { --cr-tween: none; }
  `,
  build({ preview, hbib, h, s, stepper, uid, url, frame }) {
    const X0 = 96, CJ = 560, LI = 1200, XE = 1650, MID = 222;
    const text = (x, y, label, size, extra = {}) => s("text", { x, y, style: `font-size:${size}px`, ...extra }, label);
    const mono = (x, y, label, size, extra = {}) => text(x, y, label, size, { ...extra, class: `tp-mono ${extra.class || ""}` });
    const star = (x, y, r, color, o, delay) => s("path", {
      class: "tp-pop", style: `--o:${o};transition-delay:${delay}ms`,
      d: `M${x - r} ${y}H${x + r}M${x - r / 2} ${y - .87 * r}L${x + r / 2} ${y + .87 * r}M${x - r / 2} ${y + .87 * r}L${x + r / 2} ${y - .87 * r}`,
      stroke: color, "stroke-width": 3.2, "stroke-linecap": "round",
    });
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // Phase I: imprinted, gently tapering range of options.
    const p1Top = x => 66 + (x - X0) / (CJ - X0) * 44, p1Bot = x => 382 - (x - X0) / (CJ - X0) * 46;
    // Phase II: band wobbles around the emerging path and narrows in waves.
    const u = x => (x - CJ) / (LI - CJ);
    const centre = x => MID + 34 * Math.pow(1 - u(x), 1.1) * Math.sin(2 * Math.PI * 2.25 * u(x));
    // Each wave takes a step out of the width: monotone, with a plateau between waves.
    const W = 3, steps = v => v - Math.sin(2 * Math.PI * W * v) / (2 * Math.PI * W);
    const half = x => 26 + 90 * (1 - steps(u(x)));
    const pts = (from, to, f) => { const a = []; for (let x = from; x <= to + .1; x += 8) a.push([x, f(x)]); return a; };
    const line = p => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
    const p2Up = pts(CJ, LI, x => centre(x) - half(x)), p2Dn = pts(CJ, LI, x => centre(x) + half(x));
    const band2 = `${line(p2Up)}L${line(p2Dn.reverse()).slice(1)}Z`;
    const path2 = line(pts(CJ, LI, centre));

    const stars1 = [];
    for (let i = 0; i < 52; i++) {
      const x = X0 + 18 + rnd() * (CJ - X0 - 36), y = 56 + rnd() * 336;
      if ((x < 230 && y > 350) || (x < 400 && y < 112) || x < X0 + 30) continue;
      stars1.push(star(x, y, 10, "var(--pd-option)", 1, (x - X0) * 1.3));
    }
    const stars2 = [];
    for (let i = 0; i < 46; i++) {
      const x = CJ + 22 + rnd() * (LI - CJ - 40), y = 52 + rnd() * 340;
      if (y < 76) continue;
      const inside = Math.abs(y - centre(x)) < half(x) - 6;
      stars2.push(star(x, y, 10, "var(--pd-option)", inside ? 1 : .3, (x - CJ) * 2.4));
    }
    const stars3 = [];
    for (let x = LI + 36; x < XE - 10; x += 52) stars3.push(star(x, MID, 9, "var(--pd-option)", .9, (x - LI) * 3.2));
    const wig = pts(LI, XE, x => MID + 11 * Math.sin((x - LI) / 23) * Math.sin((x - LI) / 71));

    const bracket = (a, b, label, cls) => s("g", { class: cls },
      s("path", { d: `M${a + 6} 46V34H${b - 6}V46`, fill: "none", stroke: "var(--pd-muted)", "stroke-width": 2.5 }),
      text((a + b) / 2, 26, label, 26, { "text-anchor": "middle", "font-weight": 800 }));

    const svg = s("svg", { class: "tp-art", viewBox: "0 0 1680 470", role: "img", "data-cr-chart": "" },
      s("defs", {},
        s("marker", { id: uid("tip"), viewBox: "0 0 12 12", refX: 10, refY: 6, markerWidth: 6, markerHeight: 6, orient: "auto" },
          s("path", { d: "M0 0L12 6 0 12Z", fill: "var(--pd-muted)" })),
        s("marker", { id: uid("tip2"), viewBox: "0 0 12 12", refX: 10, refY: 6, markerWidth: 5, markerHeight: 5, orient: "auto-start-reverse" },
          s("path", { d: "M0 0L12 6 0 12Z", fill: "var(--pd-ink)" })),
        s("linearGradient", { id: uid("imprint"), x2: 1 },
          s("stop", { offset: "0", "stop-color": "var(--pd-imprint)", "stop-opacity": .55 }),
          s("stop", { offset: "1", "stop-color": "var(--pd-imprint)", "stop-opacity": .38 }))),
      // axes
      s("path", { d: `M${X0 - 14} 404H1668`, stroke: "var(--pd-muted)", "stroke-width": 3, "marker-end": url("tip") }),
      s("path", { d: `M${X0 - 14} 404V40`, stroke: "var(--pd-muted)", "stroke-width": 3 }),
      mono(1662, 440, "t", 26, { "text-anchor": "end" }),
      s("g", { transform: `translate(${X0 - 50} 222) rotate(-90)` },
        mono(0, -8, "SCOPE / RANGE OF VARIETY", 18, { "text-anchor": "middle", class: "tp-muted" }),
        mono(0, 16, "(MANAGERIAL DISCRETION)", 16, { "text-anchor": "middle", class: "tp-muted" })),
      // Phase I
      s("g", { class: "tp-p1" },
        bracket(X0, CJ, "Phase I · Preformation"),
        s("path", { class: "tp-wipe", d: `M${X0} ${p1Top(X0)}L${CJ} ${p1Top(CJ)}L${CJ} ${p1Bot(CJ)}L${X0} ${p1Bot(X0)}Z`, fill: url("imprint") }),
        ...stars1,
        s("path", { d: `M${X0 + 14} ${p1Top(X0) + 6}V${p1Bot(X0) - 32}`, stroke: "var(--pd-ink)", "stroke-width": 2.5, "marker-start": url("tip2"), "marker-end": url("tip2") }),
        mono(X0 + 30, 98, "WIDE = MANY CHOICES OPEN", 17, { fill: "var(--pd-ink)", "font-weight": 700 }),
        s("path", { d: `M${CJ} 404V${MID - 10}`, stroke: "var(--pd-ink)", "stroke-width": 3 }),
        star(CJ - 6, MID - 6, 13, "var(--pd-path)", 1, 600),
        mono(CJ, 440, "CRITICAL JUNCTURE", 21, { "text-anchor": "middle", "font-weight": 750 })),
      // Phase II
      s("g", { class: "tp-p2" },
        bracket(CJ, LI, "Phase II · Formation"),
        s("g", { class: "tp-wipe" },
          s("path", { d: band2, fill: "var(--pd-muted)", opacity: .26 }),
          s("path", { d: path2, fill: "none", stroke: "var(--pd-path)", "stroke-width": 5, "stroke-dasharray": "3 11", "stroke-linecap": "round" })),
        ...stars2),
      // Phase III
      s("g", { class: "tp-p3" },
        bracket(LI, XE, "Phase III · Lock-in"),
        s("g", { class: "tp-wipe" },
          s("rect", { x: LI, y: MID - 26, width: XE - LI, height: 52, fill: "var(--pd-lock)", opacity: .3 }),
          s("path", { d: `M${LI} ${MID - 26}H${XE}M${LI} ${MID + 26}H${XE}`, stroke: "var(--pd-lock)", "stroke-width": 2 }),
          s("path", { d: line(wig), fill: "none", stroke: "var(--pd-ink)", "stroke-width": 3, opacity: .85, "stroke-dasharray": "6 6" }),
          s("path", { d: `M${LI} ${MID}H${XE}`, stroke: "var(--pd-path)", "stroke-width": 6 })),
        ...stars3,
        s("path", { d: `M${LI} 404V${MID + 26}`, stroke: "var(--pd-ink)", "stroke-width": 3 }),
        mono(LI, 440, "LOCK-IN", 21, { "text-anchor": "middle", "font-weight": 750 }),
        s("path", { d: `M${LI} ${MID - 26}H${XE}`, stroke: "var(--pd-lock)", "stroke-width": 7, "stroke-linecap": "round" }),
        s("path", { d: `M1440 ${MID - 34}V118`, stroke: "var(--pd-option)", "stroke-width": 3, "stroke-dasharray": "5 8", opacity: .45 }),
        s("path", { d: `M1440 ${MID - 2}V${MID - 22}`, stroke: "var(--pd-ink)", "stroke-width": 4, "stroke-linecap": "round" }),
        s("path", { d: `M1420 ${MID - 31}H1460`, stroke: "var(--pd-ink)", "stroke-width": 6, "stroke-linecap": "round" }),
        s("path", { d: `M1452 ${MID - 62}l16 16m0 -16l-16 16`, stroke: "var(--pd-lock)", "stroke-width": 5, "stroke-linecap": "round" }),
        star(1440, 96, 22, "var(--pd-option)", 1, 900),
        mono(1474, 103, "BETTER OPTION", 22, { fill: "var(--pd-option)", "font-weight": 700 }),
        mono(1478, 166, "BLOCKED BY THE WALL", 17, { fill: "var(--pd-lock)", "font-weight": 700 }),
        s("path", { d: `M${LI + 16} ${MID - 22}V${MID + 22}`, stroke: "var(--pd-ink)", "stroke-width": 2.5, "marker-start": url("tip2"), "marker-end": url("tip2") }),
        mono(LI + 8, 270, "NARROW = LITTLE CHOICE LEFT", 17, { fill: "var(--pd-ink)", "font-weight": 700 })),
      // legend
      s("g", { transform: "translate(712 456)" },
        star(10, 0, 8, "var(--pd-option)", 1, 0),
        mono(28, 6, "option", 17, { class: "tp-muted" }),
        s("path", { d: "M120 0H142", stroke: "var(--pd-path)", "stroke-width": 5, "stroke-dasharray": "3 9", "stroke-linecap": "round" }),
        s("path", { d: "M142 0H154", stroke: "var(--pd-path)", "stroke-width": 5 }),
        mono(164, 6, "path", 17, { class: "tp-muted" }),
        s("rect", { x: 236, y: -10, width: 30, height: 20, rx: 3, fill: "var(--pd-muted)", opacity: .35 }),
        mono(276, 6, "open choices", 17, { class: "tp-muted" })),
      );
    svg.querySelectorAll(".tp-pop").forEach(node => node.closest(".tp-p1, .tp-p2, .tp-p3") || node.classList.remove("tp-pop"));
    svg.querySelectorAll(".tp-wipe, .tp-pop").forEach(node => node.setAttribute("data-cr-chart-mark", ""));

    const card = (p, color, head, ...lines) => h("div", { class: "tp-card", "data-p": p, style: `--c:${color}` },
      h("b", {}, head), ...lines.map(l => h("p", {}, ...l)));
    const cards = h("div", { class: "tp-cards" },
      card(1, "var(--pd-imprint)", "I · BROAD SCOPE",
        [h("strong", {}, "An imprint,"), " not a destiny"]),
      card(2, "var(--pd-path)", "II · SELF-REINFORCING",
        [h("strong", {}, "Choices pulled in,"), " wave by wave"]),
      card(3, "var(--pd-lock)", "III · CORRIDOR",
        [h("strong", {}, "Newcomers adopt it;"), " ordinary choices can’t dislodge the core practice"]));
    const def = h("div", { class: "tp-def" },
      h("blockquote", {}, "Path dependence: “a ", h("span", { class: "k3" }, "rigidified, potentially inefficient"), " action pattern”"),
      h("cite", {}, ["Sydow, Schreyögg & Koch (2009)", ", PDF p. 8"]));
    const stage = h("div", { class: "tp-stage" }, svg, cards, def);

    preview(svg, "visual", undefined, [0, 0, .42, 1]);
    const el = frame("Figure 1, redrawn", "Each wave of reinforcement shrinks the choices until only a corridor is left",
      "The band’s top-to-bottom width is the choice still open. It narrows over time.", stage,
      h("span", {}, ["Figure 1 redrawn · ", hbib("sydow-2009", "Sydow et al. 2009"), ", PDF pp. 3–8"]));
    el.classList.add("tp-x");
    const descriptions = [
      "Phase I, Preformation: a wide field of option stars over a lightly tapering purple shading, the institutional imprint. It ends at the critical juncture, where one option, the trigger, is marked in amber.",
      "Phase II, Formation: past the critical juncture a grey range of available options shrinks step by step, one wave at a time, around a dotted amber emerging path. Stars outside the range are dimmed: they exist but are no longer available.",
      "Phase III, Lock-in: after the lock-in line the path becomes a solid amber line inside a narrow coral corridor, with a dashed wiggle for varied practice. A better option sits above the corridor’s closed top wall; a short arrow up from the path is stopped at the wall and crossed out: ordinary choices can’t dislodge the core practice.",
      "The phase cards give way to one line of the definition: path dependence is a rigidified, potentially inefficient action pattern.",
    ];
    return {
      el, group: "path",
      notes: "What: Figure 1 built phase by phase: a broad imprinted scope, a self-reinforcing narrowing, then a lock-in corridor.\nWhy: The phases show when choice was still open and when it closed, and that lock-in is a corridor, not a single point. History matters in every phase, so it identifies nothing on its own.\nWhen: Right after the hook, before the urn lab shows the narrowing happen.",
      ...stepper(3, {
        el,
        describe: descriptions.slice(1),
        onStep(i) { svg.setAttribute("aria-label", descriptions[i]); },
      }),
    };
  },
});
