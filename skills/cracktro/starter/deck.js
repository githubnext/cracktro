// Talk content for the cracktro runtime (runtime.js): shared styles, band themes, skins, sound, typography and the slide
// kit. Each slide lives in its own deck/<id>.js file, loaded by index.html before this one in slide order.
// Written once by the cracktro skill's scaffold.mjs, then yours: rerunning the scaffold refreshes runtime.js and the
// fonts only. This starter is a cracktro about cracktro: it teaches the controls and the skill, then gets replaced.
// Keep the slide list (Id, Summary, Keywords, Captions) in step with every slide added, moved or reworded.
(() => {
  const TITLE = "%TITLE%";
  const W = 1920,
    H = 1080;

  // ---------- styles ----------
  // Prefix: ct- (starter). Families come from TYPE as var(--sans), var(--display) and var(--mono); never hard-code one.
  const css = `
    .ct { --ac: #79c0ff; --ac2: #4493f8; color: #e6edf3; font: 400 32px/1.4 var(--sans); box-sizing: border-box;
      padding: 104px 140px 150px; display: grid; grid-template-rows: auto 1fr; gap: 44px; }
    .ct *, .ct *::before, .ct *::after { box-sizing: border-box; }
    .slide.active.ct-heading-loop .cr-head > .kicker {
      animation: none;
      opacity: var(--ct-rise, 0);
      transform: translateY(calc(.3em * (1 - var(--ct-rise, 0)))) scale(calc(.94 + .06 * var(--ct-rise, 0)));
      filter: blur(calc(6px * (1 - var(--ct-rise, 0))));
    }
    .ct.nav { --ac: #79c0ff; --ac2: #4493f8; }
    .ct.show { --ac: #e3b341; --ac2: #d29922; }
    .ct.build { --ac: #d2a8ff; --ac2: #ab7df8; }
    .ct.cite { --ac: #56d4dd; --ac2: #39c5cf; }
    .ct.cite .cr-lede { color: inherit; }
    .ct.features { --ac: #5fed83; --ac2: #0fbf3e; }
    .ct.home { --ac: #5fed83; --ac2: #0fbf3e; }
    .ct h2 { margin: 0; font: 700 84px/1.04 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct h2 em, .ct-acc { font-style: normal; color: var(--ac); }
    .ct-body { display: grid; gap: 28px; align-content: start; min-height: 0; }
    .ct-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
    .ct-cols.wide { grid-template-columns: 1.25fr 1fr; }
    .ct-row { display: grid; grid-template-columns: 330px 1fr; gap: 24px; align-items: center; padding: 12px 0; border-top: 1px solid #30363d; font-size: 28px; color: #c9d1d9; }
    .ct-row:first-of-type { border-top: 0; }
    .ct code, .ct-code { font-family: var(--mono); color: var(--ac); }
    .ct-code { margin: 0; padding: 24px 28px; border-radius: 18px; background: var(--surface); border: 1px solid #30363d; color: #c9d1d9;
      font-size: 24px; line-height: 1.5; white-space: pre; overflow: hidden; }
    .ct-code b { color: var(--ac); font-weight: 500; }
    .ct-code i { color: #8b949e; font-style: normal; }
    .ct-note { margin: 0; font: 400 26px/1.4 var(--sans); color: #9198a1; }
    .ct-note b { color: #e6edf3; font-weight: 600; }
    /* SVG diagram parts must stay aligned while the surrounding items lift. */
    .ct svg .cr-reveal-item { outline: none; transform: none; }

    /* title and finale */
    .ct-title { display: grid; grid-template-rows: auto; place-content: center; justify-items: center; text-align: center; gap: 28px; padding: 0 120px 120px; overflow: hidden; }
    .ct-title h1 { position: relative; max-width: 1600px; margin: 0; font: 800 124px/1.08 var(--display); color: #f0f6fc; --lg: #5fed83; }
    .ct-title .kicker { position: relative; color: #8cf2a6; }
    .ct-title p { position: relative; margin: 0; max-width: 1300px; font-size: 34px; color: #c9d1d9; }

    /* stacked tiers (Prompt the skill) */
    .ct-tiers { display: grid; gap: 18px; }
    .ct-tier { display: grid; grid-template-columns: 300px 1fr; gap: 28px; align-items: center; padding: 22px 30px; border-radius: 20px; background: var(--surface); border: 1px solid #30363d; }
    .ct-tier .ct-lbl { font: 500 21px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ac); }
    .ct-tier b { display: block; font: 700 32px/1.2 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; margin-top: 6px; letter-spacing: 0; text-transform: none; }
    .ct-chips { display: flex; flex-wrap: wrap; gap: 10px; }
    .ct-chips span { padding: 6px 14px; border-radius: 999px; border: 1px solid #3d444d; background: var(--surface); font: 400 22px/1.3 var(--mono); color: #c9d1d9; }
    .ct-chips span b { display: inline; font: inherit; color: var(--ac); margin: 0; }

    /* live status rows (Kiosk, captions and voice; Design a theme) */
    .ct-live { display: grid; grid-template-columns: 250px 1fr; gap: 10px 22px; font-size: 26px; }
    .ct-live dt { font: 500 21px/1.6 var(--mono); color: #8b949e; text-transform: uppercase; letter-spacing: .06em; }
    .ct-live dd { margin: 0; color: #e6edf3; }
    .ct-steps { display: grid; gap: 18px; counter-reset: ct; }
    .ct-steps > div { display: grid; grid-template-columns: 64px 1fr; gap: 22px; align-items: start; }
    .ct-steps > div::before { counter-increment: ct; content: counter(ct); display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%;
      border: 2px solid var(--ac); color: var(--ac); font: 700 28px/1 var(--mono); }
    .ct-steps p { margin: 0; font-size: 28px; color: #c9d1d9; }
    .ct-steps p:first-child { color: #f0f6fc; font-weight: 600; }
    .ct-steps .ct-code { margin-top: 10px; font-size: 22px; padding: 14px 20px; }
    /* Showcase: layered checks, animated hand-off, stepped loop and synthetic data story. */
    .ct-demo { min-height: 0; border: 1px solid #3fb95055; border-radius: 24px; background: var(--surface); overflow: hidden; }
    .ct-demo-label { color: #8cf2a6; font: 500 20px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    @keyframes ct-orbit-spin { to { transform: rotate(360deg); } }
    .ct-flow-board { padding: 26px 36px 30px; }
    .ct-flow-svg { display: block; width: 100%; height: 500px; }
    .ct-flow-svg .lane { fill: #151b23; stroke: #30363d; stroke-width: 2; }
    .ct-flow-svg .node { fill: #0d2118; stroke: #3fb950; stroke-width: 2; }
    .ct-flow-svg .wire { fill: none; stroke: #3fb95099; stroke-width: 3; }
    .ct-flow-svg .wire.peak { stroke: var(--ac); }
    .ct-flow-svg text { fill: #e6edf3; font: 600 26px var(--sans); }
    .ct-flow-svg .label { fill: #8cf2a6; font: 500 18px var(--mono); letter-spacing: 1px; }
    .ct-flow-svg .sub { fill: #9198a1; font: 400 19px var(--mono); }
    .ct-flow-svg .chip { fill: #0d1117; stroke: #3fb95099; stroke-width: 2; }
    .ct-flow-svg .chip-t { fill: #8cf2a6; font: 500 18px var(--mono); letter-spacing: 1px; }
    .ct-flow-svg .halo { fill: #5fed8322; stroke: var(--ac); stroke-width: 3; }
    .ct-flow-svg .who { fill: var(--ac); font: 600 18px var(--mono); letter-spacing: 1px; }
    .ct-flow-svg .decide { fill: #0f2f1c; stroke: var(--ac); stroke-width: 3; }
    .ct-flow-svg .decide.back { fill: #2a2110; stroke: #e3b341; }
    .ct-flow-svg .return { fill: none; stroke: #e3b341; stroke-width: 3; stroke-dasharray: 10 8; }
    .ct-flow-svg .return-t { fill: #e3b341; font: 500 19px var(--mono); }
    .ct-flow-svg .packet { fill: #bfffd1; opacity: 0; }
    .ct[data-step="1"] .ct-flow-svg .packet.out { animation: ct-packet-out 2.8s ease-in-out infinite; }
    .ct[data-step="2"] .ct-flow-svg .packet.in { animation: ct-packet-in 2.8s ease-in-out infinite; }
    .ct-flow-svg .packet:nth-child(3n+2) { animation-delay: -.9s; }
    .ct-flow-svg .packet:nth-child(3n) { animation-delay: -1.8s; }
    @keyframes ct-packet-out {
      0% { transform: translate(0, 0); opacity: 0; } 10% { opacity: 1; }
      25% { transform: translate(50px, 0); } 55% { transform: translate(50px, var(--dy)); }
      90% { transform: translate(110px, var(--dy)); opacity: 1; } 100% { transform: translate(110px, var(--dy)); opacity: 0; }
    }
    @keyframes ct-packet-in {
      0% { transform: translate(0, 0); opacity: 0; } 10% { opacity: 1; }
      25% { transform: translate(60px, 0); } 55% { transform: translate(60px, var(--dy)); }
      90% { transform: translate(196px, var(--dy)); opacity: 1; } 100% { transform: translate(196px, var(--dy)); opacity: 0; }
    }
    .ct-data-note { grid-column: 1 / -1; margin: 8px 0 0; color: #9198a1; font-size: 23px; }
    @keyframes ct-mark-enter { from { opacity: 0; } to { opacity: 1; } }
    @media (prefers-reduced-motion: no-preference) {
      .slide.active .ct-mark-enter { animation: ct-mark-enter 650ms ease-out var(--ct-delay, 0ms) backwards; }
    }
    @media (prefers-reduced-motion: reduce) {
      .ct-flow-svg .packet { animation: none; }
      .ct-vz-u, .ct-vz-l { transition: none; }
      .ct-flow-svg .packet { display: none; }
    }
  `;

  // ---------- slide kit ----------
  const entryLoop = (el, cues = {}) => {
    if (window.location?.protocol === "file:" || window.CracktroDeck.reducedMotion()) return;
    el.classList.add("ct-heading-loop");
    return { cues: { "ct-rise": { delay: 100, duration: 900, bezier: [.2, .9, .2, 1] }, ...cues } };
  };
  // Each slide lives in deck/<id>.js and calls CracktroDeck.slide({ id, css, build }); index.html loads those files
  // before this one, in slide order. build() receives the runtime services (h for HTML, s for SVG, reveal, keys, etc.)
  // plus what kit() returns: the shared helpers below and this deck's data.
  const kit = ({ h, s, reveal, keys }) => {
    const runDurations = [3, 4, 5, 5, 6, 7, 8, 14];
    const runTable = {
      type: "table",
      caption: "Illustrative workflow run durations",
      columns: ["Run", "Minutes"],
      rows: runDurations.map((minutes, i) => [i + 1, minutes]),
    };
    const row = (ks, text) => h("div", { class: "ct-row" }, keys(...ks), h("span", {}, text));
    const em = t => h("em", {}, t);
    const at = (n, el) => (el.setAttribute("data-step", String(n)), el);
    const dockIcon = (cls, ...shapes) => h("i", { class: cls }, s("svg", {
      viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    }, ...shapes));
    // reveal mirrors the step on the section (data-step) for slide CSS and calls onStep after every change.
    const steps = (el, n, options) => reveal(el, n, options);
    return { TITLE, W, H, SOUNDS, sound, THEME, BANDS, TOURS, SKINS, runDurations, runTable, row, em, at, steps, dockIcon, entryLoop,
      simLab: engineeringLab.kit({ h }, true), shaderPlate };
  };

  // ---------- sound: Shuttle with band transitions elsewhere (M to mute) ----------
  // Declarative: band music (THEME[*].music) and named in-slide sounds are lists of voice events; the runtime owns
  // the audio graph, mute, skin styling and the in-slide sound window. Fields: runtime.d.ts SynthDef and SynthEvent.
  const arp = (note, vol = 0.06) => [{ voice: "bell", note, every: 0.09, vol }];
  // Named in-slide sounds; the sound-is-data slide draws and lists these entries.
  const SOUNDS = {
    chime: [{ voice: "bell", note: 84, vol: 0.09 }],
    chord: [{ voice: "pad", note: [59, 62, 66], dur: 1.6, vol: 0.05 }],
    sweep: [{ voice: "osc", type: "triangle", hz: 220, to: 880, dur: 0.5, vol: 0.06, pan: 0.6 }],
  };
  // The #feature-graph tour: a ping as the camera lights each path node, a rising chime when it settles on a stop.
  const TOUR_SOUNDS = {
    tourNode: { events: [{ voice: "bell", note: 88, dur: 0.5, vol: 0.035 }], gap: 0.08 },
    tourStop: [{ voice: "bell", note: [79, 86], every: 0.07, vol: 0.055 }],
  };
  const music = {
    intro: "%INTRO_MUSIC%",
    features: [...arp([60, 67, 72, 76], 0.045), { voice: "pad", note: [48, 55, 60, 67], dur: 2.2, vol: 0.025 }],
    move: arp([62, 65, 69, 74]),
    show: arp([57, 60, 64, 69]),
    build: arp([59, 62, 66, 71]),
    finale: [...arp([60, 64, 67, 76], 0.07), { voice: "pad", note: [48, 55, 64, 72], dur: 3, vol: 0.035 }],
  };
  // Shuttle: the loom's phase marker and outer voices read the same form track.
  // Sphere (0) and galaxy (2) each leave just the common G at the knot (1).
  const solo = window.location?.search && new URLSearchParams(window.location.search).get("score") === "1";
  const soundtrack = {
    seed: 544, key: "C", bpm: 120,
    motifs: {
      out: { degrees: [8, null, 12, 16, null, 15, 12, 13, null, 10, 9, 8] },
      back: { degrees: [16, 12, null, 8, 9, null, 10, 12, null, 9, 8] },
    },
    slides: {
      title: { thread: { instrument: "bloom", motif: ["out", "back"], beats: 1.5, everyBars: 5, gain: .08, cutoff: 1150 } },
      "feature-orbital-loom": {
        knot: { instrument: "drone", notes: [55], gain: .032 },
        sphere: { instrument: "pad", notes: [48], pan: -.3,
          bind: { gain: { source: "--form", input: [0, 1], range: [.027, 0] } } },
        galaxy: { instrument: "pad", notes: [62], pan: .3,
          bind: { gain: { source: "--form", input: [1, 2], range: [0, .021] } } },
        shuttle: { instrument: "bloom", motif: ["out", "back"], transpose: 12, beats: 1.5, everyBars: 5, gain: .075, cutoff: 1400 },
      },
      "make-it-yours": { thread: { instrument: "bloom", motif: ["back", "out"], transpose: -12, beats: 2, everyBars: 7, gain: .075 } },
    },
  };
  const sound = window.CracktroDeck.synth({
    soundtrack,
    ...(!solo && { music, musicFallback: true }),
    sounds: { ...SOUNDS, ...TOUR_SOUNDS },
  });

  // ---------- band themes ----------
  // Fields: runtime.d.ts Theme (base, pal, grid, ang, cell, accent, music, prog, pattern, glow, drift).
  // Keep body text #e6edf3 at 7:1 and muted #8b949e at 4:1 against every pal colour.
  const RADIANS_PER_DEGREE = Math.PI / 180;
  const THEME = {
    intro: "%INTRO_THEME%",
    features: {
      base: [9, 14, 12],
      pal: ["#0a3d1f", "#0a2e1a", "#06331a", "#0b3a24"],
      grid: [140, 242, 166, 0.03, 0.075],
      ang: 15 * RADIANS_PER_DEGREE,
      cell: 36,
      accent: ["#5fed83", "#0fbf3e", "#bfffd1", "#08872b"],
      music: "features",
      prog: [0, 2, 4, 7],
    },
    move: { base: [9, 13, 24], pal: ["#0c2d6b", "#0a2350", "#102a5c", "#0b1f45"], grid: [121, 192, 255, 0.03, 0.08], ang: 0, cell: 32, accent: ["#79c0ff", "#4493f8", "#cae8ff", "#0d419d"], music: "move", prog: [0, 2, 5, 7] },
    show: {
      base: [17, 14, 8],
      pal: ["#3d2a00", "#33240a", "#2e2006", "#40300a"],
      grid: [227, 179, 65, 0.03, 0.075],
      ang: -30 * RADIANS_PER_DEGREE,
      cell: 44,
      accent: ["#e3b341", "#d29922", "#f8e3a1", "#7d4e00"],
      music: "show",
      prog: [0, 3],
    },
    build: {
      base: [15, 11, 24],
      pal: ["#3c1e70", "#2e1660", "#251049", "#341a66"],
      grid: [210, 168, 255, 0.03, 0.08],
      ang: 30 * RADIANS_PER_DEGREE,
      cell: 28,
      accent: ["#d2a8ff", "#ab7df8", "#ecdcff", "#5a32a3"],
      music: "build",
      prog: [0, 2, 4, 5, 7],
    },
    cite: {
      base: [7, 15, 18],
      pal: ["#06343a", "#05282f", "#062c39", "#083037"],
      grid: [86, 212, 221, 0.03, 0.075],
      ang: -15 * RADIANS_PER_DEGREE,
      cell: 36,
      accent: ["#56d4dd", "#39c5cf", "#b3f0ff", "#0a6772"],
      music: "build",
      prog: [0, 2, 5, 7],
    },
    finale: {
      base: [9, 14, 12],
      pal: ["#0a3d1f", "#0a2e1a", "#06331a", "#0b3a24"],
      grid: [140, 242, 166, 0.03, 0.075],
      ang: -15 * RADIANS_PER_DEGREE,
      cell: 40,
      accent: ["#5fed83", "#0fbf3e", "#bfffd1", "#08872b"],
      music: "finale",
      prog: [0],
    },
  };

  // ---------- bands ----------
  // Groups without an entry (intro, finale) get no header slide.
  const BANDS = {
    features: {
      title: "Slides can answer back", subtitle: "Watch an idea take shape, then try a scene that responds to you.", id: "features", kicker: "Features",
      chapters: [["feature-demos", "Browse the demos"], ["feature-stage", "Watch a system run"], ["feature-simulators", "Choose a simulation engine"], ["feature-data-story", "Look closer at the evidence"], ["feature-city", "Try a scene yourself"]],
    },
    build: {
      title: "Prompt it, ship the folder", subtitle: "Start with a question, refine the slides, then publish the same deck you preview.", id: "build-with-the-skill", kicker: "Build with the skill",
      chapters: [["prompt-the-skill", "Ask for a story"], ["data-driven-augmentation", "Refine what the audience sees"], ["preview-and-publish", "Ship what you preview"]],
    },
    cite: {
      title: "Follow a claim to its source", subtitle: "Trace a finding from the paper to the code that measures it.", id: "cite-sources", kicker: "Cite sources",
      chapters: [["citation-research", "Read the finding"], ["citation-software", "Check the evaluator"]],
    },
    move: {
      title: "Read, skip or jump", subtitle: "Walk the story with the arrows, or go straight to a slide by name.", id: "navigate", kicker: "Navigate",
      chapters: [["bands-lines-and-columns", "→  Follow the talk"], ["columns-hold-examples", "↓  Detour into examples"], ["search-map-and-links", "G  Jump by name"]],
    },
    show: {
      title: "Present with or without a host", subtitle: "Let the deck run, jump and point live, or switch to a reading view.", id: "present", kicker: "Present",
      chapters: [["kiosk-captions-and-voice", "Unattended booth"], ["draw-and-zoom", "Live room"], ["accessibility-reading-and-voice", "At your own pace"]],
    },
  };
  // name -> { title, summary, bands?, slides? }; open with #<id>&tour=<name>
  const TOURS = {
    quick: { title: "Five-minute tour", summary: "Keys, kiosk and the skill in five stops", slides: ["title", "bands-lines-and-columns", "kiosk-captions-and-voice", "prompt-the-skill", "make-it-yours"] },
  };

  // ---------- start ----------
  const TYPE = {
    sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
    mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
    width: 100,
    faces: [
      { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
      { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
    ],
  };
  // Data-only looks: T / Shift+T cycle them, ?skin=<name> picks one. Design new ones with the /cracktro skill (theme.md).
  const SKINS = {
    night: { title: "Night", summary: "deep canvas, drifting glows and a grid" },
    projector: {
      title: "Projector",
      summary: "quiet dots and still glows for washed-out rooms",
      dark: { pattern: "dots", glow: 0.5, drift: 0, cell: 36 },
      tokens: { "--ui-accent": "#79c0ff" },
      type: { weight: 500 },
      sound: { wave: "sine", echo: 0.4 },
    },
    retro: {
      title: "Retro",
      summary: "scanlines, monospace titles and a square-wave chiptune",
      dark: { pattern: "lines", ang: 0, cell: 16, glow: 0.8 },
      type: { display: "var(--mono)" },
      sound: { wave: "square", volume: 0.6, echo: 1.3 },
    },
    blueprint: {
      title: "Blueprint",
      summary: "blue registration crosses and slow, quiet glows",
      dark: {
        base: [7, 15, 23], pal: ["#0b2133", "#102638", "#0b1c2b", "#142a3b"],
        grid: [121, 192, 255, 0.025, 0.045], pattern: "cross", ang: 0, cell: 44, glow: 0.45, drift: 0.25,
        accent: ["#79c0ff", "#4493f8", "#cae8ff", "#0d419d"],
      },
      tokens: { "--ui-accent": "#79c0ff" },
      sound: { wave: "triangle", echo: 0.5, volume: 0.8 },
    },
    ember: {
      title: "Ember",
      summary: "warm amber dots on a dark, softly glowing canvas",
      dark: {
        base: [20, 13, 9], pal: ["#302014", "#2b1b12", "#362316", "#241a13"],
        grid: [255, 166, 87, 0.025, 0.045], pattern: "dots", ang: 0, cell: 30, glow: 0.5, drift: 0.35,
        accent: ["#ffa657", "#db6d28", "#ffdfb6", "#9b4215"],
      },
      tokens: { "--ui-accent": "#ffa657" },
      sound: { wave: "sine", echo: 0.7, volume: 0.8 },
    },
    hatch: {
      title: "Hatch",
      summary: "diagonal graphite hatching with a still, neutral palette",
      dark: {
        base: [13, 16, 20], pal: ["#1d242c", "#202830", "#171e26", "#252d36"],
        grid: [145, 152, 161, 0.035, 0.075], pattern: "lines", ang: -45 * RADIANS_PER_DEGREE, cell: 22, glow: 0.2, drift: 0,
        accent: ["#c9d1d9", "#9198a1", "#f0f6fc", "#6e7681"],
      },
      tokens: { "--ui-accent": "#c9d1d9" },
      sound: { wave: "triangle", echo: 0.3, volume: 0.7 },
    },
    terminal: {
      title: "Terminal",
      summary: "vertical green stripes, monospace titles and dry tones",
      dark: {
        base: [5, 15, 10], pal: ["#10291b", "#0e2418", "#132e20", "#0a1e13"],
        grid: [140, 242, 166, 0.025, 0.065], pattern: "lines", ang: 90 * RADIANS_PER_DEGREE, cell: 52, glow: 0.35, drift: 0,
        accent: ["#5fed83", "#0fbf3e", "#bfffd1", "#08872b"],
      },
      tokens: { "--ui-accent": "#5fed83" },
      type: { display: "var(--mono)" },
      sound: { wave: "triangle", echo: 0, volume: 0.7 },
    },
    studio: {
      title: "Studio",
      summary: "plain charcoal with no pattern, glow or background music",
      dark: {
        base: [13, 17, 23], pattern: "none", glow: 0, drift: 0,
        accent: ["#79c0ff", "#4493f8", "#cae8ff", "#0d419d"],
      },
      tokens: { "--ui-accent": "#79c0ff" },
      sound: { music: false, echo: 0, volume: 0.7 },
    },
    graphite: {
      title: "Graphite",
      summary: "soft grey canvas with subtle dark dots and quiet sound",
      dark: {
        base: [44, 44, 44], pal: ["#252525", "#252525", "#252525", "#252525"],
        grid: [0, 0, 0, 0.04, 0.06], pattern: "dots", ang: 0, cell: 32, glow: 0, drift: 0,
        accent: ["#c9d1d9", "#b1bac4", "#f0f6fc", "#8b949e"],
      },
      tokens: { "--ui-accent": "#c9d1d9" },
      sound: { wave: "sine", echo: 0.3, volume: 0.7 },
    },
    "all-white": {
      title: "All White",
      summary: "solid white canvas with no grid or glows",
      scheme: "light",
      band: { pattern: "none", glow: 0 },
      light: { base: [255, 255, 255] },
    },
    "all-dark": {
      title: "All Dark",
      summary: "solid charcoal canvas with no grid or glows",
      scheme: "dark",
      band: { pattern: "none", glow: 0 },
      dark: { base: [13, 17, 23] },
    },
    // Two drifting rainbow gradient layers under the band canvas, which stays translucent as a scrim: jewel tones under
    // 55% in dark bands, bright hues under 82% in light ones, so body and muted text keep their contrast.
    aurora: {
      title: "Aurora",
      summary: "a slowly drifting rainbow gradient mesh, macOS wallpaper style",
      band: { pattern: "none", glow: 0, drift: 0 },
      dark: { base: [12, 8, 28] },
      light: { base: [252, 250, 255] },
      tokens: { "--ui-accent": "#d2a8ff" },
      sound: { wave: "sine", echo: 0.9, volume: 0.8 },
      css: `
        body { --au-scrim: .55;
          --au-1: #a8104c; --au-2: #943c00; --au-3: #665400; --au-4: #0f6232;
          --au-5: #00626f; --au-6: #1048d0; --au-7: #5530d8; --au-8: #8620b2; }
        body.light { --au-scrim: .82;
          --au-1: #ff375f; --au-2: #ff9f0a; --au-3: #ffd60a; --au-4: #30d158;
          --au-5: #64d2ff; --au-6: #0a84ff; --au-7: #5e5ce6; --au-8: #bf5af2; }
        html, html[data-scheme] { background: #0c081c; }
        html[data-scheme="light"] { background: #fcfaff; }
        body, html[data-scheme] body { background: transparent; }
        canvas.cr-bg { opacity: var(--au-scrim); transition: opacity .9s ease-in-out; }
        body::before, body::after { content: ""; position: fixed; inset: -40vmax; pointer-events: none; will-change: transform; }
        body::before { z-index: -2;
          background:
            radial-gradient(circle at 30% 30%, var(--au-1) 0, transparent 22%),
            radial-gradient(circle at 70% 28%, var(--au-3) 0, transparent 20%),
            radial-gradient(circle at 68% 72%, var(--au-6) 0, transparent 24%),
            radial-gradient(circle at 28% 70%, var(--au-4) 0, transparent 22%),
            conic-gradient(from 30deg at 50% 50%, var(--au-1), var(--au-2), var(--au-3), var(--au-4), var(--au-5),
              var(--au-6), var(--au-7), var(--au-8), var(--au-1));
          filter: blur(80px); animation: au-swirl 60s linear infinite; }
        body::after { z-index: -1; opacity: .85;
          background:
            radial-gradient(circle at 40% 45%, var(--au-8) 0, transparent 18%),
            radial-gradient(circle at 62% 40%, var(--au-2) 0, transparent 16%),
            radial-gradient(circle at 55% 62%, var(--au-5) 0, transparent 18%),
            radial-gradient(circle at 38% 60%, var(--au-7) 0, transparent 16%);
          animation: au-drift 26s ease-in-out infinite alternate; }
        @keyframes au-swirl { to { transform: rotate(360deg); } }
        @keyframes au-drift {
          0% { transform: translate(-6vw, -4vh) rotate(0deg) scale(1); }
          50% { transform: translate(5vw, 6vh) rotate(25deg) scale(1.15); }
          100% { transform: translate(-3vw, 5vh) rotate(-20deg) scale(.95); }
        }
        @media (prefers-reduced-motion: reduce) { body::before, body::after { animation: none; } }
      `,
    },
    // Built-in: the GitHub look (theme.md, Built-in skins).
    github: window.CracktroDeck.skins.github,
    academic: window.CracktroDeck.skins.academic,
    dracula: window.CracktroDeck.skins.dracula,
    science: window.CracktroDeck.skins.science,
    business: window.CracktroDeck.skins.business,
    editorial: window.CracktroDeck.skins.editorial,
    fieldbook: window.CracktroDeck.skins.fieldbook,
    workshop: window.CracktroDeck.skins.workshop,
    poster: window.CracktroDeck.skins.poster,
    gallery: window.CracktroDeck.skins.gallery,
    circuit: window.CracktroDeck.skins.circuit,
    folio: window.CracktroDeck.skins.folio,
    tempo: window.CracktroDeck.skins.tempo,
    transit: window.CracktroDeck.skins.transit,
    storybook: window.CracktroDeck.skins.storybook,
    broadcast: window.CracktroDeck.skins.broadcast,
    courtroom: window.CracktroDeck.skins.courtroom,
    weather: window.CracktroDeck.skins.weather,
    flightdeck: window.CracktroDeck.skins.flightdeck,
    playbill: window.CracktroDeck.skins.playbill,
    tabletop: window.CracktroDeck.skins.tabletop,
    comics: window.CracktroDeck.skins.comics,
    recipe: window.CracktroDeck.skins.recipe,
    pattern: window.CracktroDeck.skins.pattern,
    chalkboard: window.CracktroDeck.skins.chalkboard,
    koka: window.CracktroDeck.skins.koka,
  };
  window.CracktroDeck.create({
    width: W,
    height: H,
    css: css + engineeringLab.css + shaderPlateCSS,
    loopFor(slide) {
      if (!slide.tick && slide.el.querySelector(".cr-head > .kicker")) return entryLoop(slide.el);
    },
    kit,
    themes: THEME,
    bands: BANDS,
    tours: TOURS,
    last: "finale",
    sound,
    type: TYPE,
    skins: SKINS,
    // The scaffold seeds captions.js; a docs build refreshes it. Recorded voice is optional (voice/index.js).
    // Load both integrations before deck.js.
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
  });
})();
