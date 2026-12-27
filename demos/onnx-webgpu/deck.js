// Return Path: the line turns back above the motor, a fifth higher on the recurrent route.
function factorySound() {
  const station = (motor, handoff) => ({
    belt: { instrument: "bass", motif: "belt", beats: .5, transpose: motor - 64, sync: "deck",
      bind: { gain: { source: "--reveal-2", range: [.017, 0] } } },
    motor: { instrument: "drone", notes: [motor], bind: {
      gain: { source: "--reveal-2", range: [.032, 0] },
    } },
    handoff: { instrument: "pad", notes: [handoff], cutoff: 740, bind: {
      gain: { source: "--reveal-1", input: [.5, 1], range: [0, .028] },
      intensity: { source: "--reveal-2", range: [1, 0] },
    } },
    ribbon: { instrument: "bloom", motif: ["feed", "turn", "feed", "return"], transpose: motor - 52,
      everyBars: 3, sync: "deck", cutoff: 1150, bind: {
        gain: { source: "--reveal-2", range: [.075, 0] },
        pan: { source: "--reveal-1", range: [-.18, .18] },
      } },
  });
  return window.CracktroDeck.synth({ muted: false, soundtrack: {
    seed: 64, bpm: 104, key: "E", scale: "dorian",
    slides: {
      title: {
        motor: { instrument: "drone", notes: [52], gain: .032,
          bind: { pan: { source: "--factory-output", range: [-.25, .25] } } },
        belt: { instrument: "bass", motif: "belt", beats: .5, transpose: -12, gain: .017 },
        feed: { instrument: "bloom", motif: ["feed", "turn", "feed", "return"], everyBars: 3, gain: .08, cutoff: 1100 },
      },
      "int4-verification": false,
      "draft-topk": false,
      finale: {
        echo: { instrument: "bloom", motif: ["return", "feed"], beats: 1.5, everyBars: 4.5, gain: .065, cutoff: 850 },
      },
    },
    motifs: {
      feed: { degrees: [8, 12, 10, null, 8, 12, 10, null, 9, null, 8, null] },
      turn: { degrees: [8, 12, 10, null, 9, null, 13, 12, null, 10, 9, null] },
      return: { degrees: [12, 10, 8, null, 12, 10, 8, null, 6, 7, 8, null] },
      belt: { degrees: [1, null, 5, null, null, 1, 3, null] },
    },
    bands: {
      attention: station(52, 59),
      recurrence: station(59, 66),
    },
  } });
}

window.CracktroDeck.create({
  frameAnimations: true,
  captions: window.CracktroCaptions,
  sound: factorySound(),
  animationLoops: 1,
  solo: { intro: "The token factory", attention: "Attention", recurrence: "GatedDeltaNet", draft: "Speculative decoding", finale: "Field notes" },
  tours: {
    attention: { title: "Attention", slides: ["prefill-precision", "decode-attention"] },
    recurrence: { title: "GatedDeltaNet", slides: ["chunked-default", "chunk-scan"] },
    draft: { title: "Speculative decoding", slides: ["draft-topk", "int4-verification"] },
  },
  css: `
    .slide.factory {
      --paper: #120e27; --ink: #fff6f1; --dim: #c9c4df; --rule: #675b8a;
      --active: #76edff; --old: #f9ad69; --panel: #221941;
      inset: 0; display: grid; align-content: start; gap: 20px; padding: 66px 108px 90px;
      color: var(--ink); background: linear-gradient(145deg, var(--paper) 60%, var(--panel));
      font: 30px/1.26 system-ui, sans-serif;
    }
    .factory h1, .factory h2, .factory p, .factory figure { margin: 0; }
    .factory h1 { font-size: 138px; letter-spacing: -.075em; line-height: .91; }
    .factory h2 { font-size: 70px; letter-spacing: -.055em; line-height: 1.02; }
    .factory-eyebrow, .factory-meta, .factory-diagram figcaption, .factory-key {
      font: 650 22px/1.3 ui-monospace, monospace; letter-spacing: .045em;
    }
    .factory-eyebrow { color: var(--active); text-transform: uppercase; }
    .factory-lede { color: var(--dim); max-width: 46ch; font-size: 36px; }
    .factory-main { display: grid; grid-template-columns: minmax(0, 1fr) 480px; gap: 46px; }
    .factory-diagram { display: grid; align-content: start; min-width: 0; }
    .factory-diagram svg { width: 100%; height: auto; display: block; overflow: visible; }
    .factory-diagram figcaption { color: var(--dim); text-align: center; }
    .factory svg .trace { stroke: var(--rule); stroke-width: 5; fill: none; }
    .factory svg .cell { fill: var(--panel); stroke: var(--rule); stroke-width: 3; }
    .factory svg .new { fill: var(--active); }
    .factory svg .old { fill: var(--old); }
    .factory svg .wire { fill: none; stroke: var(--active); stroke-width: 5; stroke-linecap: round; }
    .factory svg .warm-wire { stroke: var(--old); }
    .factory svg .dash { stroke-dasharray: 11 12; }
    .factory svg .label { font: 650 24px system-ui, sans-serif; fill: var(--ink); }
    .factory svg .small { font: 19px ui-monospace, monospace; fill: var(--dim); }
    .factory svg .ink { fill: var(--paper); }
    .factory[data-beat="0"] [data-phase="1"], .factory:not([data-beat="0"]) [data-phase="0"] { visibility: hidden; }
    .factory svg [data-flow] {
      --draw: clamp(0, calc(var(--reveal-1, 1) * 2), 1);
      stroke-dasharray: 1px;
      stroke-dashoffset: calc((1 - var(--draw)) * 1px);
    }
    .factory svg [data-flow="handoff"] { --draw: clamp(0, calc(var(--reveal-1, 1) * 2 - 1), 1); }
    .factory svg .factory-route-rail { opacity: .48; }
    .factory svg .factory-route-trace { stroke-dasharray: 1px; stroke-dashoffset: calc((1 - var(--route, 1)) * 1px); }
    .factory-diagram .cr-compare { gap: 20px; }
    .factory-diagram .cr-compare-side { padding: 18px; border-color: var(--rule); border-radius: 14px; background: var(--panel); }
    .factory-diagram .cr-compare-side[aria-current="step"] { border-color: var(--active); }
    .factory-diagram .cr-compare-side figcaption { color: var(--dim); font: 650 20px/1.3 ui-monospace, monospace; letter-spacing: .045em; }
    .factory-diagram .cr-compare-art { min-width: 0; }
    .factory .factory-proof { display: grid; min-height: 385px; }
    .factory-proof > * { grid-area: 1 / 1; }
    .factory-proof > [aria-hidden="true"] { visibility: hidden; }
    .factory-proof .factory-bar { transform-box: fill-box; transform-origin: left center; }
    .factory[data-beat="2"] .factory-bar { animation: factory-bar-in .6s cubic-bezier(.15,.55,.18,1) both paused; }
    .factory-result { position: relative; min-width: 0; align-self: stretch; padding: 24px 0 0 32px; border-left: 1px solid var(--rule); }
    .factory[data-beat="2"] .factory-result::before {
      content: ""; position: absolute; inset: 0 auto 0 -1px; width: 3px; background: var(--active);
      transform: scaleY(var(--reveal-2, 1)); transform-origin: top;
    }
    .factory-result h3 { margin: 0 0 18px; font-size: 38px; line-height: 1.08; letter-spacing: -.035em; }
    .factory-beat-copy { display: grid; min-height: 256px; }
    .factory-beat-copy > * { grid-area: 1 / 1; align-self: start; --cr-tween: opacity .22s ease, transform .28s ease; }
    .factory-beat-copy > [aria-hidden="true"] { opacity: 0; transform: translateY(14px); visibility: hidden; }
    .factory-result strong { display: block; color: var(--active); font-size: 62px; line-height: 1.06; letter-spacing: -.06em; margin: 0 0 18px; }
    .factory-result .factory-metaphor { margin-top: 21px; color: var(--dim); font-size: 24px; }
    .factory-metaphor .factory-key { display: block; margin-bottom: 5px; color: var(--old); font-size: 17px; text-transform: uppercase; }
    .factory-meta { color: var(--dim); font-size: 21px; letter-spacing: 0; }
    .factory-foot { display: flex; gap: 22px; align-items: center; justify-content: space-between; min-height: 48px; }
    .factory-foot .cr-evb { color: var(--ink); border-color: var(--rule); }
    .factory-source { display: flex; gap: 12px; align-items: center; }
    .factory-cover { grid-template-columns: 1.12fr .88fr; align-items: center; align-content: center !important; height: 100%; }
    .factory-cover > div { display: grid; gap: 35px; }
    .factory-cover svg { width: 100%; }
    .factory-cover .factory-lede { max-width: 29ch; }
    .factory-cover .factory-kicker { color: var(--old); }
    .factory-closing { display: grid; grid-template-columns: 1.15fr 1fr; gap: 50px; margin-top: 18px; align-items: center; }
    .factory-closing > div { display: grid; gap: 16px; }
    .factory-closing .factory-station { display: grid; gap: 8px; padding-left: 24px; border-left: 4px solid var(--rule); }
    .factory-closing svg { display: block; width: 100%; max-height: 495px; }
    .factory-closing a { color: var(--active); font-size: 29px; text-underline-offset: .22em; }
    .factory-closing a:focus-visible { outline: 3px solid var(--old); outline-offset: 6px; }
    .factory-side-note { color: var(--dim); font-size: 25px; }
    .factory svg .shell { fill: var(--panel); stroke: var(--active); stroke-width: 4; }
    @keyframes factory-bar-in { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @media (prefers-reduced-motion: reduce) {
      .factory-beat-copy > * { --cr-tween: none; }
      .factory[data-beat="2"] .factory-bar { animation: none; }
    }
  `,
  kit: ({ h, s, stepper, preview }) => {
    const node = (x, y, w, h, cls = "cell") => s("rect", { x, y, width: w, height: h, rx: 12, class: cls });
    const wire = (d, cls = "wire") => s("path", { d, class: cls, ...(cls === "wire" ? { pathLength: 1 } : {}) });
    const flow = (d, phase = "entry") => s("path", { d, class: "wire", pathLength: 1, "data-flow": phase });
    const label = (x, y, value, cls = "label", anchor = "middle") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, value);
    const layer = (beat, ...children) => s("g", { "data-phase": beat }, children);
    const diagram = (...children) =>
      s("svg", { viewBox: "0 0 1100 475", "aria-hidden": "true", focusable: "false" }, children);
    const sideDiagram = (...children) =>
      s("svg", { viewBox: "0 0 540 475", "aria-hidden": "true", focusable: "false" }, children);
    const timeline = tracks => ({ version: 1, bpm: 60, rowsPerBeat: 1000, tracks });
    const rise = (start, end) => [{ row: start, value: 0, interp: "linear" }, { row: end, value: 1 }];
    const routeNames = ["intake", "prefill", "output", "again"];
    const factoryGraph = {
      operators: { belt: {
        op: "Host", params: { host: true },
        context: Object.fromEntries(routeNames.map(name => [`--factory-${name}`, `track:${name}`])),
      } },
      tracks: timeline({
        intake: rise(0, 620), prefill: rise(620, 1350),
        output: rise(1350, 2000), again: rise(2000, 2950),
      }),
      cycleMs: 2951,
      stillMs: 2950,
    };
    const revealGraph = {
      operators: { mechanism: { op: "StepRise", params: { count: 2 } } },
      tracks: timeline({ reveal: rise(0, 700) }),
      stepMs: 700,
      stillMs: 0,
    };
    const route = (d, name, warm = false) => [
      wire(d, `wire ${warm ? "warm-wire " : ""}factory-route-rail`),
      s("path", {
        d, class: `wire ${warm ? "warm-wire " : ""}factory-route-trace`,
        pathLength: 1, style: `--route: var(--factory-${name}, 1)`,
      }),
    ];
    const factory = () => s("svg", { viewBox: "0 0 770 680", "aria-hidden": "true", focusable: "false" },
      s("path", { d: "M149 76H642l44 46v441l-44 46H149l-46-46V122Z", class: "shell" }),
      s("path", { d: "M129 130h531v427H129Z", class: "cell" }),
      wire("M166 129V80m76 49V80m76 49V80m76 49V80m76 49V80m76 49V80m76 49V80M166 557v48m76-48v48m76-48v48m76-48v48m76-48v48m76-48v48m76-48v48"),
      route("M23 257h204m-19-13 19 13-19 13", "intake", true),
      route("M381 257h32v95m-13-19 13 19 13-19", "prefill", true),
      route("M550 417h195m-19-13 19 13-19 13", "output"),
      route("M413 463v48h202V316H489m18-13-18 13 18 13", "again"),
      [24, 66].map(x => node(x, 243, 28, 27, "old")),
      [662, 703].map(x => node(x, 404, 22, 27, "new")),
      node(229, 188, 152, 136),
      s("circle", { cx: 305, cy: 246, r: 43, class: "cell" }),
      wire("M278 259a32 32 0 1 1 54 0"), wire("M305 246l16-20", "wire warm-wire"),
      s("circle", { cx: 305, cy: 246, r: 5, class: "old" }),
      label(305, 308, "PREFILL", "small"),
      node(302, 354, 248, 111),
      s("path", { d: "M330 378h48l-17 26v14h-14v-14Z", class: "new" }),
      node(346, 425, 16, 11, "old"),
      label(454, 399, "DECODE", "label"), label(453, 430, "DRAFT + VERIFY", "small"),
      label(545, 288, "REPEAT WITH", "small"), label(546, 345, "NEW CONTEXT", "small"),
      label(80, 219, "PROMPT", "small"), label(708, 468, "TOKENS", "small"));
    const scene = ({ index, topic, title, lead, diagram, comparison, diagramLabel, proof, hint, mechanism, analogy, metric, context, sourceButton, benchmark }) => {
      const copy = [
        h("div", {}, h("h3", {}, "Before"), h("p", {}, hint)),
        h("div", {}, h("h3", {}, "What changed"), h("p", {}, mechanism),
          h("p", { class: "factory-metaphor" }, h("span", { class: "factory-key" }, "On the factory floor"), analogy)),
        h("div", {}, h("h3", {}, "Measured result"), h("strong", {}, metric), h("p", {}, context)),
      ];
      // Spreads enlarge the scene heading and its machine diagram; supporting copy returns in the live slide.
      const art = preview(h("figure", { class: "factory-diagram" }, diagram, h("figcaption", {}, diagramLabel)), "visual");
      const visual = proof ? h("div", { class: "factory-proof" }, art, proof) : art;
      const cue = h("span", { class: "factory-meta" });
      const el = h("section", { class: "slide factory" },
        h("p", { class: "factory-eyebrow" }, `${index} / 06   ·   ${topic}`),
        preview(h("h2", {}, title), "title"),
        h("p", { class: "factory-lede" }, lead),
        h("div", { class: "factory-main" },
          visual,
          h("div", { class: "factory-result" }, h("div", { class: "factory-beat-copy", "aria-live": "polite" }, copy))),
        h("footer", { class: "factory-foot" },
          h("p", { class: "factory-meta" }, benchmark),
          h("div", { class: "factory-source" }, sourceButton, h("span", { class: "factory-meta" }, "Show evidence")),
          cue));
      const show = n => {
        el.dataset.beat = String(n);
        copy.forEach((item, i) => item.setAttribute("aria-hidden", String(i !== n)));
        if (proof) {
          art.setAttribute("aria-hidden", String(n === 2));
          proof.setAttribute("aria-hidden", String(n !== 2));
        }
        cue.textContent = ["→ Change the kernel", "→ See the benchmark", "→ Next scene"][n];
      };
      const controller = comparison ?? stepper(2);
      show(0);
      return {
        el,
        describe: comparison?.describe,
        graph: comparison ? {} : revealGraph,
        enter(dir) { controller.enter(dir); show(controller.current()); },
        onNext() { if (!controller.onNext()) return false; show(controller.current()); return true; },
        onPrev() { if (!controller.onPrev()) return false; show(controller.current()); return true; },
        steps: controller.steps,
        stepNav: true,
        still() { controller.still(); show(controller.current()); },
      };
    };
    return { node, wire, flow, label, layer, diagram, sideDiagram, factory, factoryGraph, scene };
  },
});
