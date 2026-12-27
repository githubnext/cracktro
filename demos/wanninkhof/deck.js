(() => {
  "use strict";
  const css = `
    .slide.gust {
      --ocean: #091b29; --deep: #102b3c; --shelf: #154252; --rule: #365e6b;
      --paper: #e8f4ee; --mist: #abd0d3; --lime: #e9fa6c; --foam: #60dcc8; --pink: #ffac9a;
      display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto auto; gap: 13px;
      padding: 36px 80px; background: var(--ocean); color: var(--paper); font: 28px/1.26 system-ui, sans-serif;
    }
    .slide:is(.gust, .cr-bib-auto) { padding-bottom: 120px; }
    /* A short phone in landscape has two rows of viewer controls below the stage content. */
    @media (max-width: 640px) and (orientation: landscape) {
      body:not(.embed) .slide:is(.gust, .cr-bib-auto) { padding-bottom: 256px; }
    }
    .gust :is(h1,h2,p) { color: inherit; margin: 0; text-transform: none; }
    .gust h2 { font-size: 65px; line-height: 1; letter-spacing: -.057em; }
    .gust h2 + .lead { margin-top: 16px; }
    .gust .tag,.gust .source { color: var(--foam); font: 700 19px/1.25 ui-monospace, monospace; letter-spacing: .1em; }
    .gust .source { color: var(--mist); border-top: 1px solid var(--rule); padding-top: 12px; letter-spacing: .025em; }
    .gust .lead { color: var(--mist); font-size: 28px; }
    .gust .art { position: relative; min-height: 0; min-width: 0; }
    .gust .art > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .gust > .cr-bib-footer { position: static; max-width: none; }
    .slide.gust-cover { grid-template: minmax(0, 1fr) auto / 1fr 1.15fr; align-items: center; }
    .gust-cover > .art { align-self: stretch; }
    .gust-cover > .cr-bib-footer { grid-column: 1 / -1; }
    .gust-cover > .copy { display: grid; gap: 41px; }
    .gust-cover h1 { font-size: 123px; line-height: .88; letter-spacing: -.077em; }
    .gust-cover .lead { font-size: 34px; max-width: 25ch; }
    .gust-cover .source { margin-top: 18px; }
    .gust svg text { fill: var(--paper); font: 650 27px system-ui, sans-serif; }
    .gust svg .label { font: 700 21px ui-monospace, monospace; letter-spacing: .015em; }
    .gust svg .axis-label { font: 600 19px ui-monospace, monospace; }
    .gust svg .value { font: 780 52px system-ui, sans-serif; letter-spacing: -.055em; }
    .gust svg .big { font: 800 77px system-ui, sans-serif; letter-spacing: -.07em; }
    .gust svg .mist { fill: var(--mist); }
    .gust svg .lime { fill: var(--lime); }
    .gust svg .foam { fill: var(--foam); }
    .gust svg .pink { fill: var(--pink); }
    .gust svg .ink { fill: var(--ocean); }
    .gust svg .deep { fill: var(--deep); }
    .gust svg .shelf { fill: var(--shelf); }
    .gust svg .rule { fill: none; stroke: var(--rule); stroke-width: 2; }
    .gust svg :is(.wind,.steady,.caution) {
      fill: none; stroke: var(--lime); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round;
    }
    .gust svg .steady { stroke: var(--foam); }
    .gust svg .caution { stroke: var(--pink); }
    .gust svg .dash { stroke-dasharray: 9 10; }
    .gust svg .draw { stroke-dasharray: 1; animation: gust-ink .8s ease-out both paused; }
    .gust .reveal { animation: gust-lift .6s cubic-bezier(.2,.65,.25,1) both paused; }
    .gust .show[aria-hidden="true"] { visibility: hidden; }
    .gust .show[aria-hidden="true"], .gust .show[aria-hidden="true"] :is(.draw,.reveal) { animation: none; }
    .gust .bar { --cr-tween: transform .48s cubic-bezier(.2,.65,.25,1); }
    .gust svg .histogram { fill: var(--foam); }
    .gust[data-step="1"] svg .histogram { fill: var(--lime); }
    .gust .grow { transform-box: fill-box; transform-origin: left center; animation: gust-grow .65s ease-out both paused; }
    .gust .show[aria-hidden="true"] .grow { animation: none; }
    .gust svg .delta { font-size: 40px; }
    .gust .rotate-flow { transform-origin: 717px 248px; --cr-tween: transform .55s ease; }
    .gust .rotate-flow path { stroke-width: 9; --cr-tween: stroke-width .55s ease; }
    .gust:is([data-step="1"],[data-step="2"]) .rotate-flow { transform: rotate(180deg); }
    .gust[data-step="2"] .rotate-flow path { stroke-width: 21; }
    .gust .lab { display: grid; grid-template-rows: minmax(0,1fr) auto; min-height: 0; }
    .gust .lever { display: grid; grid-template-columns: auto minmax(180px, 1fr) auto; gap: 20px; align-items: center;
      padding: 14px 22px; background: var(--deep); border: 1px solid var(--rule); border-radius: 12px; }
    .gust .lever label { font-size: 23px; font-weight: 700; }
    .gust .lever input { margin: 0; width: 100%; accent-color: var(--lime); cursor: ew-resize; }
    .gust .lever button { border: 1px solid var(--foam); background: transparent; color: var(--paper);
      border-radius: 7px; padding: 6px 15px; font: inherit; font-size: 21px; cursor: pointer; }
    .gust .lever :focus-visible { outline: 3px solid var(--lime); outline-offset: 4px; }
    .gust .sr-only { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
    @keyframes gust-ink { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes gust-lift { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes gust-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    .gust.cr-still :is(.draw,.reveal,.bar,.grow,.rotate-flow,.rotate-flow path) { animation: none; --cr-tween: none; }
    /* Spread panels that aren't playing show finished ink; opening a panel replays its entry. */
    .gust[data-cr-reframe]:not(.active, .leaving) :is(.draw,.reveal,.grow) { animation-delay: -60s; }
    @media (prefers-reduced-motion: reduce) {
      .gust :is(.draw,.reveal,.bar,.grow,.rotate-flow,.rotate-flow path) { animation: none; --cr-tween: none; }
    }
  `;
  const kit = ({ h, s, stepper, preview }) => {
    const text = (x, y, value, cls = "", anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, value);
    const label = (x, y, value, cls = "", anchor = "start") => text(x, y, value, `label ${cls}`, anchor);
    const rect = (x, y, width, height, cls, rx = 0, attrs = {}) =>
      s("rect", { x, y, width, height, rx, class: cls, ...attrs });
    const line = (d, cls = "rule", attrs = {}) => s("path", { d, class: cls, ...attrs });
    const dot = (cx, cy, r, cls) => s("circle", { cx, cy, r, class: cls });
    const plotMark = { "data-cr-chart-mark": "" };
    const trace = (d, cls = "wind") => line(d, `${cls} draw`, { pathLength: 1, ...plotMark });
    const art = (description, children, viewBox = "0 0 1440 540") =>
      s("svg", { viewBox, role: "img", "aria-label": description, focusable: "false" }, children);
    const frameArt = graphic => h("div", { class: "art" }, graphic);
    const plot = (id, children) => s("g", { "data-cr-chart": id }, children);
    const reveal = (from, children, to) => s("g", {
      class: "show reveal", "data-from": from, "data-to": to, "aria-hidden": "true", ...plotMark,
    }, children);
    const graph = ({ left, top, width, height, xmax, ymax, xticks, yticks }) => {
      const x = value => left + width * value / xmax;
      const y = value => top + height * (1 - value / ymax);
      const axes = [
        ...yticks.flatMap(value => [line(`M${left} ${y(value)}h${width}`), text(left - 17, y(value) + 6, String(value), "axis-label mist", "end")]),
        ...xticks.map(value => text(x(value), y(0) + 27, String(value), "axis-label mist", "middle")),
      ];
      const curve = (fn, start = 0, end = xmax) => Array.from({ length: 61 }, (_, i) => {
        const u = start + (end - start) * i / 60;
        return `${i ? "L" : "M"}${x(u).toFixed(2)} ${y(fn(u)).toFixed(2)}`;
      }).join("");
      return { x, y, axes, curve };
    };
    // `focus` frames part of the visual in spatial panels; pass `preview: false` to annotate it yourself.
    const slide = ({ tag, title, lead, visual, controls, source, steps = [], onStep, focus, preview: framed = true }) => {
      if (framed) preview(visual, "visual", undefined, focus);
      const frame = frameArt(visual);
      const el = h("section", { class: "slide gust" },
        h("p", { class: "tag" }, tag), h("div", {}, preview(h("h2", {}, title), "title"), h("p", { class: "lead" }, lead)),
        controls ? h("div", { class: "lab" }, frame, controls) : frame, h("p", { class: "source" }, source));
      const layers = [...el.querySelectorAll(".show")];
      const ct = stepper(steps.length, {
        el, describe: steps,
        onStep(n, count, info) {
          layers.forEach(layer => layer.setAttribute("aria-hidden",
            String(n < +layer.dataset.from || (layer.dataset.to !== undefined && n > +layer.dataset.to))));
          onStep?.(n, count, info);
        },
      });
      return { el, enter: ct.enter, onNext: ct.onNext, onPrev: ct.onPrev, still: ct.still, steps: ct.steps, stepNav: steps.length > 0 };
    };
    return { h, s, text, label, rect, line, dot, trace, art, frameArt, plot, reveal, graph, slide, plotMark, sea };
  };
  const sea = {
    mean: { instrument: "drone", notes: [57], gain: .032 },
    breeze: { instrument: "air", cutoff: 640, gain: .012 },
  };
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack: {
    // Equal spans, unequal arcs: the gust climbs a sixth, the lull falls a third.
    seed: 1992, bpm: 70, key: "D", scale: "dorian",
    motifs: {
      spells: { degrees: [null, 9, 1, 9, 1] },
      swell: { degrees: [8, null, 13, 12, null, 10, 8, null, 6, 7, null, 8] },
      ebb: { degrees: [8, null, 6, 7, null, 8, 10, null, 12, 10, null, 8] },
      spray: { degrees: [8, null, 13, 12, 14, null, 13, 12, null, 10, 9, null] },
      current: { degrees: [1, null, null, 5, null, 6, 1, null, null, 5, null, 4] },
    },
  } });
  window.CracktroDeck.create({
    frameAnimations: true,
    width: 1600, height: 900, scheme: "dark", animationLoops: 1,
    captions: window.CracktroCaptions, css, kit, sound,
  });
})();
