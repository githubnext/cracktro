window.CracktroDeck.slide({
  id: "three-phases",
  scope: true,
  css: `
    .tp-stage { display: grid; grid-template-rows: 470px minmax(0, 1fr); height: 100%; }
    .tp-art { display: block; width: 1680px; height: 470px; overflow: visible; }
    .tp-art text { fill: var(--pd-ink); }
    .tp-art .tp-muted { fill: var(--pd-muted); }
    .tp-art .tp-mono { font-family: var(--mono); letter-spacing: .03em; }
    .tp-p2, .tp-p3 { opacity: 0; transition: opacity .5s ease; }
    .tp-x:not([data-step="0"]) .tp-p2, .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 { opacity: 1; }
    .tp-pop { opacity: 0; transform: scale(.2); transform-box: fill-box; transform-origin: center; transition: opacity .35s ease, transform .35s ease; }
    .tp-x .tp-p1 .tp-pop, .tp-x:not([data-step="0"]) .tp-p2 .tp-pop,
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 .tp-pop { opacity: var(--o, 1); transform: none; }
    .tp-wipe { transform: scaleX(0); transform-box: fill-box; transform-origin: left center; transition: transform 1.8s cubic-bezier(.3,.1,.3,1); }
    .tp-x .tp-p1 .tp-wipe, .tp-x:not([data-step="0"]) .tp-p2 .tp-wipe,
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-p3 .tp-wipe { transform: none; }
    .tp-def-mark { opacity: 0; transition: opacity .5s ease .3s; }
    .tp-x[data-step="3"] .tp-def-mark { opacity: 1; }
    .tp-cards, .tp-def { grid-area: 2 / 1; transition: opacity .5s ease; }
    .tp-cards { display: grid; grid-template-columns: 480px 640px 1fr; gap: 0; }
    .tp-x[data-step="3"] .tp-cards { opacity: 0; }
    .tp-card { padding: 14px 26px 0 22px; border-left: 4px solid var(--c); opacity: 0; transition: opacity .5s ease .2s;
      font: 500 25px/1.28 var(--sans); color: var(--pd-muted); }
    .tp-card b { display: block; color: var(--c); font: 750 22px/1.2 var(--mono); letter-spacing: .05em; margin-bottom: 8px; }
    .tp-card strong { color: var(--pd-ink); font-weight: 700; }
    .tp-card p + p { margin-top: 8px; }
    .tp-x .tp-card[data-p="1"], .tp-x:not([data-step="0"]) .tp-card[data-p="2"],
    .tp-x:is([data-step="2"], [data-step="3"]) .tp-card[data-p="3"] { opacity: 1; }
    .tp-def { opacity: 0; align-self: center; padding: 0 10px; }
    .tp-x[data-step="3"] .tp-def { opacity: 1; }
    .tp-def blockquote { margin: 0; font: 700 42px/1.24 var(--sans); color: var(--pd-ink); letter-spacing: -.01em; }
    .tp-def span { white-space: nowrap; } .tp-def .k3 { color: var(--pd-lock); } .tp-def .k2 { color: var(--pd-path); } .tp-def .k1 { color: var(--pd-imprint); }
    .tp-def cite { display: block; margin-top: 14px; font: 650 22px/1.2 var(--mono); color: var(--pd-muted); font-style: normal; }
    .tp-x.cr-still .tp-wipe, .tp-x.cr-still .tp-pop { transition: none; }
  `,
  build({ h, s, stepper, uid, url, frame }) {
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
    const centre = x => MID + 98 * Math.pow(1 - u(x), 1.1) * Math.sin(2 * Math.PI * 2.25 * u(x));
    const half = x => 24 + 96 * Math.pow(1 - u(x), 1.15) * (.8 + .2 * Math.cos(4 * Math.PI * 2.25 * u(x)));
    const pts = (from, to, f) => { const a = []; for (let x = from; x <= to + .1; x += 8) a.push([x, f(x)]); return a; };
    const line = p => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
    const p2Up = pts(CJ, LI, x => centre(x) - half(x)), p2Dn = pts(CJ, LI, x => centre(x) + half(x));
    const band2 = `${line(p2Up)}L${line(p2Dn.reverse()).slice(1)}Z`;
    const path2 = line(pts(CJ, LI, centre));

    const stars1 = [];
    for (let i = 0; i < 52; i++) {
      const x = X0 + 18 + rnd() * (CJ - X0 - 36), y = 56 + rnd() * 336;
      if (x < 230 && y > 350) continue;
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
        mono(X0 + 14, 384, "IMPRINT", 17, { fill: "var(--pd-ink)", opacity: .75 }),
        ...stars1,
        s("path", { d: `M${CJ} 404V${MID - 10}`, stroke: "var(--pd-ink)", "stroke-width": 3 }),
        star(CJ - 6, MID - 6, 13, "var(--pd-path)", 1, 600),
        mono(CJ, 440, "CRITICAL JUNCTURE", 21, { "text-anchor": "middle", "font-weight": 750 })),
      // Phase II
      s("g", { class: "tp-p2" },
        bracket(CJ, LI, "Phase II · Formation"),
        s("g", { class: "tp-wipe" },
          s("path", { d: band2, fill: "var(--pd-muted)", opacity: .26 }),
          s("path", { d: path2, fill: "none", stroke: "var(--pd-path)", "stroke-width": 5, "stroke-dasharray": "3 11", "stroke-linecap": "round" })),
        ...stars2,
        mono(CJ + 18, 66, "DIM = OUTSIDE THE RANGE: STILL EXIST, NO LONGER AVAILABLE", 16, { class: "tp-muted" })),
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
        star(1500, 92, 14, "var(--pd-option)", 1, 900),
        mono(1522, 98, "BETTER OPTION", 18, { fill: "var(--pd-option)" }),
        s("path", { d: `M1430 150H1580`, stroke: "var(--pd-lock)", "stroke-width": 4, "stroke-dasharray": "10 7" }),
        mono(1505, 140, "OUT OF REACH · OUR SKETCH", 16, { "text-anchor": "middle", fill: "var(--pd-lock)" }),
        mono(1425, 276, "CORRIDOR: FIXED CORE, VARIED PRACTICE", 16, { "text-anchor": "middle", class: "tp-muted" })),
      // legend
      s("g", { transform: "translate(1236 318)" },
        star(14, 0, 9, "var(--pd-option)", 1, 0),
        mono(46, 6, "options", 18, { class: "tp-muted" }),
        s("path", { d: "M0 32H22", stroke: "var(--pd-path)", "stroke-width": 5, "stroke-dasharray": "3 9", "stroke-linecap": "round" }),
        s("path", { d: "M22 32H34", stroke: "var(--pd-path)", "stroke-width": 5 }),
        mono(46, 38, "emerging path", 18, { class: "tp-muted" }),
        s("rect", { x: 0, y: 53, width: 34, height: 22, rx: 3, fill: "var(--pd-muted)", opacity: .35 }),
        mono(46, 70, "range of available options", 18, { class: "tp-muted" })),
      s("g", { class: "tp-def-mark" },
        mono((X0 + CJ) / 2, 470, "① unintended consequences", 18, { "text-anchor": "middle", fill: "var(--pd-imprint)", "font-weight": 750 }),
        mono((CJ + LI) / 2, 470, "② positive feedback", 18, { "text-anchor": "middle", fill: "var(--pd-path)", "font-weight": 750 }),
        mono((LI + XE) / 2, 470, "③ rigidified, potentially inefficient", 18, { "text-anchor": "middle", fill: "var(--pd-lock)", "font-weight": 750 })));
    svg.querySelectorAll(".tp-pop").forEach(node => node.closest(".tp-p1, .tp-p2, .tp-p3") || node.classList.remove("tp-pop"));

    const card = (p, color, head, ...lines) => h("div", { class: "tp-card", "data-p": p, style: `--c:${color}` },
      h("b", {}, head), ...lines.map(l => h("p", {}, ...l)));
    const cards = h("div", { class: "tp-cards" },
      card(1, "var(--pd-imprint)", "I · BROAD SCOPE",
        [h("strong", {}, "Shading = imprint:"), " history matters, but is not destiny."],
        ["Triggers can be big and deliberate: Matsushita’s studio deals for VHS."]),
      card(2, "var(--pd-path)", "II · SELF-REINFORCING REGIME",
        [h("strong", {}, "Options narrow in waves"), " as one pattern pulls choices in."],
        ["Still contingent (nonergodic): shading = choices still possible."]),
      card(3, "var(--pd-lock)", "III · CORRIDOR, NOT A POINT",
        [h("strong", {}, "Fixed deep structure, varied practice."), " Newcomers adopt it."],
        ["A better option can’t be chosen: potentially inefficient."]));
    const def = h("div", { class: "tp-def" },
      h("blockquote", {}, "“A ", h("span", { class: "k3" }, "rigidified, potentially inefficient"), " action pattern built up by the ",
        h("span", { class: "k1" }, "unintended consequences of former decisions"), " and ",
        h("span", { class: "k2" }, "positive feedback processes"), ".”"),
      h("cite", {}, "Definition of organizational path dependence · Sydow, Schreyögg & Koch (2009), PDF p. 8"));
    const stage = h("div", { class: "tp-stage" }, svg, cards, def);

    const el = frame("Figure 1, redrawn", "Options narrow in three phases into a corridor",
      "Read left to right: how much you can still choose (up) shrinks as time passes (right).", stage,
      h("span", {}, "Redrawn from Sydow, Schreyögg & Koch (2009), Figure 1, PDF p. 4 · phases pp. 3–7 · VHS p. 5 · definition p. 8"));
    el.classList.add("tp-x");
    const descriptions = [
      "Phase I, Preformation: a wide field of option stars over a lightly tapering purple shading, the institutional imprint. It ends at the critical juncture, where one option, the trigger, is marked in amber.",
      "Phase II, Formation: past the critical juncture a grey range of available options wobbles and narrows in waves around a dotted amber emerging path. Stars outside the range are dimmed: they exist but are no longer available.",
      "Phase III, Lock-in: after the lock-in line the path becomes a solid amber line inside a narrow coral corridor, with a dashed wiggle for varied practice. A better option sits above, out of reach.",
      "The phase cards give way to the definition: a rigidified, potentially inefficient action pattern built up by the unintended consequences of former decisions and positive feedback processes, colour-matched to the three phases.",
    ];
    return {
      el, group: "path",
      notes: "What: Figure 1 built phase by phase: a broad imprinted scope, a self-reinforcing narrowing, then a lock-in corridor.\nWhy: The phases tell you which property to look for when, and that lock-in is a corridor, not a single point.\nWhen: After the four properties, before the urn lab shows the narrowing happen.",
      ...stepper(3, {
        el,
        describe: descriptions.slice(1),
        onStep(i) { svg.setAttribute("aria-label", descriptions[i]); },
      }),
    };
  },
});
