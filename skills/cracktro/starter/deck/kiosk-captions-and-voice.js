// Illustrative kiosk playback: voice starts at zero; whole seconds, mean caption pace, no startup or polling delay.
window.CracktroDeck.slide({
  id: "kiosk-captions-and-voice",
  css: `
    /* The screen waits for the last word, not the clock (#kiosk-captions-and-voice): a mock booth monitor beside one seconds axis, one row per key */
    .ct-kc { gap: 44px; }
    .ct-kc-body { display: grid; grid-template-columns: 520px minmax(0, 1fr); gap: 64px; align-items: start; min-height: 0; }
    .ct-kc-side { display: grid; gap: 18px; }
    .ct-kc-mon { position: relative; width: 520px; height: 293px; overflow: hidden; border: 1px solid #3d444d; border-radius: 16px; background: #010409; --cr-tween: border-color .5s; }
    .ct-kc:not([data-step="0"]) .ct-kc-mon { border-color: color-mix(in srgb, var(--ac) 55%, #3d444d); }
    .ct-kc-chrome { position: absolute; inset: 0 0 auto; z-index: 1; display: flex; gap: 7px; align-items: center; height: 30px; padding: 0 12px; border-bottom: 1px solid #30363d; background: #151b23; --cr-tween: transform .5s; }
    .ct-kc-chrome i { width: 9px; height: 9px; border-radius: 50%; background: #3d444d; }
    .ct-kc-scr { position: absolute; inset: 30px 0 0; overflow: hidden; background: linear-gradient(160deg, color-mix(in srgb, var(--ac) 10%, #0d1117), #0d1117 70%); --cr-tween: inset .5s; }
    .ct-kc:not([data-step="0"]) .ct-kc-chrome { transform: translateY(-100%); }
    .ct-kc:not([data-step="0"]) .ct-kc-scr { inset: 0; }
    .ct-kc-ph { position: absolute; top: 52px; left: 30px; display: grid; gap: 12px; width: 58%; }
    .ct-kc-ph i { height: 9px; border-radius: 5px; background: #30363d; }
    .ct-kc-ph i:first-child { height: 26px; width: 92%; margin-bottom: 6px; background: #3d444d; }
    .ct-kc-ph i:last-child { width: 70%; }
    .ct-kc-prog { position: absolute; left: 0; bottom: 0; width: 100%; height: 6px; background: var(--ac); transform: scaleX(0); transform-origin: left; }
    .slide.active.ct-kc[data-step="1"] .ct-kc-prog { animation: ct-kc-fill 2.5s linear infinite paused; }
    @keyframes ct-kc-fill { to { transform: scaleX(1); } }
    .ct-kc:is([data-step="2"], [data-step="3"]) .ct-kc-prog { transform: scaleX(1); }
    .slide.active.ct-kc:is([data-step="2"], [data-step="3"]) .ct-kc-prog { animation: ct-kc-pulse 1s ease-in-out infinite alternate paused; }
    @keyframes ct-kc-pulse { to { opacity: .35; } }
    .ct-kc-tag { position: absolute; top: 12px; left: 14px; padding: 4px 12px; border-radius: 999px; font: 600 15px/1.2 var(--mono); letter-spacing: .06em; text-transform: uppercase; opacity: 0; --cr-tween: opacity .4s; }
    .ct-kc-tag.wait { top: auto; bottom: 14px; left: auto; right: 14px; border: 1px solid #3d444d; color: #c9d1d9; }
    .ct-kc-tag.held { background: var(--ac); color: #0d1117; }
    .ct-kc[data-step="0"] .ct-kc-tag.wait, .ct-kc[data-step="4"] .ct-kc-tag.held { opacity: 1; }
    .ct-kc-dock { position: absolute; top: 10px; right: 10px; display: flex; gap: 5px; padding: 5px; border: 1px solid #3d444d; border-radius: 11px; background: #151b23e6; opacity: 0; --cr-tween: opacity .4s; }
    .ct-kc:not([data-step="0"]) .ct-kc-dock { opacity: 1; }
    .ct-kc-dock i { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 7px; color: #8b949e; --cr-tween: background .35s, color .35s; }
    .ct-kc-dock svg { width: 20px; height: 20px; }
    .ct-kc:not([data-step="0"]) .ct-kc-dock .k1, .ct-kc:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-kc-dock .k2,
    .ct-kc:is([data-step="3"], [data-step="4"]) .ct-kc-dock .k3, .ct-kc[data-step="4"] .ct-kc-dock .k4 { background: var(--ac); color: #0d1117; }
    .ct-kc-cc { position: absolute; left: 50%; bottom: 24px; display: grid; gap: 3px; justify-items: start; transform: translateX(-50%); opacity: 0; --cr-tween: opacity .4s; }
    .ct-kc-cc span { padding: 1px 9px; background: #000; color: #fff; font: 600 17px/1.35 var(--mono); white-space: pre; }
    .ct-kc:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-kc-cc { opacity: 1; }
    .slide.active.ct-kc:is([data-step="2"], [data-step="3"]) .ct-kc-cc span:last-child { animation: ct-kc-type 3s steps(30, end) infinite paused; }
    @keyframes ct-kc-type { from { clip-path: inset(0 100% 0 0); } 70%, to { clip-path: inset(0 0 0 0); } }
    .ct-kc-wave { position: absolute; left: 22px; bottom: 30px; display: flex; gap: 5px; align-items: center; height: 46px; opacity: 0; --cr-tween: opacity .4s; }
    .ct-kc-wave i { width: 6px; height: 100%; border-radius: 3px; background: var(--ac); transform: scaleY(.3); }
    .ct-kc:is([data-step="3"], [data-step="4"]) .ct-kc-wave { opacity: 1; }
    .slide.active.ct-kc[data-step="3"] .ct-kc-wave i { animation: ct-kc-wave .9s ease-in-out var(--d, 0s) infinite alternate paused; }
    @keyframes ct-kc-wave { to { transform: scaleY(1); } }
    .ct-kc-mlbl { font: 500 15px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .ct-kc-trial { display: none; gap: 10px; font: 500 21px/1.3 var(--mono); color: #f0f6fc; }
    .ct-kc[data-step="3"] .ct-kc-trial { display: grid; }
    .ct-kc-trial select { font: inherit; padding: 4px 10px; color: inherit; background: #151b23; border: 1px solid var(--ac); border-radius: 6px; }
    .ct-kc-trial select:focus-visible { outline: 3px solid var(--ac); outline-offset: 3px; }
    .ct-kc-chart { display: grid; gap: 6px; }
    .ct-kc-axh { font: 500 17px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-kc-rows { position: relative; display: grid; gap: 14px; padding: 34px 0 40px; }
    .ct-kc-row { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 20px; align-items: center; height: 58px; }
    .ct-kc-row > div:first-child { display: flex; gap: 12px; align-items: center; font-size: 23px; line-height: 1.2; color: #c9d1d9; }
    .ct-kc-row kbd { flex: none; font-size: 20px; padding: 2px 10px; }
    .ct-kc-lane { position: relative; height: 40px; }
    .ct-kc-bar { position: absolute; left: 0; top: 0; height: 100%; width: var(--w); border-radius: 0 6px 6px 0; background: color-mix(in srgb, var(--ac) 40%, #30363d); transform: scaleX(0); transform-origin: left; --cr-tween: transform .7s cubic-bezier(.2,.9,.2,1); }
    .ct-kc-row:is(.cr-reveal-current, .cr-reveal-previous) .ct-kc-bar { transform: scaleX(1); }
    .ct-kc-row.c .ct-kc-bar { background: linear-gradient(90deg, color-mix(in srgb, var(--ac) 40%, #30363d) 0 var(--k), var(--ac) var(--k)); }
    .ct-kc-row.v .ct-kc-bar.hold { left: var(--x); width: var(--w); border-radius: 0 6px 6px 0; background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--ac) 55%, transparent) 0 8px, transparent 8px 16px); border: 2px dashed var(--ac); border-left: 0; box-sizing: border-box; transition-delay: .35s; }
    .ct-kc-row.p .ct-kc-bar { width: 100%; background: linear-gradient(90deg, color-mix(in srgb, var(--ac) 40%, #30363d), var(--ac)); clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 50%, calc(100% - 22px) 100%, 0 100%); border-radius: 0; }
    .ct-kc-val { position: absolute; top: 50%; left: calc(var(--x) + 14px); transform: translateY(-50%); font: 700 22px/1 var(--mono); color: #f0f6fc; white-space: nowrap; opacity: 0; --cr-tween: opacity .4s .35s; }
    .ct-kc-row:is(.cr-reveal-current, .cr-reveal-previous) .ct-kc-val { opacity: 1; }
    .ct-kc-row.c .ct-kc-val { color: var(--ac); }
    .ct-kc-row.p .ct-kc-val { left: auto; right: 34px; color: #0d1117; }
    .ct-kc-ref { position: absolute; top: 26px; bottom: 30px; left: calc(270px + (100% - 270px) * var(--x)); border-left: 3px dashed #c9d1d9; --cr-tween: opacity .4s; }
    .ct-kc[data-step="0"] .ct-kc-ref { opacity: 0; }
    .ct-kc-ref span { position: absolute; top: -26px; left: 0; transform: translateX(-50%); font: 600 17px/1 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #c9d1d9; white-space: nowrap; }
    .ct-kc-ticks { position: absolute; left: 270px; right: 0; bottom: 0; height: 30px; border-top: 1px solid #3d444d; }
    .ct-kc-ticks span { position: absolute; top: 8px; transform: translateX(-50%); font: 500 17px/1 var(--mono); color: #8b949e; }
    .ct-kc-ticks span:first-child { transform: none; }
    .ct-kc-ticks span:last-child { transform: translateX(-100%); }
    .ct-kc-idle { position: absolute; top: 34px; left: 270px; right: 0; display: grid; place-items: center; height: 58px; border: 2px dashed #3d444d; border-radius: 8px; font: 500 20px/1 var(--mono); color: #c9d1d9; --cr-tween: opacity .4s; }
    .ct-kc:not([data-step="0"]) .ct-kc-idle { opacity: 0; }
    .ct-kc-src { margin: 0; font: 500 16px/1.4 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #8b949e; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active.ct-kc :is(.ct-kc-prog, .ct-kc-cc span, .ct-kc-wave i, .ct-kc-bar) { animation: none !important; }
      .ct-kc * { --cr-tween: none !important; }
    }
  `,
  build: ({ h, s, dockIcon, keys, head, em, at, steps, entryGraph }) => {
    const ID = "kiosk-captions-and-voice";
    // This slide's Captions; the generated reading data wins when the deck has it.
    const CAPS = [
      "A lobby screen has nobody next to it to press the arrow. So how does it move on?",
      "Press K and every slide gets a fifteen second clock.",
      "Wouldn't a clock cut these very captions off before they finish?",
      "It would, so with captions on, the screen waits for the last line: about thirty-eight seconds here, over twice the clock.",
      "And with the voice on?",
      "It waits for the last spoken word too, capped at one minute so a stalled voice never freezes the booth. Press P and the screen holds while you drive.",
    ];
    // engine rules (runtime.js): kioskInterval 15 s; captions roll from 1.2 s at 3.2 words/s, 0.9 s per turn, then 3 s on the last row; voice holds at most 60 s more
    const CLOCK = 15,
      WPS = 3.2,
      CAP = 60;
    const NOTES =
      "What: K starts fullscreen kiosk mode with captions on. C toggles captions. V reads the lines from the recorded track or a local browser voice. P links a presenter window and holds the screen until you move on. K, Esc or the stop button ends kiosk mode.\nWhy: The 15-second clock alone would cut these captions short. On the voice step, predict when a 120-second clip will let the screen advance. Switch from 55 to 120 seconds, then try 25. The hatched extension shows only the extra wait, capped at 60 seconds. This illustrative simulation starts voice and clock together and uses whole seconds and average caption pace, ignoring burst variation, startup and polling delays. The clips are hypothetical, not measurements.\nWhen: Press K at a booth or before a talk starts; share a link with ?kiosk=1&cc=1&voice=1 (it opens a lobby that waits for one click), and set kioskInterval in deck.js to change the 15 seconds.";
    const dock = h("div", { class: "ct-kc-dock" },
      dockIcon("k1", s("rect", { x: 7, y: 7, width: 10, height: 10, rx: 1.5, fill: "currentColor" })),
      dockIcon("k2", s("rect", { x: 2, y: 5, width: 20, height: 14, rx: 3 }), s("path", { d: "M10.5 10a2.5 2.5 0 1 0 0 4M17.5 10a2.5 2.5 0 1 0 0 4" })),
      dockIcon("k3", s("circle", { cx: 9, cy: 8, r: 3.5 }), s("path", { d: "M2.5 20a6.5 6.5 0 0 1 13 0" }), s("path", { d: "M17 6.5a4 4 0 0 1 0 5M19.5 4a7.5 7.5 0 0 1 0 10" })),
      dockIcon("k4", s("rect", { x: 2, y: 4, width: 13, height: 10, rx: 1.5 }), s("path", { d: "M6 18h5M8.5 14v4" }), s("rect", { x: 17, y: 4, width: 5, height: 14, rx: 1 }), s("path", { d: "M18.5 8h2M18.5 11h2" }))
    );
    const cc = h("div", { class: "ct-kc-cc" });
    // roll-up captions: the latest three rows of a line, uppercase, ">>" marking the speaker turn
    const rows = text => {
      const out = [];
      for (const w of `>> ${text}`.toUpperCase().split(/\s+/)) {
        if (out.length && (out.at(-1) + " " + w).length <= 26) out[out.length - 1] += " " + w;
        else out.push(w);
      }
      return out.slice(-3);
    };
    // the axis and bars, sized from this slide's caption lines (the expected airtime; the engine jitters each burst ±30%)
    const lane = (...kids) => h("div", { class: "ct-kc-lane" }, ...kids);
    const bar = (cls = "") => h("div", { class: `ct-kc-bar ct-mark-enter ${cls}`, "data-cr-chart-mark": "" });
    const val = () => h("div", { class: "ct-kc-val" });
    const row = (n, cls, ks, text, ...kids) => at(n, h("div", { class: `ct-kc-row ${cls}` }, h("div", {}, keys(...ks), h("span", {}, text)), lane(...kids)));
    const kBar = bar(), kVal = val();
    const cBar = bar(), cVal = val();
    const vBar = bar(), vHold = bar("hold"), vVal = val();
    const pVal = h("div", { class: "ct-kc-val" }, "held");
    const ref = h("div", { class: "ct-kc-ref" }, h("span", {}, "15 s clock"));
    const ticks = h("div", { class: "ct-kc-ticks" });
    const src = h("p", { class: "ct-kc-src" });
    const clip = h("select", {}, ...[25, 55, 120].map(t => h("option", { value: String(t) }, `${t} s`)));
    clip.addEventListener("keydown", event => {
      if (!event.altKey && !event.metaKey && !event.ctrlKey && /^(Arrow(Up|Down)|Home|End|Page(Up|Down))$/.test(event.key)) event.stopPropagation();
    });
    clip.disabled = true;
    const outcome = h("output", { "aria-live": "polite" });
    const chart = h(
      "div",
      { class: "ct-kc-rows", role: "img", "data-cr-chart": "" },
      h("div", { class: "ct-kc-idle" }, "Without K: waits for → forever"),
      row(1, "k", ["K"], "clock only", kBar, kVal),
      row(2, "c", ["K"], "with captions", cBar, cVal),
      row(3, "v", ["V"], "with voice", vBar, vHold, vVal),
      row(4, "p", ["P"], "presenter linked", bar(), pVal),
      ref,
      ticks
    );
    /** @type {CracktroDeck.Sim.AttachSpec["sims"]} */
    const sims = {};
    let showAdvance;
    const paint = () => {
      const authored = window.CracktroReading?.[ID]?.captions;
      const lines = Array.isArray(authored) && authored.length ? authored : CAPS;
      cc.replaceChildren(...rows(lines[0]).map(r => h("span", {}, r)));
      const words = lines.reduce((n, l) => n + String(l).split(/\s+/).filter(Boolean).length, 0);
      const stay = Math.max(CLOCK, Math.round(1.2 + words / WPS + 0.9 * (lines.length - 1) + 3));
      if (window.CracktroSim) {
        // Seek to the clip's end. Playback accumulates at 1 s/tick until the kiosk cuts it off.
        sims.playback = window.CracktroSim.dynamics({
          stocks: [{ name: "heard", initial: 0, capacity: stay + CAP }],
          flows: [{ name: "play", to: "heard", rate: { value: 1 } }],
          auxiliaries: [{ name: "advance", equation: { op: "max", args: [{ ref: "heard" }, { value: stay }] } }],
          historyLimit: 1,
        });
      }
      const max = Math.ceil((stay + CAP) / 15) * 15 + 15;
      const pct = s => `${(s / max) * 100}%`;
      /** @type {[HTMLDivElement, HTMLDivElement, number][]} */
      const timings = [[kBar, kVal, CLOCK], [cBar, cVal, stay], [vBar, vVal, stay]];
      for (const [b, v, s] of timings) {
        b.style.setProperty("--w", pct(s));
        v.style.setProperty("--x", pct(s));
      }
      cBar.style.setProperty("--k", `${(CLOCK / stay) * 100}%`);
      vHold.style.setProperty("--x", pct(stay));
      ref.style.setProperty("--x", String(CLOCK / max));
      kVal.textContent = `${CLOCK} s`;
      cVal.textContent = `≈ ${stay} s · ${stay - CLOCK} s past the clock`;
      ticks.replaceChildren(...Array.from({ length: max / 15 + 1 }, (_, k) => h("span", { style: `left: ${pct(k * 15)}` }, k ? `${k * 15}` : "0 s")));
      src.textContent = `This slide: 1.2 s + ${words} words ÷ ${WPS}/s + ${lines.length - 1} turns × 0.9 s + 3 s · clock ${CLOCK} s · voice cap +${CAP} s`;
      showAdvance = (advance, duration) => {
        const extra = advance - stay;
        vHold.hidden = !extra;
        vHold.style.setProperty("--w", pct(extra));
        vVal.style.setProperty("--x", pct(advance));
        vVal.textContent = `${duration ? "≈" : "≤"} ${advance} s`;
        const voice = duration
          ? `${duration} s clip: advance at ${advance} s (${duration > advance ? "cap reached" : extra ? `+${extra} s for voice` : "captions finish last"}).`
          : `Voice can add up to ${CAP} s.`;
        chart.setAttribute("aria-label", `Seconds on this slide. K without captions: ${CLOCK} s. With captions (default): about ${stay} s. ${voice} P: held until the presenter moves on.`);
        outcome.textContent = duration ? voice : "Simulation unavailable · showing voice limit.";
      };
      showAdvance(stay + CAP);
    };
    const el = h(
      "section",
      { class: "slide ct show ct-kc" },
      head("Present · kiosk", ["The screen waits for the last word, ", em("not the clock")], "K runs this deck on a booth screen with nobody beside it."),
      h(
        "div",
        { class: "ct-kc-body" },
        h(
          "div",
          { class: "ct-kc-side" },
          h(
            "div",
            {
              class: "ct-kc-mon",
              role: "img",
              "data-cr-preview": "visual",
              "aria-label":
                "A mock booth monitor. First the deck sits in a browser window waiting for the arrow key. K makes it fullscreen and a progress bar fills. With captions, roll-up captions appear in black boxes and the bar waits, full. V adds a voice waveform. P links a presenter window and the screen shows Held.",
            },
            h("div", { class: "ct-kc-chrome" }, h("i", {}), h("i", {}), h("i", {})),
            h(
              "div",
              { class: "ct-kc-scr" },
              h("div", { class: "ct-kc-ph" }, h("i", {}), h("i", {}), h("i", {}), h("i", {})),
              h("div", { class: "ct-kc-wave" }, ...[0, 0.3, 0.15, 0.45, 0.1].map(d => h("i", { style: `--d: ${d}s` }))),
              cc,
              h("div", { class: "ct-kc-prog" }),
              h("div", { class: "ct-kc-tag wait" }, "Waiting for →"),
              h("div", { class: "ct-kc-tag held" }, "Held"),
              dock
            )
          ),
          h("div", { class: "ct-kc-mlbl" }, "Mock booth monitor"),
          h("div", { class: "ct-kc-trial" },
            h("label", {}, "When will it advance? Try a ", clip, " clip."),
            outcome)
        ),
        h("div", { class: "ct-kc-chart" }, h("div", { class: "ct-kc-axh" }, "Seconds on this slide"), chart, src)
      )
    );
    const st = steps(el, 4);
    /** @type {CracktroDeck.Slide} */
    const slide = {
      id: "kiosk-captions-and-voice",
      group: "show",
      notes: NOTES,
      el,
      enter(dir) {
        clip.value = "55";
        paint();
        st.enter(dir);
      },
      leave() {
        clip.disabled = true;
        clip.onchange = null;
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
    if (!window.CracktroSim) return slide;
    const sim = {
      sims,
      autostart: false,
      ready({ playback }) {
        if (!playback.ready || playback.status === "FAILED") return;
        playback.onFrame(({ state }) => {
          if (state.time === Number(clip.value)) showAdvance(state.auxiliaries[0].value, state.time);
        });
        const run = () => {
          playback.seek({ step: Number(clip.value) }).catch(() => {
            if (slide.sims.sims?.playback === playback) outcome.textContent = "Could not simulate this clip.";
          });
        };
        clip.disabled = false;
        clip.onchange = run;
        run();
      },
    };
    slide.graph = { ...entryGraph(el), sim };
    return slide;
  },
});
