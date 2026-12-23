// Organizational Path Dependence: shared look, bands and slide frame.
(() => {
  const TITLE = "Organizational Path Dependence";
  const css = `
    .slide.pd {
      --pd-bg: #0c1220; --pd-panel: #172036; --pd-panel-2: #1f2a45; --pd-ink: #f6f1e7; --pd-muted: #aeb8cf;
      --pd-option: #63e0d0; --pd-path: #ffb547; --pd-lock: #ff7a5c; --pd-blue: #6fa8ff; --pd-imprint: #8d86b8;
      --pd-rule: #34405e;
      display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto; gap: 14px;
      box-sizing: border-box; padding: 60px 120px 96px; background: var(--pd-bg); color: var(--pd-ink);
      font: 400 32px/1.28 var(--sans);
    }
    .slide.pd h1, .slide.pd h2 { margin: 0; color: inherit; font: 800 74px/1 var(--display); letter-spacing: -.045em; text-transform: none; }
    .slide.pd h1 { font-size: 120px; }
    .slide.pd p { margin: 0; }
    .pd-kicker, .pd-foot, .pd-mono { font: 650 23px/1.25 var(--mono); letter-spacing: .04em; }
    .pd-kicker { color: var(--pd-path); text-transform: uppercase; }
    .pd-lead { color: var(--pd-muted); max-width: 66ch; }
    .pd-foot { border-top: 2px solid var(--pd-rule); color: var(--pd-muted); padding-top: 12px; }
    .pd-stage { min-width: 0; min-height: 0; position: relative; }
    .pd-stage > svg { display: block; width: 100%; height: 100%; }
    .pd svg text { font-family: var(--sans); }
    .pd svg .pd-mono { font-family: var(--mono); }
    .pd a { color: var(--pd-option); text-underline-offset: .15em; }
    .pd :is(a, button, input, select):focus-visible { outline: 4px solid var(--pd-path); outline-offset: 5px; }
    .pd button { font: 650 22px/1 var(--mono); color: var(--pd-ink); background: var(--pd-panel-2);
      border: 2px solid var(--pd-rule); border-radius: 10px; padding: 12px 18px; cursor: pointer; }
    .pd button[aria-pressed="true"] { border-color: var(--pd-path); color: var(--pd-path); }
    .pd input[type="range"] { accent-color: var(--pd-path); }
    .pd-synthetic { display: inline-block; background: var(--pd-path); color: var(--pd-bg); font: 750 20px/1 var(--mono);
      letter-spacing: .06em; padding: 8px 12px; border-radius: 6px; }
    html.motion-off .pd *, .pd.cr-still * { animation-duration: 0s !important; transition-duration: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .pd * { animation-duration: 0s !important; transition-duration: 0s !important; } }
  `;
  const theme = {
    base: [12, 18, 32], pal: ["#111a2e", "#16203a", "#1a1f38", "#0c1220"],
    grid: [174, 184, 207, .024, .08], accent: ["#ffb547", "#63e0d0", "#ff7a5c"], cell: 44, ang: 0, prog: [.03],
  };
  // One Strand: four scattered notes become simultaneous alternatives in the urn.
  // Cap each voice well before a monopoly; don't turn a lock-in into a crescendo.
  function oneStrand() {
    const strand = (practice, note, pan) => ({
      instrument: "pad", notes: [note], pan, cutoff: 720,
      bind: { gain: { source: `--share-${practice}`, input: [0, .55], range: [0, .022], smooth: .18 } },
    });
    return window.CracktroDeck.synth({ soundtrack: {
      seed: 2009, bpm: 72, key: "D", scale: "dorian",
      motifs: { choices: { degrees: [10, 5, 7, null, 1] } },
      slides: {
        title: {
          choices: { instrument: "glass", motif: "choices", beats: .75, everyBars: 12, gain: .028, cutoff: 920 },
        },
        "urn-lab": {
          A: strand("A", 50, -.4), B: strand("B", 57, .2), C: strand("C", 60, .4),
          D: strand("D", 65, -.2), E: strand("E", 67, 0),
        },
        "break-the-path": {
          opening: { instrument: "glass", notes: [50, 57, 60, 65], gain: .032, cutoff: 920, cue: { step: 5 } },
        },
      },
    } });
  }
  window.CracktroDeck.create({
    sound: new URLSearchParams(location.search).get("score") === "1" ? oneStrand() : undefined,
    scoreButton: true,
    scheme: "dark",
    width: 1920,
    height: 1080,
    css,
    autoStep: false,
    themes: { intro: theme, hook: theme, path: theme, loops: theme, escape: theme, finale: theme },
    last: "finale",
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      display: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
    kit: ({ h }) => ({
      TITLE,
      frame: (tag, title, lead, content, footer) => h("section", { class: "slide pd" },
        h("p", { class: "pd-kicker" }, tag), h("h2", {}, title), h("p", { class: "pd-lead" }, lead),
        h("div", { class: "pd-stage" }, content), h("div", { class: "pd-foot" }, footer)),
    }),
  });
})();
