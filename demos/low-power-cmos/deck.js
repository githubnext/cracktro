(() => {
  "use strict";
  const css = `
    .slide.cmos {
      --board: #0c1522; --panel: #152537; --rule: #365169;
      --paper: #eef4ed; --muted: #a9bfd0; --mint: #78f3b3; --amber: #ffba78; --sky: #80dffa; --pink: #ff9aab;
      display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto;
      gap: 18px; padding: 45px 72px 118px; background: var(--board); color: var(--paper);
      font: 27px/1.26 system-ui, sans-serif;
    }
    .cmos h1, .cmos h2 { color: inherit; margin: 0; text-transform: none; letter-spacing: -.052em; line-height: 1.02; }
    .cmos h1 { font-size: 92px; letter-spacing: -.042em; }
    .cmos h2 { font-size: 64px; }
    .cmos p { margin: 0; }
    .cmos .kicker, .cmos .source {
      color: var(--mint); font: 650 19px/1.3 ui-monospace, monospace; letter-spacing: .12em;
    }
    .cmos .heading { display: grid; gap: 10px; }
    .cmos-cover .heading { gap: 20px; }
    .cmos .lead { color: var(--muted); font-size: 29px; }
    .cmos .source { color: var(--muted); border-top: 1px solid var(--rule); padding-top: 10px; letter-spacing: .025em; }
    .cmos .art { position: relative; min-height: 0; min-width: 0; }
    .cmos .art > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .cmos > .cr-bib-footer { position: static; max-width: none; }
    .cmos svg text { fill: var(--paper); font: 650 30px system-ui, sans-serif; }
    .cmos svg .label { font: 700 22px ui-monospace, monospace; letter-spacing: .035em; }
    .cmos svg .small { font: 600 21px system-ui, sans-serif; }
    .cmos svg .value { font: 780 52px system-ui, sans-serif; letter-spacing: -.045em; }
    .cmos svg .big { font: 800 78px system-ui, sans-serif; letter-spacing: -.06em; }
    .cmos svg .panel { fill: var(--panel); }
    .cmos svg .muted { fill: var(--muted); }
    .cmos svg .ink { fill: var(--board); }
    .cmos svg .mint { fill: var(--mint); }
    .cmos svg .amber { fill: var(--amber); }
    .cmos svg .sky { fill: var(--sky); }
    .cmos svg .pink { fill: var(--pink); }
    .cmos svg :is(.rule,.rail,.pulse) { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .cmos svg .rule { stroke: var(--rule); stroke-width: 2; }
    .cmos svg .rail { stroke: var(--rule); stroke-width: 6; }
    .cmos svg .pulse { stroke: var(--mint); stroke-width: 8; }
    .cmos svg .pulse.amber { stroke: var(--amber); }
    .cmos svg .pulse.sky { stroke: var(--sky); }
    .cmos svg .pulse.pink { stroke: var(--pink); }
    .cmos .lab { display: grid; grid-template-rows: minmax(0,1fr) auto; gap: 4px; min-height: 0; }
    .cmos .controls {
      display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px;
      padding: 10px 20px; background: var(--panel); border: 1px solid var(--rule); border-radius: 12px;
      font-size: 22px;
    }
    .cmos .controls input[type="range"] { flex: 1; min-width: 170px; accent-color: var(--mint); }
    .cmos .controls button {
      cursor: pointer; border: 1px solid var(--mint); border-radius: 6px; background: var(--board);
      color: var(--paper); padding: 7px 14px; font: inherit;
    }
    .cmos .controls :focus-visible { outline: 3px solid var(--mint); outline-offset: 3px; }
    .cmos .sr-only {
      position: absolute; clip-path: inset(50%); height: 1px; width: 1px; overflow: hidden; white-space: nowrap;
    }
    .cmos .show[aria-hidden="true"] { visibility: hidden; }
    .cmos .draw { stroke-dasharray: 1; animation: cmos-trace .74s cubic-bezier(.25,.55,.3,1) both paused; }
    .cmos .reveal { animation: cmos-arrive .42s ease-out both paused; }
    .cmos .grow { transform-box: fill-box; transform-origin: left center; animation: cmos-width .55s ease-out both paused; }
    .cmos .show[aria-hidden="true"], .cmos .show[aria-hidden="true"] :is(.draw,.reveal,.grow) { animation: none; }
    @keyframes cmos-trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes cmos-arrive { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes cmos-width { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    .cmos.cr-still :is(.draw,.reveal,.grow), .motion-off .cmos :is(.draw,.reveal,.grow),
    .cmos[data-cr-frame]:not(.active) :is(.draw,.reveal,.grow) {
      animation: none; --cr-tween: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .cmos :is(.draw,.reveal,.grow) { animation: none; --cr-tween: none; }
    }
    @media (max-width: 640px) and (orientation: landscape) {
      body:not(.embed) .slide.cmos { padding-bottom: 235px; }
    }
  `;

  const kit = ({ h, s, stepper, preview }) => {
    const text = (x, y, value, cls = "", anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, value);
    const label = (x, y, value, cls = "", anchor = "start") => text(x, y, value, `label ${cls}`, anchor);
    const rect = (x, y, width, height, cls, rx = 0, attrs = {}) =>
      s("rect", { x, y, width, height, rx, class: cls, ...attrs });
    const line = (d, cls = "rule", attrs = {}) => s("path", { d, class: cls, ...attrs });
    const dot = (cx, cy, r, cls, attrs = {}) => s("circle", { cx, cy, r, class: cls, ...attrs });
    const art = (description, children, viewBox = "0 0 1440 470") =>
      s("svg", { viewBox, role: "img", "aria-label": description, focusable: "false" }, children);
    const reveal = (from, children, to) => s("g", {
      class: "show reveal", "data-from": from, "data-to": to, "aria-hidden": "true",
    }, children);
    const plot = (id, children) => s("g", { "data-cr-chart": id }, children);
    const plotMark = { "data-cr-chart-mark": "" };

    // `focus` crops the spread thumbnail to the subject; the live slide stays whole.
    const frame = ({ kicker, title, lead, visual, focus, controls, source, steps = [], onStep, cover }) => {
      preview(visual, "visual", undefined, focus);
      const picture = h("div", { class: "art" }, visual);
      const controlRow = controls ? h("div", { class: "controls" }, controls) : null;
      for (const event of ["touchstart", "touchmove", "touchend"]) {
        controlRow?.addEventListener(event, e => e.stopPropagation(), { passive: true });
      }
      const el = h("section", { class: cover ? "slide cmos cmos-cover" : "slide cmos" },
        h("div", { class: "heading" }, h("p", { class: "kicker" }, kicker),
          preview(h(cover ? "h1" : "h2", {}, title), "title"), h("p", { class: "lead" }, lead)),
        controlRow ? h("div", { class: "lab" }, picture, controlRow) : picture,
        h("p", { class: "source" }, source));
      const layers = [...el.querySelectorAll(".show")];
      const ct = stepper(steps.length, {
        el, describe: steps,
        onStep(n, count, info) {
          layers.forEach(layer => layer.setAttribute("aria-hidden", String(
            n < Number(layer.dataset.from) || (layer.dataset.to !== undefined && n > Number(layer.dataset.to)),
          )));
          onStep?.(n, count, info);
        },
      });
      return {
        el, enter: ct.enter, onNext: ct.onNext, onPrev: ct.onPrev,
        still: ct.still, steps: ct.steps, stepNav: steps.length > 0,
      };
    };
    return { h, s, frame, art, text, label, rect, line, dot, reveal, plot, plotMark };
  };

  const sound = window.CracktroDeck.synth({ muted: true, soundtrack: {
    // Clock gating: paired edges break into longer rests over a steady divided clock.
    seed: 1992, bpm: 124, key: "D", scale: "dorian",
    motifs: {
      call: { degrees: [8, 5, null, 8, 5, null, 10, 9, null, null, 8, 5, null, null, 6, null] },
      answer: { degrees: [6, 9, null, 6, 9, null, 12, 10, null, null, 9, 6, null, 5, null, null] },
      turn: { degrees: [10, 8, null, 9, 7, null, 8, 6, null, 5, null, null, 3, null, 5, 7] },
      bass: { degrees: [1, null, 1, null, null, 5, null, 3] },
    },
    layers: {
      lead: { instrument: "chip", motif: ["call", "answer", "call", "turn"], everyBars: 2, beats: .5, gain: .042 },
      rhythm: { instrument: "bass", motif: "bass", everyBars: 1, beats: .5, transpose: -12, gain: .04 },
      kick: { instrument: "kick", everyBars: 1, gain: .022 },
    },
  } });
  window.CracktroDeck.create({
    frameAnimations: true,
    graphFor({ id }) {
      if (id === "routes" || id === "silicon-receipt")
        return { soundtrack: { relay: { instrument: "mechanical", everyBars: .25, gain: .014 } } };
    },
    width: 1600, height: 900, scheme: "dark", animationLoops: 1,
    // Two slides add soundtrack layers in graphFor, so build every slide at startup.
    presentation: { preview: false },
    solo: { "The question": "The question", "The design rule": "The design rule" },
    last: "finale", captions: window.CracktroCaptions, css, kit, sound,
  });
})();
