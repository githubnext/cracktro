window.CracktroDeck.slide({
  id: "urn-lab",
  scope: true,
  css: `
    .ul-wrap { height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 12px; }
    .ul-art { width: 100%; height: 100%; display: block; }
    .ul-art text { fill: var(--pd-ink); }
    .ul-art .ul-mono { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .ul-art .ul-muted { fill: var(--pd-muted); }
    .ul-art .ul-amber { fill: var(--pd-path); }
    .ul-art .ul-teal { fill: var(--pd-option); }
    .ul-art .ul-blue { fill: var(--pd-blue); }
    .ul-art .ul-coral { fill: var(--pd-lock); }
    .ul-art rect.ul-cell { fill: none; stroke: var(--pd-rule); stroke-width: 2; transition: fill .25s, stroke .25s; }
    .ul-art .ul-row { font: 700 15px/1 var(--mono); text-anchor: middle; }
    .ul-art rect.ul-cell.opt { fill: color-mix(in srgb, var(--pd-option) 26%, transparent); stroke: var(--pd-option); }
    .ul-art tspan.opt { fill: var(--pd-option); }
    .ul-art rect.ul-cell.lead { fill: var(--pd-path); stroke: var(--pd-path); }
    .ul-art rect.ul-cell.ent { fill: var(--pd-blue); stroke: var(--pd-blue); }
    .ul-art tspan.lead, .ul-art tspan.ent { fill: var(--pd-bg); }
    .ul-line { fill: none; stroke-linejoin: round; stroke-linecap: round; }
    .ul-line.opt { stroke: var(--pd-option); stroke-width: 3; opacity: .7; }
    .ul-line.lead { stroke: var(--pd-path); stroke-width: 7; opacity: 1; }
    .ul-line.ent { stroke: var(--pd-blue); stroke-width: 6; stroke-dasharray: 14 8; opacity: 1; }
    .ul-entry, .ul-strip, .ul-prompt, .ul-entrant-read { transition: opacity .4s; }
    .ul-art:not([data-entrant="on"]) .ul-entry { opacity: 0; }
    .ul-art:not([data-strip="on"]) .ul-strip { opacity: 0; }
    .ul-art:not([data-prompt="on"]) .ul-prompt { opacity: 0; }
    .ul-art[data-prompt="on"] .ul-readout { opacity: 0; }
    .ul-chip rect { fill: var(--pd-panel); stroke: var(--pd-rule); stroke-width: 2; }
    .ul-chip.on rect { stroke: var(--pd-path); stroke-width: 4; }
    .ul-verdict rect { stroke-width: 3; }
    .ul-verdict[data-v="lock"] rect { fill: var(--pd-lock); stroke: var(--pd-lock); }
    .ul-verdict[data-v="lock"] text { fill: var(--pd-bg); }
    .ul-verdict[data-v="open"] rect { fill: none; stroke: var(--pd-option); stroke-dasharray: 10 7; }
    .ul-verdict[data-v="open"] text { fill: var(--pd-option); }
    .ul-verdict[data-v="none"] { opacity: 0; }
    .ul-find { transition: opacity .35s; }
    .ul-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 26px; }
    .ul-group { display: flex; align-items: center; gap: 8px; }
    .ul-group > span { font: 650 21px/1 var(--mono); color: var(--pd-muted); text-transform: uppercase; letter-spacing: .05em; margin-right: 6px; }
    .ul-controls button { padding: 10px 15px; font-size: 21px; }
    .ul-controls .pd-synthetic { margin-left: auto; }
    .cr-still .ul-art *, html.motion-off .ul-art * { transition: none !important; }
    @media (prefers-reduced-motion: reduce) { .ul-art * { transition: none !important; } }
  `,
  build({ h, s, stepper, frame }) {
    const D = window.PathUrnRuns;
    const N = D.adopters, ENTRY = D.entry, DUR = 2600;
    const MODES = ["weak", "linear", "strong"];
    const LETTERS = ["A", "B", "C", "D", "E"];
    const t = (x, y, label, size, cls = "", extra = {}) => s("text", { x, y, class: cls, style: `font-size:${size}px`, ...extra }, label);
    const pct = v => `${Math.round(v * 100)}%`;

    const run = (mode, seed, entrant) => D.runs[mode][entrant ? "entrant" : "plain"][seed - 1];
    const tally = str => {
      const cum = Object.fromEntries(LETTERS.map(k => [k, new Uint16Array(N + 1)]));
      for (let i = 0; i < N; i++) for (const k of LETTERS) cum[k][i + 1] = cum[k][i] + (str[i] === k ? 1 : 0);
      return cum;
    };
    const leaderAt = (cum, n, incumbentsOnly) => {
      let best = "A";
      for (const k of LETTERS) {
        if (incumbentsOnly && k === "E") continue;
        if (cum[k][n] > cum[best][n]) best = k;
      }
      return best;
    };
    const summarize = (mode, seed, entrant) => {
      const str = run(mode, seed, entrant), cum = tally(str);
      const lead = leaderAt(cum, N, false), from = N - 60;
      const tail = Math.max(...LETTERS.map(k => cum[k][N] - cum[k][from])) / 60;
      return { lead, share: cum[lead][N] / N, lock: tail >= .9, late: (cum.E[N] - cum.E[ENTRY]) / (N - ENTRY) };
    };

    // Grid of 240 adopters, 20 by 12; one text per row keeps the letters a single word.
    const COLS = 20, CELL = 30, GX = 0, GY = 50;
    const rowTexts = Array.from({ length: N / COLS }, () => s("text", { class: "ul-row" }));
    const cells = Array.from({ length: N }, (_, i) => {
      const x = GX + (i % COLS) * CELL, y = GY + Math.floor(i / COLS) * CELL;
      const label = s("tspan", { x: x + 13, y: y + 19 }, "");
      rowTexts[Math.floor(i / COLS)].append(label);
      const g = s("rect", { class: "ul-cell", x: x + 1, y: y + 1, width: 25, height: 25, rx: 5 });
      return { g, label, cls: "", ch: "" };
    });
    const rowsY = GY + (ENTRY / COLS) * CELL - 2;

    // Share-over-time chart.
    const CX0 = 720, CX1 = 1600, CY0 = 92, CY1 = 412;
    const X = n => CX0 + (CX1 - CX0) * n / N, Y = v => CY1 - (CY1 - CY0) * v;
    const lines = Object.fromEntries(LETTERS.map(k => [k, s("path", { class: "ul-line opt", d: "", "data-cr-chart-mark": "" })]));
    const ends = Object.fromEntries(LETTERS.map(k => [k, t(0, 0, "", 24, "ul-mono", { opacity: 0 })]));
    const playhead = s("path", { d: "", stroke: "var(--pd-muted)", "stroke-width": 2, "stroke-dasharray": "3 6" });
    const axis = s("g", {},
      ...[0, .25, .5, .75, 1].map(v => s("g", {},
        s("path", { d: `M${CX0} ${Y(v)}H${CX1}`, stroke: "var(--pd-rule)", "stroke-width": v ? 1.5 : 3 }),
        t(CX0 - 14, Y(v) + 8, pct(v), 21, "ul-mono ul-muted", { "text-anchor": "end" }))),
      ...[0, 60, 120, 180, 240].map(n => t(X(n), CY1 + 30, n === 240 ? "240 adopters" : String(n), 21, "ul-mono ul-muted", { "text-anchor": n === 240 ? "end" : "middle" })),
      t(CX0, CY0 - 26, "SHARE OF ADOPTERS SO FAR", 22, "ul-mono ul-muted"));
    const entryMark = s("g", { class: "ul-entry" },
      s("path", { d: `M${X(ENTRY)} ${CY0 - 6}V${CY1}`, stroke: "var(--pd-blue)", "stroke-width": 3, "stroke-dasharray": "8 7" }),
      t(X(ENTRY) + 12, CY0 + 18, "3× BETTER ENTRANT E ARRIVES", 20, "ul-mono ul-blue"),
      s("path", { d: `M${GX - 4} ${rowsY}H${GX + COLS * CELL + 2}`, stroke: "var(--pd-blue)", "stroke-width": 4, "stroke-dasharray": "8 7" }),
      t(GX + COLS * CELL + 10, rowsY + 7, "E", 22, "ul-mono ul-blue"));

    // Readouts.
    const leadBig = t(0, 512, "–", 92, "ul-mono", { "font-weight": 800 });
    const leadSub = t(0, 550, "", 23, "ul-mono ul-muted");
    const verdictText = t(494, 495, "", 22, "ul-mono", { "text-anchor": "middle" });
    const verdict = s("g", { class: "ul-verdict", "data-v": "none" },
      s("rect", { x: 400, y: 462, width: 188, height: 48, rx: 8 }), verdictText);
    const entrantRead = t(0, 586, "", 23, "ul-mono ul-blue", { class: "ul-mono ul-entrant-read" });
    const counter = t(GX + COLS * CELL, 436, "", 22, "ul-mono ul-muted", { "text-anchor": "end" });
    const readout = s("g", { class: "ul-readout" }, t(0, 436, "LEADER SO FAR", 21, "ul-mono ul-muted"), leadBig, leadSub, verdict, entrantRead);

    // Six histories strip.
    const chips = [1, 2, 3, 4, 5, 6].map((seed, i) => {
      const x = CX0 + i * 150, a = t(x + 14, 523, `HISTORY #${seed}`, 16, "ul-mono ul-muted"), b = t(x + 14, 556, "", 29, "ul-mono", { "font-weight": 800 }),
        c = t(x + 14, 582, "", 17, "ul-mono ul-blue");
      return { g: s("g", { class: "ul-chip" }, s("rect", { x, y: 498, width: 140, height: 96, rx: 10 }), a, b, c), b, c };
    });
    const strip = s("g", { class: "ul-strip" }, t(CX0, 488, "SAME RULES · SIX HISTORIES · FINAL LEADER", 20, "ul-mono ul-muted"), ...chips.map(c => c.g));

    const prompt = s("g", { class: "ul-prompt" },
      s("rect", { x: CX0 + 60, y: 150, width: 760, height: 230, rx: 18, fill: "var(--pd-panel)", stroke: "var(--pd-path)", "stroke-width": 3 }),
      t(CX0 + 100, 205, "PREDICT", 24, "ul-mono ul-amber"),
      t(CX0 + 100, 262, "Four practices. Same quality.", 40, "", { "font-weight": 750 }),
      t(CX0 + 100, 312, "Each starts with one adopter.", 40, "", { "font-weight": 750 }),
      t(CX0 + 100, 358, "Strong feedback: which one wins?", 30, "ul-amber", { "font-weight": 650 }));

    const find = t(0, 30, "", 30, "ul-find", { "font-weight": 750 });
    const art = s("svg", { class: "ul-art", viewBox: "0 0 1680 600", role: "img", "data-cr-chart": "" },
      find, counter, ...cells.map(c => c.g), ...rowTexts, axis, entryMark, ...LETTERS.map(k => lines[k]), playhead,
      ...LETTERS.map(k => ends[k]), readout, strip, prompt);

    // Controls.
    const btn = (label, on) => {
      const b = h("button", { type: "button", "aria-pressed": "false" }, label);
      b.addEventListener("click", on);
      return b;
    };
    const modeBtns = MODES.map(m => btn(m, () => user({ mode: m })));
    const seedBtns = [1, 2, 3, 4, 5, 6].map(n => btn(String(n), () => user({ seed: n })));
    const entBtns = [btn("off", () => user({ entrant: false })), btn("on", () => user({ entrant: true }))];
    const controls = h("div", { class: "ul-controls" },
      h("div", { class: "ul-group", role: "group", "aria-label": "Feedback strength" }, h("span", {}, "Feedback"), ...modeBtns),
      h("div", { class: "ul-group", role: "group", "aria-label": "History" }, h("span", {}, "History"), ...seedBtns),
      h("div", { class: "ul-group", role: "group", "aria-label": "Better entrant" }, h("span", {}, "3× entrant"), ...entBtns),
      btn("↻ replay", () => user({})),
      h("span", { class: "pd-synthetic" }, "SYNTHETIC"));

    let state = { mode: "strong", seed: 1, entrant: false }, cum = tally(run("strong", 1, false));
    let shown = 0, target = 0, t0 = null, replaying = false;

    function draw(n) {
      shown = n;
      const lead = n ? leaderAt(cum, n, true) : "";
      const str = run(state.mode, state.seed, state.entrant);
      for (let i = 0; i < N; i++) {
        const c = cells[i], ch = i < n ? str[i] : "";
        const cls = !ch ? "ul-cell" : ch === "E" ? "ul-cell ent" : ch === lead ? "ul-cell lead" : "ul-cell opt";
        if (cls !== c.cls) { c.g.setAttribute("class", cls); c.label.setAttribute("class", cls.slice(8)); c.cls = cls; }
        if (ch !== c.ch) { c.label.textContent = ch; c.ch = ch; }
      }
      const labels = [];
      for (const k of LETTERS) {
        const has = k !== "E" || state.entrant;
        let d = "";
        if (has && n) for (let i = 1; i <= n; i++) {
          if (k === "E" && i < ENTRY) continue;
          d += `${d ? "L" : "M"}${X(i).toFixed(1)} ${Y(cum[k][i] / i).toFixed(1)}`;
        }
        lines[k].setAttribute("d", d);
        lines[k].setAttribute("class", `ul-line ${k === "E" ? "ent" : k === lead ? "lead" : "opt"}`);
        if (d && (k !== "E" || n >= ENTRY)) labels.push({ k, y: Y(cum[k][n] / n), v: cum[k][n] / n });
        else ends[k].setAttribute("opacity", 0);
      }
      labels.sort((a, b) => b.y - a.y);
      labels.forEach((l, i) => { l.y = Math.min(l.y, i ? labels[i - 1].y - 26 : CY1 + 4); });
      for (const l of labels) {
        const e = ends[l.k];
        e.setAttribute("x", X(n) + 12); e.setAttribute("y", l.y + 8); e.setAttribute("opacity", 1);
        e.setAttribute("class", `ul-mono ${l.k === "E" ? "ul-blue" : l.k === lead ? "ul-amber" : "ul-teal"}`);
        e.textContent = `${l.k} ${pct(l.v)}`;
      }
      playhead.setAttribute("d", n ? `M${X(n)} ${CY0 - 6}V${CY1}` : "");
      counter.textContent = `ADOPTER ${n} / ${N}`;
      const top = n ? leaderAt(cum, n, false) : "";
      leadBig.textContent = top ? `${top} ${pct(cum[top][n] / n)}` : "–";
      leadBig.setAttribute("class", `ul-mono ${top === "E" ? "ul-blue" : top ? "ul-amber" : "ul-muted"}`);
      leadSub.textContent = top ? `${state.mode} feedback · history #${state.seed}` : "nobody has adopted yet";
      if (n >= 60) {
        const tail = Math.max(...LETTERS.map(k => cum[k][n] - cum[k][n - 60])) / 60;
        verdict.dataset.v = tail >= .9 ? "lock" : "open";
        verdictText.textContent = tail >= .9 ? "LOCKED IN" : "STILL OPEN";
      } else verdict.dataset.v = "none";
      entrantRead.textContent = !state.entrant ? "No entrant in this run"
        : n <= ENTRY ? "Better entrant E arrives at adopter 120"
        : `Entrant E won ${pct((cum.E[n] - cum.E[ENTRY]) / (n - ENTRY))} of later adopters`;
    }

    function paintStrip() {
      chips.forEach((c, i) => {
        const r = summarize(state.mode, i + 1, state.entrant);
        c.b.textContent = `${r.lead} ${pct(r.share)}`;
        c.b.setAttribute("class", `ul-mono ${r.lead === "E" ? "ul-blue" : "ul-amber"}`);
        c.c.textContent = state.entrant ? `E late ${pct(r.late)}` : r.lock ? "locked in" : "still open";
        c.c.setAttribute("class", `ul-mono ${state.entrant ? "ul-blue" : r.lock ? "ul-coral" : "ul-teal"}`);
        c.g.setAttribute("class", `ul-chip${i + 1 === state.seed ? " on" : ""}`);
      });
    }

    function apply(next, { instant, prompt: showPrompt, strip: showStrip, text }) {
      state = { ...state, ...next };
      cum = tally(run(state.mode, state.seed, state.entrant));
      art.dataset.entrant = state.entrant ? "on" : "off";
      art.dataset.prompt = showPrompt ? "on" : "off";
      if (showStrip !== undefined) art.dataset.strip = showStrip ? "on" : "off";
      modeBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(MODES[i] === state.mode)));
      seedBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === state.seed)));
      entBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === state.entrant)));
      paintStrip();
      find.textContent = text;
      target = showPrompt ? 0 : N;
      t0 = null;
      replaying = !instant && target > 0 && !window.CracktroDeck.reducedMotion();
      draw(replaying ? 0 : target);
      art.setAttribute("aria-label", `${text} ${describeNow()}`);
    }
    function describeNow() {
      const r = summarize(state.mode, state.seed, state.entrant);
      return `Synthetic run: ${state.mode} feedback, history ${state.seed}, entrant ${state.entrant ? "on" : "off"}. Final leader ${r.lead} with ${pct(r.share)} of 240 adopters; ${r.lock ? "locked in" : "still open"}${state.entrant ? `; entrant took ${pct(r.late)} of the 120 later adopters` : ""}.`;
    }
    function user(next) {
      const merged = { ...state, ...next }, r = summarize(merged.mode, merged.seed, merged.entrant);
      apply(next, { instant: false, prompt: false, strip: true,
        text: `${merged.mode} feedback, history #${merged.seed}: ${r.lead} ends at ${pct(r.share)}${merged.entrant ? `, entrant ${pct(r.late)} of later adopters` : ""}.` });
    }

    const BEATS = [
      [{ mode: "strong", seed: 1, entrant: false }, { prompt: true, strip: false, text: "Equal options, equal quality. Make a prediction first." }],
      [{ mode: "strong", seed: 1, entrant: false }, { strip: false, text: "History #1: B takes 98%, and nothing about B was better." }],
      [{ mode: "strong", seed: 4, entrant: false }, { strip: true, text: "History #4: A takes 100%. Six histories, three different winners." }],
      [{ mode: "strong", seed: 4, entrant: true }, { strip: true, text: "A 3× better entrant arrives at adopter 120 and is shut out." }],
      [{ mode: "weak", seed: 4, entrant: true }, { strip: true, text: "Weak feedback: no lock-in, and the better entrant gains ground." }],
    ];
    const descriptions = [
      "Strong feedback, history 1, replayed: B becomes the path and ends with 98 percent of 240 adopters. B had no advantage; early chance picks plus feedback selected it. The run is locked in.",
      "Same rules, history 4: A ends with 100 percent. Across six histories the winners are B, B, C, A, C, C, each above 90 percent. History, not quality, picks the winner.",
      "A three-times-better entrant E arrives at adopter 120 under strong feedback. It wins 0 percent of the 120 later adopters in history 4, and at most 1 percent in any history. Lock-in shuts out the superior option.",
      "Weak feedback, same history and entrant: no practice locks in, the leader D ends at 32 percent, and the entrant wins 13 percent of later adopters, 11 to 33 percent across the six histories.",
    ];
    const el = frame("Synthetic experiment · urn lab", "Same rules, different history, different winner",
      "Each adopter picks a practice with odds that grow with its adopters so far. Only chance early picks differ between runs.",
      h("div", { class: "ul-wrap" }, art, controls),
      h("span", {}, "SYNTHETIC: 36 precomputed generalized-urn runs (refresh/urn-runs.mjs), after Arthur (1989). Caveat: urns build feedback in from the start, a simulation necessity, not theory (Sydow et al. 2009, PDF p. 5, fn. 3)."));

    const st = stepper(4, {
      el,
      describe: descriptions,
      onStep(i, _total, meta) {
        const [next, opts] = BEATS[i];
        apply(next, { instant: meta?.instant, ...opts });
      },
    });

    return {
      el, group: "path", stepNav: true,
      notes: "What: Replay one synthetic adoption urn: equal practices, different early chance, strong or weak feedback.\nWhy: It shows nonergodicity and inefficiency directly: history picks the winner and a better entrant gets shut out.\nWhen: Ask for a prediction first, then replay; end on weak feedback before moving to the four loops.",
      ...st,
      tick(time) {
        if (!replaying) return;
        if (t0 === null) t0 = time;
        const n = Math.min(target, Math.floor((time - t0) / DUR * target));
        if (n !== shown) draw(n);
        if (n >= target) replaying = false;
      },
      remaining() {
        if (!replaying) return 0;
        return t0 === null ? DUR : Math.max(0, DUR - (window.CracktroDeck.now() - t0));
      },
      still() {
        st.still();
        replaying = false;
        draw(target);
      },
    };
  },
});
