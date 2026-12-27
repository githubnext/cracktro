(() => {
  const model = new URL("../sim/urn.js", document.currentScript.src).href;
  const ALPHA = { weak: 0.6, linear: 1, strong: 2 };
  const SEEDS = [1, 2, 3, 7, 10, 12];
  const N = 240, ENTRY = 120, RUN_MS = 3000;

  window.CracktroDeck.slide({
    id: "urn-lab",
    scope: true,
    css: `
      .ul-wrap { height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 10px; }
      .ul-art { width: 100%; height: 100%; display: block; }
      .ul-art text { fill: var(--pd-ink); }
      .ul-art .ul-mono { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
      .ul-art .ul-muted { fill: var(--pd-muted); }
      .ul-art .ul-amber { fill: var(--pd-path); }
      .ul-art .ul-teal { fill: var(--pd-option); }
      .ul-art .ul-blue { fill: var(--pd-blue); }
      .ul-art .ul-coral { fill: var(--pd-lock); }
      .ul-seed { fill: var(--pd-option); }
      .ul-seed.lead { fill: var(--pd-path); }
      .ul-seed.ent { fill: none; stroke: var(--pd-blue); stroke-width: 4; }
      .ul-tick { fill: var(--pd-option); opacity: .55; }
      .ul-tick.lead { fill: var(--pd-path); opacity: 1; }
      .ul-tick.ent { fill: var(--pd-blue); opacity: 1; }
      .ul-tick.on { animation: ul-pop .3s ease-out paused; }
      .ul-tick.off { opacity: 0; }
      @keyframes ul-pop { from { opacity: .1; } }
      .ul-line { fill: none; stroke-linejoin: round; stroke-linecap: round; }
      .ul-line.opt { stroke: var(--pd-option); stroke-width: 3; opacity: .75; }
      .ul-line.lead { stroke: var(--pd-path); stroke-width: 7; }
      .ul-line.ent { stroke: var(--pd-blue); stroke-width: 6; stroke-dasharray: 14 8; }
      .ul-line.ghost { stroke: var(--pd-muted); stroke-width: 4; opacity: .5; stroke-dasharray: 3 7; }
      .ul-entry, .ul-strip, .ul-prompt, .ul-ghost, .ul-ent-seed { --cr-tween: opacity .4s; }
      .ul-art:not([data-entrant="on"]) :is(.ul-entry, .ul-ent-seed) { opacity: 0; }
      .ul-art:not([data-strip="on"]) .ul-strip { opacity: 0; }
      .ul-art:not([data-prompt="on"]) .ul-prompt { opacity: 0; }
      .ul-art:not([data-ghost="on"]) .ul-ghost { opacity: 0; }
      .ul-art[data-prompt="on"] .ul-readout { opacity: 0; }
      .ul-chip.on rect { stroke: var(--pd-path); stroke-width: 4; }
      .ul-chip rect { fill: var(--pd-panel); stroke: var(--pd-rule); stroke-width: 2; }
      .ul-verdict[data-v="lock"] rect { fill: none; stroke: var(--pd-lock); stroke-width: 3; }
      .ul-verdict[data-v="lock"] text { fill: var(--pd-lock); }
      .ul-verdict[data-v="open"] rect { fill: none; stroke: var(--pd-option); stroke-width: 3; stroke-dasharray: 10 7; }
      .ul-verdict[data-v="open"] text { fill: var(--pd-option); }
      .ul-verdict[data-v="none"] { opacity: 0; }
      .ul-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; opacity: .85; }
      .ul-group { display: flex; align-items: center; gap: 6px; }
      .ul-group > span { font: 650 19px/1 var(--mono); color: var(--pd-muted); text-transform: uppercase; letter-spacing: .05em; margin-right: 4px; }
      .ul-controls { --cr-tween: opacity .5s, visibility 0s; }
      .ul-controls.ul-off { opacity: 0; visibility: hidden; --cr-tween: opacity .3s, visibility 0s .3s; }
      .ul-controls button { padding: 8px 13px; font-size: 19px; }
      .ul-controls .pd-synthetic { margin-left: auto; }
      .ul-result { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
      .cr-still .ul-art *, html.motion-off .ul-art * { --cr-tween: none !important; animation: none !important; }
      @media (prefers-reduced-motion: reduce) { .ul-art * { --cr-tween: none !important; animation: none !important; } }
    `,
    build({ preview, h, hbib, s, stepper, frame }) {
      const LETTERS = ["A", "B", "C", "D", "E"];
      const t = (x, y, label, size, cls = "", extra = {}) => s("text", { x, y, class: cls, style: `font-size:${size}px`, ...extra }, label);
      const pct = v => `${Math.round(v * 100)}%`;
      const cfg = st => ({ alpha: ALPHA[st.mode], entrant: st.entrant, entry: ENTRY, quality: 3, adopters: N });

      // Share of all adopters (seed adopters included) after each new adopter, from the run's pick string.
      const series = (picks, entrant) => {
        const c = [1, 1, 1, 1, 0], out = [c.slice()];
        for (let i = 0; i < picks.length; i++) {
          if (entrant && i === ENTRY) c[4] = 1;
          c[LETTERS.indexOf(picks[i])]++;
          out.push(c.slice());
        }
        return out;
      };
      const leaderOf = (c, incumbents) => {
        let best = 0;
        for (let k = 1; k < (incumbents ? 4 : 5); k++) if (c[k] > c[best]) best = k;
        return LETTERS[best];
      };

      // Left column: the four seed adopters, then the leader readout.
      const seedDots = LETTERS.map((k, i) => {
        const y = 104 + i * 52, dot = s("circle", { class: k === "E" ? "ul-seed ent" : "ul-seed", cx: 26, cy: y, r: 16 });
        return { dot, g: s("g", { class: k === "E" ? "ul-ent-seed" : "" }, dot, t(56, y + 9, k === "E" ? "E · 3× weight" : k, 26, k === "E" ? "ul-mono ul-blue" : "ul-mono")) };
      });
      const seeds = s("g", {}, t(0, 56, "SEED ADOPTERS", 20, "ul-mono ul-muted"), t(0, 78, "one each = 25% each", 20, "ul-mono ul-muted"), ...seedDots.map(d => d.g));
      const leadBig = t(0, 452, "", 72, "ul-mono", { "font-weight": 800 });
      const verdictText = t(110, 503, "", 21, "ul-mono", { "text-anchor": "middle" });
      const verdict = s("g", { class: "ul-verdict", "data-v": "none" }, s("rect", { x: 0, y: 474, width: 220, height: 42, rx: 8 }), verdictText);
      const entrantRead = t(0, 0, "", 28, "ul-mono ul-blue", { "font-weight": 800 });
      const placeEntrant = () => { entrantRead.setAttribute("x", X(ENTRY) + 14); entrantRead.setAttribute("y", Y(.55)); };
      const lockRule = t(0, 552, "", 18, "ul-mono ul-muted");
      const readout = s("g", { class: "ul-readout" }, t(0, 386, "LEADER", 20, "ul-mono ul-muted"), leadBig, verdict, lockRule);

      // Main chart: share of adopters over time, starting at 25% each.
      const CX0 = 380, CX1 = 1530, CY0 = 40, CY1 = 400;
      const RY = 418;
      const X = n => CX0 + (CX1 - CX0) * n / N, Y = v => CY1 - (CY1 - CY0) * v;
      const lines = LETTERS.map(() => s("path", { class: "ul-line opt", d: "" }));
      const ghosts = LETTERS.map(() => s("path", { class: "ul-line ghost", d: "" }));
      const ghostLabel = t(0, 0, "", 21, "ul-mono ul-muted");
      const ends = LETTERS.map(() => t(0, 0, "", 24, "ul-mono", { opacity: 0 }));
      const axis = s("g", {},
        ...[0, .25, .5, .75, 1].map(v => s("g", {},
          s("path", { d: `M${CX0} ${Y(v)}H${CX1}`, stroke: "var(--pd-rule)", "stroke-width": v ? 1.5 : 3 }),
          t(CX0 - 12, Y(v) + 8, pct(v), 20, "ul-mono ul-muted", { "text-anchor": "end" }))),
        t(CX0, Y(1) - 16, "SHARE OF ALL ADOPTERS", 17, "ul-mono ul-muted"),
        s("circle", { cx: CX0, cy: Y(.25), r: 9, fill: "var(--pd-option)" }));
      placeEntrant();
      const entryMark = s("g", { class: "ul-entry" },
        s("path", { d: `M${X(ENTRY)} ${CY0}V${RY + 40}`, stroke: "var(--pd-blue)", "stroke-width": 3, "stroke-dasharray": "8 7" }),
        t(X(ENTRY), RY + 60, "E ARRIVES AT 120 · 3× PICK WEIGHT", 18, "ul-mono ul-blue", { "text-anchor": "middle" }),
        entrantRead);

      // Adoption ribbon: one tick per adopter, on the chart's time axis.
      const TW = (CX1 - CX0) / N;
      const ticks = Array.from({ length: N }, (_, i) => s("rect", { class: "ul-tick off", "data-cr-chart-mark": "", x: (X(i) + .5).toFixed(1), y: RY, width: (TW - 1).toFixed(1), height: 34 }));
      const ribbon = s("g", {}, ...ticks,
        t(CX0, RY + 60, "each tick = one adopter", 18, "ul-mono ul-muted"),
        t(CX1, RY + 60, "240 adopters", 18, "ul-mono ul-muted", { "text-anchor": "end" }));

      // Six seeds under strong feedback: the final leader of each.
      const chips = SEEDS.map((seed, i) => {
        const x = CX0 + 360 + i * 130, b = t(x + 64, 572, "", 26, "ul-mono", { "text-anchor": "middle", "font-weight": 800 });
        return { seed, g: s("g", { class: "ul-chip" }, s("rect", { x, y: 512, width: 118, height: 76, rx: 10 }), t(x + 64, 538, `seed ${seed}`, 17, "ul-mono ul-muted", { "text-anchor": "middle" }), b), b };
      });
      const stripHead = t(CX0, 560, "", 21, "ul-mono ul-muted");
      const strip = s("g", { class: "ul-strip" }, stripHead, ...chips.map(c => c.g));

      const prompt = s("g", { class: "ul-prompt" },
        s("rect", { x: CX0 + 200, y: 110, width: 700, height: 170, rx: 18, fill: "var(--pd-panel)", stroke: "var(--pd-path)", "stroke-width": 3 }),
        t(CX0 + 240, 160, "PREDICT", 24, "ul-mono ul-amber"),
        t(CX0 + 240, 222, "Strong feedback.", 44, "", { "font-weight": 750 }),
        t(CX0 + 240, 260, "Which of A–D ends on top?", 30, "ul-amber", { "font-weight": 650 }));

      const msg = t(CX0, 300, "", 26, "ul-mono ul-coral");
      const art = s("svg", { class: "ul-art", viewBox: "0 0 1680 600", role: "img", "data-cr-chart": "" },
        seeds, readout, axis, entryMark, ...ghosts, ghostLabel, ...lines, ...ends, ribbon, strip, prompt, msg);

      const btn = (label, on) => {
        const b = h("button", { type: "button", "aria-pressed": "false" }, label);
        b.addEventListener("click", on);
        return b;
      };
      const MODES = Object.keys(ALPHA);
      const modeBtns = MODES.map(m => btn(m, () => user({ mode: m })));
      const seedBtns = SEEDS.map(n => btn(String(n), () => user({ seed: n })));
      const entBtns = [btn("off", () => user({ entrant: false })), btn("on", () => user({ entrant: true }))];
      const result = h("div", { class: "ul-result", role: "status" });
      const controls = h("div", { class: "ul-controls" },
        h("div", { class: "ul-group", role: "group", "aria-label": "Feedback strength" }, h("span", {}, "Feedback"), ...modeBtns),
        h("div", { class: "ul-group", role: "group", "aria-label": "Seed" }, h("span", {}, "Seed"), ...seedBtns),
        h("div", { class: "ul-group", role: "group", "aria-label": "Better entrant" }, h("span", {}, "Entrant"), ...entBtns),
        btn("↻ replay", () => user({})),
        h("span", { class: "pd-synthetic" }, "SYNTHETIC"));

      let state = { mode: "strong", seed: 1, entrant: false }, view = { prompt: true, strip: false };
      let slide = null, token = 0, pending = false, lastPicks = null, deferred = null, announceRun = null;
      const shares = {};
      const cache = new Map();
      let queue = Promise.resolve();

      function paint(picks) {
        if (picks === lastPicks) return;
        lastPicks = picks;
        const cs = series(picks, state.entrant), n = picks.length, last = cs[n], tot = last.reduce((a, b) => a + b, 0);
        const lead = n ? leaderOf(last, true) : "";
        const cls = k => (k === "E" ? "ent" : k === lead ? "lead" : "opt");
        LETTERS.forEach((k, j) => {
          shares[`--share-${k}`] = last[j] / tot;
          let d = "";
          if (k !== "E" || state.entrant) for (let i = 0; i <= n; i++) {
            if (k === "E" && i < ENTRY) continue;
            const c = cs[i], all = c.reduce((a, b) => a + b, 0);
            d += `${d ? "L" : "M"}${X(i).toFixed(1)} ${Y(c[j] / all).toFixed(1)}`;
          }
          lines[j].setAttribute("d", d);
          lines[j].setAttribute("class", `ul-line ${cls(k)}`);
          seedDots[j].dot.setAttribute("class", `ul-seed ${cls(k)}`);
        });
        const labels = LETTERS.map((k, j) => ({ k, j, v: last[j] / tot, y: Y(last[j] / tot) }))
          .filter(l => n && (l.k !== "E" || (state.entrant && n > ENTRY)));
        ends.forEach(e => e.setAttribute("opacity", 0));
        labels.sort((a, b) => b.y - a.y);
        labels.forEach((l, i) => { l.y = Math.min(l.y, i ? labels[i - 1].y - 26 : CY1 + 4); });
        for (const l of labels) {
          const e = ends[l.j];
          e.setAttribute("x", X(n) + 12); e.setAttribute("y", l.y + 8); e.setAttribute("opacity", 1);
          e.setAttribute("class", `ul-mono ${l.k === "E" ? "ul-blue" : l.k === lead ? "ul-amber" : "ul-teal"}`);
          e.textContent = l.k === "E" ? `E ${pct(l.v)}` : `${l.k} ${pct(l.v)}`;
        }
        for (let i = 0; i < N; i++) {
          const k = picks[i], c = !k ? "ul-tick off" : `ul-tick on ${cls(k)}`;
          if (ticks[i].getAttribute("class") !== c) ticks[i].setAttribute("class", c);
        }
        const top = n ? leaderOf(last, false) : "";
        leadBig.textContent = top ? `${top} ${pct(last[LETTERS.indexOf(top)] / tot)}` : "";
        leadBig.setAttribute("class", `ul-mono ${top === "E" ? "ul-blue" : "ul-amber"}`);
        if (n >= 60) {
          const tail = picks.slice(n - 60), share = Math.max(...LETTERS.map(k => tail.split(k).length - 1)) / 60;
          verdict.dataset.v = share >= .9 ? "lock" : "open";
          verdictText.textContent = share >= .9 ? "LOCKED IN" : "STILL OPEN";
        } else verdict.dataset.v = "none";
        lockRule.textContent = n >= 60 ? "locked = ≥90% of last 60" : "";
        const later = n - ENTRY;
        entrantRead.textContent = !state.entrant ? "" : later <= 0 ? "E arrives at 120"
          : `E: ${picks.slice(ENTRY).split("E").length - 1} of ${later} picks after arrival`;
      }

      function paintGhost(picks) {
        ghosts.forEach(g => g.setAttribute("d", ""));
        if (!picks) { ghostLabel.textContent = ""; return; }
        const cs = series(picks, state.entrant), last = cs[N], lead = LETTERS.indexOf(leaderOf(last, true));
        for (let j = 0; j < 4; j++) {
          let d = "";
          for (let i = 0; i <= N; i += 2) { const c = cs[i]; d += `${d ? "L" : "M"}${X(i).toFixed(1)} ${Y(c[j] / c.reduce((a, b) => a + b, 0)).toFixed(1)}`; }
          if (j === lead) ghosts[j].setAttribute("d", d);
        }
        const v = last[lead] / last.reduce((a, b) => a + b, 0);
        ghostLabel.setAttribute("x", X(150)); ghostLabel.setAttribute("y", Y(v) - 16);
        ghostLabel.textContent = `strong, same seed: ${LETTERS[lead]} ${pct(v)}`;
      }

      // Final state of any run, computed on the separate sweep simulator (serialized).
      const finalOf = (sweep, st) => {
        const key = `${st.mode}/${st.seed}/${st.entrant}`;
        if (!cache.has(key)) {
          const p = queue.then(async () => {
            await sweep.reset({ config: cfg(st), seed: st.seed });
            const rid = sweep.runId;
            let off = null;
            const done = new Promise(resolve => {
              off = sweep.subscribe(snap => {
                if (snap.runId === rid && snap.state?.adopted === N) resolve(snap.state);
              });
            });
            await sweep.seek({ step: N });
            const out = await done;
            off?.();
            return out;
          });
          queue = p.catch(() => {});
          cache.set(key, p);
        }
        return cache.get(key);
      };

      async function play(instant, announce = false) {
        const my = ++token, sims = slide?.sims?.sims, run = sims?.run, sweep = sims?.sweep;
        lastPicks = null;
        paint("");
        if (!run || run.status === "FAILED" || !sweep || sweep.status === "FAILED") {
          if (run?.status === "FAILED" || sweep?.status === "FAILED") { msg.textContent = "Simulator unavailable"; pending = false; }
          else deferred = { instant: !!instant, announce };
          return;
        }
        try {
          await run.ready; await sweep.ready;
          if (my !== token || slide?.sims?.sims?.run !== run) return;
          const strongTwin = state.mode !== "strong" ? finalOf(sweep, { ...state, mode: "strong" }) : null;
          const rows = view.strip ? Promise.all(SEEDS.map(seed => finalOf(sweep, { ...state, seed }))) : null;
          await run.pause().catch(() => {});
          await run.reset({ config: cfg(state), seed: state.seed });
          if (my !== token) return;
          if (announce) announceRun = run.runId;
          if (instant || view.prompt) await run.seek({ step: view.prompt ? 0 : N });
          else await run.start();
          paintGhost(strongTwin ? (await strongTwin).picks : null);
          if (rows) {
            const finals = await rows;
            if (my !== token) return;
            stripHead.textContent = state.entrant ? "E's share after 120" : "six seeds' winners";
            chips.forEach((c, i) => {
              const f = finals[i];
              c.b.textContent = state.entrant ? `E ${pct(f.entrantLate)}` : `${f.leader} ${pct(f.leaderShare)}`;
              c.b.setAttribute("class", `ul-mono ${state.entrant ? "ul-blue" : f.locked ? "ul-amber" : "ul-teal"}`);
              c.g.setAttribute("class", `ul-chip${c.seed === state.seed ? " on" : ""}`);
            });
          }
        } catch (e) {
          if (my === token) { msg.textContent = "Simulator unavailable"; pending = false; console.error(e); }
        }
      }

      function apply(next, opts) {
        announceRun = null;
        result.textContent = "";
        state = { ...state, ...next };
        view = { prompt: !!opts.prompt, strip: opts.strip ?? view.strip };
        art.dataset.entrant = state.entrant ? "on" : "off";
        art.dataset.prompt = view.prompt ? "on" : "off";
        art.dataset.strip = view.strip ? "on" : "off";
        art.dataset.ghost = state.mode !== "strong" ? "on" : "off";
        modeBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(MODES[i] === state.mode)));
        seedBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(SEEDS[i] === state.seed)));
        entBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === state.entrant)));
        art.setAttribute("aria-label", `Synthetic urn simulation: ${state.mode} feedback, seed ${state.seed}, entrant ${state.entrant ? "on" : "off"}. ${opts.text || ""}`);
        pending = !view.prompt;
        msg.textContent = "";
        if (lead) lead.textContent = opts.lead || LEAD;
        return play(opts.instant || window.CracktroDeck.reducedMotion(), opts.announce);
      }
      const user = next => apply(next, { strip: true, announce: true });

      const LEAD = "Each adopter favours what's already popular. Only early luck differs.";
      const BEATS = [
        [{ mode: "strong", seed: 1, entrant: false }, { prompt: true, strip: false, lead: LEAD }],
        [{ mode: "strong", seed: 1, entrant: false }, { strip: false, lead: "Early luck snowballs: equal-quality C ends with 96%." }],
        [{ mode: "strong", seed: 7, entrant: false }, { strip: true, lead: "Same rules, new seed: A wins. Six seeds, four winners." }],
        [{ mode: "strong", seed: 7, entrant: true }, { strip: true, lead: "A latecomer with 3× the pick weight can't break in: 0% after adopter 120." }],
        [{ mode: "weak", seed: 7, entrant: true }, { strip: true, lead: "Weaken feedback instead: nothing locks in; E wins 20% of later adopters." }],
      ];
      const descriptions = [
        "Strong feedback, seed 1: C ends with 96 percent of all adopters and locks in. C was no better; early luck plus feedback chose it.",
        "Same rules, seed 7: A ends with 97 percent. Six seeds give four different winners, A, B, C and D, each locked in.",
        "An entrant E with three times the pick weight arrives at adopter 120 under strong feedback. It wins 0 percent of the 120 later adopters in all six seeds.",
        "Weak feedback, seed 7, with the entrant: nothing locks in, leader C ends at 27 percent, and E wins 20 percent of later adopters, 13 to 26 percent across six seeds. The strong-feedback trace stays ghosted on the same scale.",
      ];
      preview(art, "visual");
      const el = frame("Synthetic experiment · urn lab", "Strong feedback: history, not quality, picks the winner",
        LEAD,
        h("div", { class: "ul-wrap" }, art, controls, result),
        h("span", {}, "SYNTHETIC. ", hbib("arthur-1989", "Urns"), " build feedback in from the start (",
          hbib("sydow-2009", "Sydow et al., fn. 3"), ")."));

      const lead = el.querySelector(".pd-lead");
      const st = stepper(4, {
        el,
        describe: descriptions,
        onStep(i, _total, meta) {
          const [next, opts] = BEATS[i];
          controls.classList.toggle("ul-off", i < BEATS.length - 1);
          apply(next, { instant: meta?.instant, ...opts });
        },
      });

      const sim = {
        autostart: false,
        sims: {
          run: { model, seed: 1, config: cfg(state) },
          sweep: { model, seed: 1, config: cfg(state) },
        },
        ready(sims) {
          if (slide?.sims?.sims !== sims) return;
          sims.run.onFrame?.(snap => {
            if (snap.runId !== sims.run.runId || !snap.state) return;
            paint(snap.state.picks);
            if (snap.state.adopted >= N) {
              pending = false;
              if (snap.runId === announceRun) {
                announceRun = null;
                result.textContent = `${state.mode} feedback, seed ${state.seed}, entrant ${state.entrant ? "on" : "off"}. Leader ${leadBig.textContent}. ${verdictText.textContent}. ${entrantRead.textContent}`;
              }
            }
          });
          if (deferred !== null) { const { instant, announce } = deferred; deferred = null; play(instant, announce); }
        },
      };
      // Cap each voice well before a monopoly; don't turn a lock-in into a crescendo.
      const strand = (practice, note, pan) => ({
        instrument: "pad", notes: [note], pan, cutoff: 720,
        bind: { gain: { source: `--share-${practice}`, input: [0, .55], range: [0, .022], smooth: .18 } },
      });
      slide = {
        el, group: "path", stepNav: true,
        graph: {
          sim,
          inputs: () => shares,
          soundtrack: {
            path: { instrument: "bloom", motif: ["branching", "narrowing", "branching", "reopen"], everyBars: 3, gain: .07, cutoff: 1050 },
            draw: { instrument: "bass", motif: "draw", transpose: -12, everyBars: 3, gain: .015 },
            A: strand("A", 50, -.4), B: strand("B", 57, .2), C: strand("C", 60, .4),
            D: strand("D", 65, -.2), E: strand("E", 67, 0),
          },
        },
        notes: "What: A live synthetic urn simulation: four equal practices, strong or weak feedback, an optional 3x better latecomer. Illustrative, not the paper's model.\nWhy: Nonergodicity and inefficiency, seen directly: history picks the winner and the better entrant is shut out.\nWhen: Get a prediction first; end on weak feedback before the four loops.",
        ...st,
        remaining() {
          return pending ? RUN_MS * (1 - (lastPicks?.length ?? 0) / N) : 0;
        },
        async still() {
          st.still();
          await slide.sims?.sims?.run?.ready?.catch(() => {});
          const [next, opts] = BEATS[st.steps()[0]] ?? BEATS[4];
          await apply(next, { ...opts, instant: true });
        },
      };
      return slide;
    },
  });
})();
