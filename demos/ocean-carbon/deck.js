(() => {
  "use strict";
  const css = `
    .slide.ocean {
      --mint: #90f0c4; --cyan: #9ad6f5; --amber: #ffb57d; --fog: #b7d1d6;
      --ink: #071724; --plate: #102c3d; --rule: #365769; --paper: #effbf8;
      display: grid; grid-template-rows: auto auto minmax(0,1fr) auto;
      gap: 15px; padding: 38px 80px 108px; color: var(--paper);
      background: radial-gradient(ellipse at 86% 20%, #123244 0%, var(--ink) 64%);
      font: 27px/1.26 system-ui, sans-serif;
    }
    .slide.ocean > :is(header,p) { margin: 0; }
    .ocean :is(h1,h2,.lead) { margin: 0; color: var(--paper); text-transform: none; }
    .ocean :is(h1,h2) { font: 820 65px/1.04 system-ui, sans-serif; letter-spacing: -.06em; }
    .ocean.cover h1 { font-size: 105px; }
    .ocean .lead { color: var(--fog); margin-top: 10px; }
    .ocean :is(.tag,.source) {
      font: 650 19px/1.3 ui-monospace, monospace; letter-spacing: .065em; color: var(--cyan);
    }
    .ocean .source { color: var(--fog); border-top: 1px solid var(--rule); padding-top: 12px; }
    .ocean .body { display: grid; grid-template-rows: minmax(0,1fr) auto; min-height: 0; gap: 12px; }
    .ocean .art { position: relative; min-height: 0; min-width: 0; }
    .ocean .art > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .ocean svg text { fill: var(--paper); font: 660 27px system-ui, sans-serif; }
    .ocean svg .label { font: 660 21px ui-monospace, monospace; }
    .ocean svg .number { font: 790 79px system-ui, sans-serif; letter-spacing: -.055em; }
    .ocean svg .big { font: 780 51px system-ui, sans-serif; letter-spacing: -.035em; }
    .ocean :is(.mint,.cyan,.amber,.fog,.ink,.plate) { color: inherit; }
    .ocean svg .mint { fill: var(--mint); }
    .ocean svg .cyan { fill: var(--cyan); }
    .ocean svg .amber { fill: var(--amber); }
    .ocean svg .fog { fill: var(--fog); }
    .ocean svg .ink { fill: var(--ink); }
    .ocean svg .plate { fill: var(--plate); }
    .ocean svg .rule { fill: none; stroke: var(--rule); stroke-width: 2; }
    .ocean svg .trajectory { fill: none; stroke: var(--cyan); stroke-width: 9; stroke-linecap: round; }
    .ocean svg .trajectory.mint { stroke: var(--mint); fill: none; }
    .ocean svg .trajectory.amber { stroke: var(--amber); fill: none; }
    .ocean svg .trajectory.fog { stroke: var(--fog); fill: none; }
    .ocean svg .show[aria-hidden="true"] { visibility: hidden; }
    .ocean svg .show[aria-hidden="true"], .ocean svg .show[aria-hidden="true"] :is(.trajectory,.scene-reveal) { animation: none; }
    .ocean svg .trajectory { stroke-dasharray: 1; animation: current-trace .65s ease-out both paused; }
    .ocean svg .scene-reveal { animation: ledger-reveal .38s ease-out both paused; }
    @keyframes current-trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes ledger-reveal { from { opacity: 0; } to { opacity: 1; } }
    .ocean.cr-still :is(.trajectory,.scene-reveal), html.motion-off .ocean :is(.trajectory,.scene-reveal) { animation: none; }
    .ocean button { font: 650 24px system-ui, sans-serif; color: var(--paper); background: var(--plate); border: 2px solid var(--rule); border-radius: 12px; padding: 8px 18px; cursor: pointer; }
    .ocean button[aria-pressed="true"] { background: var(--mint); color: var(--ink); border-color: var(--mint); }
    .ocean button:focus-visible { outline: 3px solid var(--cyan); outline-offset: 4px; }
    @media (prefers-reduced-motion: reduce) {
      .ocean :is(.trajectory,.scene-reveal) { animation: none; }
    }
    @media (max-width: 640px) and (orientation: landscape) {
      body:not(.embed) .slide.ocean { padding-bottom: 235px; }
    }
  `;

  const kit = ({ h, hbib, s, stepper, sound, preview }) => {
    const text = (x, y, value, cls = "", anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, value);
    const label = (x, y, value, cls = "", anchor = "start") => text(x, y, value, `label ${cls}`, anchor);
    const rect = (x, y, width, height, cls = "", rx = 0, attrs = {}) =>
      s("rect", { x, y, width, height, rx, class: cls, ...attrs });
    const dot = (cx, cy, r, cls = "") => s("circle", { cx, cy, r, class: cls });
    const line = (d, cls = "rule", attrs = {}) => s("path", { d, class: cls, ...attrs });
    const flow = (d, cls = "cyan") => line(d, `trajectory ${cls}`, { pathLength: 1 });
    const art = (description, children, viewBox = "0 0 1400 470") =>
      s("svg", { viewBox, role: "img", "aria-label": description, focusable: "false" }, children);
    const reveal = (from, children, to) => s("g", {
      class: "show scene-reveal", "data-from": from, "data-to": to, "aria-hidden": "true",
    }, children);
    const frame = ({ id, tag, title, lead, graphic, controls, source, steps = [], onStep, group, cover = false }) => {
      const el = h("section", { class: `slide ocean${cover ? " cover" : ""}`, "data-slide-id": id },
        h("p", { class: "tag" }, tag),
        h("header", {}, preview(h(cover ? "h1" : "h2", {}, title), "title"), h("p", { class: "lead" }, lead)),
        h("div", { class: "body" }, h("div", { class: "art" }, preview(graphic, "visual")), controls),
        h("p", { class: "source" }, hbib("duarte-2010", "Duarte 2010"), " · ", source));
      const layers = [...el.querySelectorAll(".show")];
      const state = stepper(steps.length, {
        el,
        describe: steps,
        onStep(n) {
          for (const layer of layers) {
            const hidden = n < Number(layer.dataset.from) ||
              (layer.dataset.to !== undefined && n > Number(layer.dataset.to));
            layer.setAttribute("aria-hidden", String(hidden));
          }
          onStep?.(n);
        },
      });
      const slide = { el, ...state, stepNav: steps.length > 0 };
      return Object.assign(slide, { group });
    };
    return { h, s, sound, text, label, rect, dot, line, flow, art, reveal, frame };
  };
  const soundtrack = {
    // The surface leap returns as a slow descent over a 3+3+2 undercurrent.
    seed: 2010, bpm: 78, key: "D", scale: "dorian",
    motifs: {
      rise: { degrees: [5, null, 10, 9, null, 8, 6, null] },
      drift: { degrees: [5, null, 10, 12, null, 10, 9, 8] },
      sink: { degrees: [8, 7, 6, null, 5, null, 3, 4] },
      tide: { degrees: [1, null, null, 5, null, null, 7, null] },
    },
    layers: {
      lead: { instrument: "bloom", motif: ["rise", "drift", "rise", "sink"], everyBars: 2, gain: .075, cutoff: 1050 },
      bass: { instrument: "bass", motif: "tide", beats: .5, transpose: -12, gain: .029 },
      pulse: { instrument: "kick", everyBars: 2, gain: .016 },
    },
  };
  const sounds = { sample: { always: true, gap: .12, events: [
    { voice: "osc", type: "sine", hz: 372, to: 558, dur: .1, vol: .043, dry: true },
  ] } };
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack, sounds });
  window.CracktroDeck.create({
    frameAnimations: true,
    width: 1600, height: 900, scheme: "dark", animationLoops: 1,
    captions: window.CracktroCaptions, css, kit, sound,
  });
})();
