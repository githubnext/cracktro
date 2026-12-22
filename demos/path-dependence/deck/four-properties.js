window.CracktroDeck.slide({
  id: "four-properties",
  scope: true,
  css: `
    .fp-art { overflow: visible; }
    .fp-art text { fill: var(--pd-ink); }
    .fp-art .fp-muted { fill: var(--pd-muted); }
    .fp-art .fp-mono { font-family: var(--mono); letter-spacing: .03em; }
    .fp-wash, .fp-wash-text, .fp-tag, .fp-lead, .fp-cut, .fp-ghost, .fp-g0, .fp-g3, .fp-say, .fp-ask { transition: opacity .5s ease; }
    .fp-x:not([data-step="0"]) .fp-wash, .fp-x:not([data-step="0"]) .fp-wash-text { opacity: 0; }
    .fp-tag { opacity: 0; transition: opacity .45s ease, transform 1.1s cubic-bezier(.2,.7,.2,1); }
    .fp-x:not([data-step="0"]) .fp-tag { opacity: 1; }
    .fp-x[data-step="3"] .fp-tag.fp-dim { opacity: .62; }
    .fp-better { opacity: 0; transition: opacity .4s ease; }
    .fp-x:is([data-step="2"], [data-step="3"]) .fp-better { opacity: 1; transition-delay: 1.15s; }
    .fp-lead { opacity: 0; }
    .fp-x:is([data-step="2"], [data-step="3"]) .fp-lead { opacity: 1; transition-delay: .9s; }
    .fp-cut { opacity: .3; }
    .fp-x:is([data-step="2"], [data-step="3"]) .fp-cut { opacity: 1; }
    .fp-ghost { opacity: .35; }
    .fp-x[data-step="2"] .fp-ghost { opacity: 1; }
    .fp-g3, .fp-ask { opacity: 0; }
    .fp-x[data-step="3"] .fp-g3, .fp-x[data-step="3"] .fp-ask { opacity: 1; }
    .fp-x[data-step="3"] .fp-g0 { opacity: 0; }
    .fp-chip { transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(0); transition: transform .5s cubic-bezier(.2,.7,.2,1); }
    .fp-x[data-step="3"] .fp-chip { transform: none; }
    .fp-say { opacity: 0; }
    .fp-x[data-step="0"] .fp-say[data-say="0"], .fp-x[data-step="1"] .fp-say[data-say="1"],
    .fp-x[data-step="2"] .fp-say[data-say="2"], .fp-x[data-step="3"] .fp-say[data-say="3"] { opacity: 1; }
    .fp-x.cr-still :is(.fp-tag, .fp-better, .fp-lead, .fp-chip, .fp-wash, .fp-wash-text) { transition: none; }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const X0 = 40, CJ = 560, LI = 1180, XE = 1680, MID = 300, AX = 510;
    const text = (x, y, label, size, extra = {}) => s("text", { x, y, style: `font-size:${size}px`, ...extra }, label);
    const mono = (x, y, label, size, extra = {}) => text(x, y, label, size, { ...extra, class: `fp-mono ${extra.class || ""}` });
    const star = (x, y, r, color, op = 1) => s("path", {
      d: `M${x - r} ${y}H${x + r}M${x - r / 2} ${y - .87 * r}L${x + r / 2} ${y + .87 * r}M${x - r / 2} ${y + .87 * r}L${x + r / 2} ${y - .87 * r}`,
      stroke: color, "stroke-width": 3, "stroke-linecap": "round", opacity: op,
    });
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // Schematic Figure 1: open field, narrowing band, corridor.
    const field = [];
    for (let i = 0; i < 34; i++) field.push(star(X0 + 30 + rnd() * (CJ - X0 - 60), 210 + rnd() * 250, 8, "var(--pd-option)", .9));
    const band = `M${CJ} ${MID - 140} C${CJ + 260} ${MID - 140} ${LI - 300} ${MID - 30} ${LI} ${MID - 30}`
      + ` V${MID + 30} C${LI - 300} ${MID + 30} ${CJ + 260} ${MID + 140} ${CJ} ${MID + 140} Z`;
    const pathD = `M${CJ} ${MID} C${CJ + 120} ${MID + 90} ${CJ + 230} ${MID - 80} ${CJ + 360} ${MID - 10}`
      + ` S${LI - 120} ${MID + 20} ${LI} ${MID} H${XE - 8}`;
    const onPath = [];
    for (let x = CJ + 420; x < XE - 20; x += 70) onPath.push(star(x, MID + (x < LI ? 6 : 0), 7, "var(--pd-option)", .95));
    const art = s("g", {},
      s("rect", { x: X0, y: 140, width: CJ - X0, height: 340, rx: 10, fill: "var(--pd-imprint)", opacity: .14 }),
      ...field,
      s("path", { d: band, fill: "var(--pd-muted)", opacity: .22 }),
      s("path", { d: `M${LI} ${MID - 30}H${XE}V${MID + 30}H${LI}Z`, fill: "var(--pd-lock)", opacity: .22, stroke: "var(--pd-lock)", "stroke-width": 3 }),
      s("g", { class: "fp-ghost" },
        s("path", { d: `M${CJ} ${MID} C${CJ + 90} ${MID - 40} ${CJ + 200} ${MID - 100} ${CJ + 300} ${MID - 100}`, fill: "none", stroke: "var(--pd-ink)", "stroke-width": 3, "stroke-dasharray": "4 9", "stroke-linecap": "round" }),
        s("path", { d: `M${CJ} ${MID} C${CJ + 90} ${MID + 60} ${CJ + 200} ${MID + 110} ${CJ + 300} ${MID + 110}`, fill: "none", stroke: "var(--pd-ink)", "stroke-width": 3, "stroke-dasharray": "4 9", "stroke-linecap": "round" })),
      s("path", { d: pathD, fill: "none", stroke: "var(--pd-path)", "stroke-width": 6, "stroke-linecap": "round" }),
      ...onPath,
      star(CJ, MID, 13, "var(--pd-path)"),
      s("g", { class: "fp-better" },
        star(1250, 380, 12, "var(--pd-option)"),
        mono(1274, 386, "BETTER OPTION, OUT OF REACH · SKETCH", 16, { fill: "var(--pd-option)" })),
      ...[CJ, LI].map(x => s("path", { class: "fp-cut", d: `M${x} 120V${AX}`, stroke: "var(--pd-ink)", "stroke-width": 2, "stroke-dasharray": "6 6" })),
      s("path", { d: `M${X0} ${AX}H${XE}`, stroke: "var(--pd-rule)", "stroke-width": 2, "marker-end": url("tip") }),
      mono((X0 + CJ) / 2, AX + 34, "I · PREFORMATION", 20, { class: "fp-muted", "text-anchor": "middle" }),
      mono((CJ + LI) / 2, AX + 34, "II · FORMATION", 20, { class: "fp-muted", "text-anchor": "middle" }),
      mono((LI + XE) / 2, AX + 34, "III · LOCK-IN", 20, { class: "fp-muted", "text-anchor": "middle" }));

    const wash = s("rect", { class: "fp-wash", x: X0, y: 120, width: XE - X0, height: AX - 120, rx: 12, fill: url("imprint"), stroke: "var(--pd-imprint)", "stroke-width": 2 });
    const washText = s("g", { class: "fp-wash-text" },
      text(X0, 62, "“History matters”", 58, { "font-weight": 850 }),
      text(X0 + 560, 62, "covers every phase, so it tells nothing apart.", 32, { class: "fp-muted" }));

    const tags = [
      { name: "Nonpredictability", gloss: "outcome open; later ever more predictable", start: [0, 14], end: [56, 136], color: "var(--pd-option)" },
      { name: "Nonergodicity", gloss: "several outcomes; history selects", start: [420, 14], end: [770, 116], color: "var(--pd-ink)" },
      { name: "Inflexibility", gloss: "actors entrapped; no switching", start: [840, 14], end: [1220, 178], color: "var(--pd-lock)" },
      { name: "Inefficiency", gloss: "locked into an inferior solution", gloss3: "potentially inferior, vs a named standard",
        start: [1260, 14], end: [1240, 414], color: "var(--pd-lock)", potential: true },
    ];
    const tagEls = tags.map(t => {
      const g = s("g", { class: `fp-tag ${t.potential ? "" : "fp-dim"}` },
        s("rect", { x: 0, y: 0, width: 400, height: 76, rx: 8, fill: "var(--pd-bg)", stroke: t.color, "stroke-width": 3,
          "stroke-dasharray": t.potential ? "10 7" : "none" }),
        text(16, 36, t.name, 32, { "font-weight": 800 }),
        text(16, 64, t.gloss, 21, { class: `fp-muted ${t.gloss3 ? "fp-g0" : ""}` }),
        ...(t.gloss3 ? [text(16, 64, t.gloss3, 21, { class: "fp-g3", fill: "var(--pd-lock)" })] : []));
      return [g, t];
    });
    const leads = s("g", { class: "fp-lead", stroke: "var(--pd-ink)", "stroke-width": 2, fill: "none" },
      s("path", { d: `M800 192L${CJ + 230} ${MID - 88}` }),
      s("path", { d: `M1400 254V${MID - 32}` }),
      s("path", { d: `M1250 414V394` }));

    const levels = ["GROUP", "DEPARTMENT", "ORGANIZATION", "FIELD"], bw = (XE - CJ - 3 * 18) / 4;
    const ask = s("g", { class: "fp-ask" },
      text(0, 598, "Compared with what?", 34, { "font-weight": 800, fill: "var(--pd-lock)" }),
      mono(0, 628, "A PERSPECTIVE, NOT A FACT · P. 7", 18, { class: "fp-muted" }),
      ...levels.map((l, i) => {
        const x = CJ + i * (bw + 18);
        return s("g", { class: "fp-chip", style: `transition-delay:${i * .12}s` },
          s("rect", { x, y: 568, width: bw, height: 48, rx: 24, fill: "var(--pd-bg)", stroke: "var(--pd-lock)", "stroke-width": 2 }),
          mono(x + bw / 2, 599, l, 20, { "text-anchor": "middle", "font-weight": 700 }));
      }));

    const says = [
      "A truism: if every process counts, the term explains nothing.",
      "Arthur’s four properties: usually stated as traits of the whole process.",
      "Each lands in certain phases, so the process needs phases.",
      "Even QWERTY, the classic inferior lock-in, is disputed: name the standard.",
    ].map((t, i) => text(0, 670, t, 34, { class: "fp-say", "data-say": i, "font-weight": 700 }));

    const stage = s("svg", { class: "fp-art", viewBox: "0 0 1680 680", role: "img", "data-cr-chart": "" },
      s("defs", {},
        s("marker", { id: uid("tip"), viewBox: "0 0 12 12", refX: 10, refY: 6, markerWidth: 6, markerHeight: 6, orient: "auto" },
          s("path", { d: "M0 0L12 6 0 12Z", fill: "var(--pd-rule)" })),
        s("linearGradient", { id: uid("imprint"), x2: 0, y2: 1 },
          s("stop", { offset: "0", "stop-color": "var(--pd-imprint)", "stop-opacity": .55 }),
          s("stop", { offset: "1", "stop-color": "var(--pd-imprint)", "stop-opacity": .3 }))),
      art, wash, washText, leads, ...tagEls.map(([g]) => g), ask, ...says);

    const el = frame("Beyond “history matters”", "Each sign of a path shows up only in certain phases",
      "Arthur’s four properties tell a path from plain history, but none spans the whole process.", stage,
      h("span", {}, "Sydow, Schreyögg & Koch (2009), PDF pp. 2, 3, 7 · QWERTY’s inferiority disputed: Liebowitz & Margolis (1990)"));
    el.classList.add("fp-x");

    const descriptions = [
      "A schematic of Figure 1, an open field of options narrowing into a corridor, is washed over end to end with the label history matters: it covers every phase, so it tells nothing apart.",
      "Arthur's four properties appear as four tags across the top, as if each were a trait of the whole process: nonpredictability, nonergodicity, inflexibility and inefficiency.",
      "Phase cuts appear and each tag moves to where it holds: nonpredictability onto the open field of phase I; nonergodicity onto the forking paths after the critical juncture, where history selects; inflexibility onto the lock-in corridor walls; inefficiency beside a better option out of reach.",
      "Inefficiency stays dashed as potentially inferior, and a row of bases of reference appears: group, department, organization, field. Compared with what? It is a perspective, not a fact. Even QWERTY's inferiority is disputed.",
    ];
    return {
      el, group: "path",
      notes: "What: History matters is a truism; Arthur's four properties each hold only in certain phases of the process.\nWhy: Without timing, any old routine would count as path dependence, and the claim becomes untestable.\nWhen: Before Figure 1, to motivate splitting the process into phases.",
      ...stepper(3, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          for (const [g, t] of tagEls) {
            const [x, y] = i < 2 ? t.start : t.end;
            g.style.transform = `translate(${x}px, ${y}px)`;
          }
          stage.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
