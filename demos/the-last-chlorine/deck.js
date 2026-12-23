(() => {
  const { create, synth } = window.CracktroDeck;
  const css = `
    .slide.lc {
      --lc-deep: #071c26;
      --lc-ink: #edfdf7;
      --lc-muted: #a4c5c6;
      --lc-line: #3b6269;
      --lc-cyan: #72ebd1;
      --lc-amber: #ffbf78;
      --lc-mono: ui-monospace, Menlo, monospace;
      box-sizing: border-box;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto auto;
      gap: 15px;
      padding: 66px 100px 75px;
      color: var(--lc-ink);
      background: radial-gradient(ellipse at 75% 65%, #103943 0, var(--lc-deep) 46%, #07151c 87%);
      font: 400 30px/1.26 system-ui, sans-serif;
    }
    .lc :is(h1, h2, h3, p) { margin: 0; color: inherit; }
    .lc .lc-header { display: grid; gap: 8px; align-content: start; }
    .lc .lc-kicker { color: var(--lc-cyan); font: 650 22px/1.2 var(--lc-mono); letter-spacing: .12em; text-transform: uppercase; }
    .lc .lc-header h1 { font: 800 106px/.99 system-ui, sans-serif; letter-spacing: -.075em; text-transform: none; }
    .lc .lc-header h2 { font: 750 70px/1.04 system-ui, sans-serif; letter-spacing: -.05em; text-transform: none; }
    .lc .lc-lead { max-width: 1500px; color: var(--lc-muted); font-size: 30px; }
    .lc .lc-stage { min-width: 0; min-height: 0; display: grid; align-items: center; }
    .lc .lc-stage > svg { width: 100%; max-height: 100%; display: block; }
    .lc .lc-readout { min-height: 2.45em; align-content: center; font-weight: 580; }
    .lc .lc-line-in { animation: lc-line-in 340ms steps(14, end) both; }
    @keyframes lc-line-in { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
    .lc .lc-footer { border-top: 2px solid var(--lc-line); padding: 11px 290px 0 0; color: var(--lc-muted); font: 550 20px/1.3 var(--lc-mono); }
    .lc .lc-footer a { color: var(--lc-cyan); text-underline-offset: .24em; }
    .lc button:not(.cr-evb) { color: var(--lc-ink); background: #103640; border: 2px solid var(--lc-line); padding: 10px 24px; border-radius: 7px; cursor: pointer; font: 650 23px/1.2 var(--lc-mono); }
    .lc button[aria-pressed="true"] { border-color: var(--lc-cyan); }
    .lc :is(a, button):focus-visible { outline: 4px solid var(--lc-amber); outline-offset: 4px; }
    .lc.cr-still *, .motion-off .lc * { animation-duration: 0s !important; transition-duration: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .lc * { animation-duration: 0s !important; transition-duration: 0s !important; } }
  `;

  const theme = {
    base: [7, 24, 32], pal: ["#071c26", "#103943", "#16434a", "#1a4f54"], grid: [0, 0, 0, 0, 0], glow: 0,
    accent: ["#72ebd1", "#ffbf78", "#a4c5c6", "#edfdf7"], ang: 0, cell: 52, prog: [0],
  };
  // "Lock Water": a rising minor-sixth call, a stepwise reply, and a short low turnaround.
  const sound = synth({
    muted: true,
    whoosh: false,
    soundtrack: {
      seed: 1989, bpm: 94, key: "D", scale: "dorian",
      motifs: {
        gate: { degrees: [5, null, null, 10, 9, null, 8, null, 4, null, 5, null, null, 6, 5, null] },
        water: { degrees: [5, null, 8, null, 9, 10, null, 12, 10, null, 9, null, 8, null, 5, null] },
        return: { degrees: [8, null, 7, 6, null, 5, null, 4, 3, null, 4, null, null, 3, 4, null] },
        pump: { degrees: [1, null, null, 5, null, null, 1, null, 4, null, null, 4, null, 5, null, null] },
      },
      layers: {
        lead: { instrument: "pluck", motif: ["gate", "water", "gate", "return"], beats: .5, everyBars: 2, gain: .055, cutoff: 1600 },
        bass: { instrument: "bass", motif: "pump", beats: .5, everyBars: 2, transpose: -12, gain: .04, cutoff: 520 },
      },
      bands: {
        route: { click: { instrument: "mechanical", everyBars: .5, gain: .014 } },
        tracing: { echo: { instrument: "glass", notes: [74, 81], everyBars: 4, gain: .025 } },
        limits: { undertow: { instrument: "pad", notes: [50, 57], gain: .023, cutoff: 630 } },
      },
    },
  });

  create({
    width: 1920, height: 1080, scheme: "dark", autoStep: false, css, sound,
    themes: { intro: theme, route: theme, tracing: theme, limits: theme, finale: theme },
    solo: { intro: "Opening", route: "Reaction pathway", tracing: "Tracer evidence", limits: "Perturbations", finale: "Takeaway" },
    last: "finale",
    captions: window.CracktroCaptions,
    kit: ({ h }) => ({
      lcFrame({ kicker, title, lead, visual, readout, source, heading = "h2" }) {
        return h("section", { class: "slide lc" },
          h("header", { class: "lc-header" },
            h("p", { class: "lc-kicker kicker" }, kicker), h(heading, {}, title),
            lead ? h("p", { class: "lc-lead" }, lead) : null),
          h("div", { class: "lc-stage" }, visual),
          readout ?? h("div", { "aria-hidden": "true" }),
          h("footer", { class: "lc-footer" },
            h("a", { href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC203047/", "data-bibliography-refs": "freedman-gossett-1989" }, "Freedman & Gossett, 1989"),
            ` · ${source}`));
      },
      lcReadout() {
        const el = h("div", { class: "lc-readout" });
        return {
          el,
          set(text, animate = false) {
            el.replaceChildren(h("p", { class: animate ? "lc-line-in" : "" }, text));
          },
        };
      },
    }),
  });
})();
