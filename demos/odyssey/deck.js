(() => {
  "use strict";

  const css = `
    .cr-score-button { border-color: #006a62; background: #fff8e9; color: #132a40; }
    .slide.ody {
      --paper: #f7eedb; --cream: #fff8e9; --ink: #132a40; --muted: #465e68;
      --teal: #006a62; --mint: #cde5d9; --orange: #a63d1a; --peach: #f4d0b1; --rule: #a2aaa0;
      display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto;
      gap: 9px; padding: 48px 80px 84px; background: var(--paper); color: var(--ink);
      font: 28px/1.26 system-ui, sans-serif;
    }
    .slide.ody :is(h1,h2,h3,p) { margin: 0; color: inherit; }
    .slide.ody :is(h1,h2,h3) { font-family: Georgia, serif; text-transform: none; font-style: normal; }
    .slide.ody h2 { font-size: 64px; line-height: 1.03; letter-spacing: -.05em; }
    .ody .ody-kicker, .ody .ody-foot, .ody .ody-stamp {
      font: 700 18px/1.28 ui-monospace, monospace; letter-spacing: .065em; text-transform: uppercase;
    }
    .ody .ody-kicker { color: var(--orange); }
    .ody .ody-lead { color: var(--muted); font-size: 26px; }
    .ody .ody-foot { border-top: 1px solid var(--rule); padding-top: 10px; color: var(--muted); }
    .ody .ody-stamp { color: var(--teal); border-top: 3px solid; padding-top: 12px; }
    .ody .ody-art { width: 100%; height: 100%; min-width: 0; min-height: 0; display: block; }
    .slide.ody-cover { grid-template: 1fr / .87fr 1.13fr; align-items: center; gap: 32px; }
    .ody-cover > div { display: grid; gap: 24px; align-content: center; }
    .slide.ody-cover h1 { font-size: 104px; line-height: .9; letter-spacing: -.075em; }
    .ody-cover .ody-lead { max-width: 25ch; font-size: 32px; }
    .ody svg text { fill: var(--ink); font: 650 25px system-ui, sans-serif; }
    .ody svg .mono { fill: var(--muted); font: 700 18px ui-monospace, monospace; letter-spacing: .035em; }
    .ody svg .label { font: 700 36px Georgia, serif; }
    .ody svg .number { font: 800 43px ui-monospace, monospace; letter-spacing: -.06em; }
    .ody svg .reverse { fill: var(--cream); }
    .ody svg .warm-text { fill: var(--orange); }
    .ody svg .teal-text { fill: var(--teal); }
    .ody svg .ink { fill: var(--ink); }
    .ody svg .paper { fill: var(--paper); }
    .ody svg .cream { fill: var(--cream); }
    .ody svg .mint { fill: var(--mint); }
    .ody svg .peach { fill: var(--peach); }
    .ody svg .teal { fill: var(--teal); }
    .ody svg .orange { fill: var(--orange); }
    .ody svg .line, .ody svg .thin, .ody svg .warm-line, .ody svg .teal-line {
      fill: none; stroke: var(--ink); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round;
    }
    .ody svg .thin { stroke: var(--rule); stroke-width: 2; }
    .ody svg .warm-line { stroke: var(--orange); }
    .ody svg .teal-line { stroke: var(--teal); }
    .ody svg .dash { stroke-dasharray: 8 10; }
    .ody svg .pressure { stroke-dasharray: 1; animation: ody-draw .7s ease-out both; }
    .ody svg .pipe-wall, .ody svg .pipe-bore { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .ody svg .pipe-wall { stroke: var(--ink); }
    .ody svg .pipe-bore { stroke: var(--mint); }
    .ody .ody-show[aria-hidden="true"] { visibility: hidden; }
    .ody svg .pin, .ody svg .packet, .ody svg .lever, .ody svg .film { transition: transform .68s cubic-bezier(.22,.7,.25,1); }
    .ody svg .beam { transform-box: fill-box; transform-origin: center; transition: transform .68s ease, fill .35s ease; }
    .ody[data-step="1"] svg .beam { transform: scaleY(.333333); fill: var(--orange); }
    .ody[data-step="1"] svg .pin { transform: translateX(504px); }
    .ody[data-step="2"] svg .pin { transform: translateX(962px); }
    .ody svg .needle { transform-box: view-box; transform-origin: 722px 220px; transform: rotate(27deg); transition: transform .63s ease; }
    .ody:not([data-step="0"]) svg .needle { transform: rotate(-49deg); }
    .ody:not([data-step="0"]) svg .tail-packet { transform: translateX(233px); }
    .ody:not([data-step="0"]) svg .film-high { transform: translate(232px, 42px) rotate(9deg); }
    .ody:not([data-step="0"]) svg .film-low { transform: translateY(56px); }
    .ody:not([data-step="0"]) svg .compress { transform: translateX(115px) scale(.63); }
    .ody[data-step="2"] svg .relocate { transform: translateX(-182px); }
    .ody:not([data-step="0"]) svg .dial-a { transform: rotate(-48deg); }
    .ody:not([data-step="0"]) svg .dial-b { transform: rotate(65deg); }
    .ody svg .dial-a { transform-origin: 343px 319px; }
    .ody svg .dial-b { transform-origin: 1097px 319px; }
    .ody svg .gate { transform-box: fill-box; transform-origin: left center; animation: ody-scale .7s ease-out both; }
    .ody svg .arrival { animation: ody-come .53s ease-out both; }
    .ody .ody-lane { opacity: .63; transition: opacity .25s ease; }
    .ody[data-step="0"] .ody-lane-video, .ody[data-step="1"] .ody-lane-web, .ody[data-step="2"] .ody-lane-speech { opacity: 1; }
    .ody svg .drop-bar { transform-box: fill-box; transform-origin: left center; animation: ody-scale .76s cubic-bezier(.2,.52,.22,1) both; }
    .ody .ody-show[aria-hidden="true"] :is(.pressure,.gate,.arrival,.drop-bar) { animation: none; }
    .ody-cover .cover-route { stroke-dasharray: 1; animation: ody-draw 1.25s ease-out both; }
    .ody .ody-contest { display: grid; grid-template: 82px minmax(0,1fr) / 2.45fr 1fr; column-gap: 27px; min-height: 0; }
    .ody .ody-contest > :first-child { grid-column: 1 / -1; }
    .ody .ody-ledger { position: relative; border-left: 2px solid var(--rule); padding: 20px 0 0 23px; display: grid; align-content: center; }
    .ody .ody-ledger > div { grid-area: 1 / 1; }
    .ody .ody-ledger h3 { font-size: 34px; line-height: 1.05; margin-bottom: 12px; }
    .ody .ody-ledger p { font-size: 22px; line-height: 1.27; }
    .ody .ody-ledger table { width: 100%; border-collapse: collapse; font-size: 18px; font-variant-numeric: tabular-nums; margin: 12px 0; }
    .ody .ody-ledger th, .ody .ody-ledger td { padding: 8px 2px; border-bottom: 1px solid var(--rule); text-align: right; }
    .ody .ody-ledger th:first-child { text-align: left; }
    .ody .ody-ledger .ody-ledger-warning { color: var(--orange); font-weight: 700; }
    @keyframes ody-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes ody-scale { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes ody-come { from { transform: translateY(18px); } to { transform: none; } }
    .ody.cr-still :is(.pressure,.gate,.arrival,.drop-bar,.cover-route) { animation: none; }
    .ody.cr-still :is(.pin,.beam,.packet,.needle,.lever,.film) { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      .ody :is(.pressure,.gate,.arrival,.drop-bar,.cover-route) { animation: none; }
      .ody :is(.pin,.beam,.packet,.needle,.lever,.film) { transition: none; }
    }
  `;

  const kit = ({ h, s, stepper }) => {
    const text = (x, y, value, style = "", anchor = "start") =>
      s("text", { x, y, class: style, "text-anchor": anchor }, value);
    const mono = (x, y, value, anchor = "start", style = "") => text(x, y, value, `mono ${style}`, anchor);
    const rect = (x, y, width, height, style, rx = 0, attrs = {}) =>
      s("rect", { x, y, width, height, class: style, rx, ...attrs });
    const path = (d, style = "line", attrs = {}) => s("path", { d, class: style, ...attrs });
    const disc = (cx, cy, r, style) => s("circle", { cx, cy, r, class: style });
    const g = (attrs, ...children) => s("g", attrs, children);
    const at = (x, y, ...children) => g({ transform: `translate(${x} ${y})` }, children);
    const draw = (d, style = "teal-line", attrs = {}) => path(d, `${style} pressure`, { pathLength: 1, ...attrs });
    const art = (description, children, attrs = {}, viewBox = "0 0 1440 520") =>
      s("svg", { viewBox, role: "img", "aria-label": description, focusable: "false", class: "ody-art", ...attrs }, children);
    const range = (from, to) => ({ class: "ody-show", "data-at": from, "data-until": to, "aria-hidden": "true" });
    const see = (from, children, to = Infinity) => g(range(from, to), children);
    const frame = (group, tag, title, lead, visual, footer, steps = 0) => {
      const el = h("section", { class: "slide ody" },
        h("p", { class: "ody-kicker" }, tag), h("h2", {}, title), h("p", { class: "ody-lead" }, lead),
        visual, h("p", { class: "ody-foot" }, footer));
      const layers = [...el.querySelectorAll(".ody-show")];
      const summaries = [...el.querySelectorAll("[data-ody-summary]")].map(node => [node, node.getAttribute("aria-label")]);
      const controller = stepper(steps, {
        el,
        onStep(n) {
          layers.forEach(layer => layer.setAttribute("aria-hidden",
            String(n < Number(layer.dataset.at) || n > Number(layer.dataset.until))));
          summaries.forEach(([node, initial]) => node.setAttribute("aria-label",
            n === 0 ? initial : node.dataset.odySummary));
        },
      });
      return { el, group, enter: controller.enter, onNext: controller.onNext, onPrev: controller.onPrev,
        steps: controller.steps, still: controller.still, stepNav: steps > 0 };
    };
    const pipe = (d, width) => [
      path(d, "pipe-wall", { "stroke-width": width + 10 }),
      path(d, "pipe-bore", { "stroke-width": width }),
    ];
    const laptop = (x, y, scale = 1) => g({ transform: `translate(${x} ${y}) scale(${scale})` },
      rect(0, 0, 142, 91, "ink", 9), rect(10, 10, 122, 70, "mint", 4),
      path("M19 54h18l12-18 17 26 19-33 13 21h23", "teal-line"),
      path("M0 85h142l25 23H-25Z", "cream", { stroke: "var(--ink)", "stroke-width": 3 }),
      path("M51 95h42", "line"));
    const building = (x, y, w, height, depth, shade = "mint") => at(x, y,
      path(`M0 0 ${depth} ${-depth / 2}h${w}L${w} 0Z`, "cream", { stroke: "var(--ink)", "stroke-width": 2 }),
      path(`M${w} 0l${depth} ${-depth / 2}v${height}l${-depth} ${depth / 2}Z`, "ink"),
      rect(0, 0, w, height, shade, 0, { stroke: "var(--ink)", "stroke-width": 2 }),
      ...Array.from({ length: Math.floor((height - 16) / 29) }, (_, row) =>
        Array.from({ length: Math.floor((w - 12) / 26) }, (_, col) =>
          rect(13 + 26 * col, 17 + 29 * row, 11, 12, "ink", 1))));
    const tower = (x, y) => at(x, y,
      path("M-24 112 0 0l24 112M-13 67h26M-20 93h40M-8 39h16M-12 67l26 26m-27 0 25-26"),
      path("M-17 10a20 20 0 0 1 0-23m34 0a20 20 0 0 1 0 23M-28 18a33 33 0 0 1 0-39m56 0a33 33 0 0 1 0 39", "warm-line"),
      disc(0, 0, 5, "orange"));
    const film = (x, y, w = 88, h = 63, cls = "ink") => at(x, y,
      rect(0, 0, w, h, cls, 5), rect(10, 13, w - 20, h - 26, "cream", 2),
      [15, w / 2, w - 15].flatMap(a => [rect(a - 4, 4, 8, 4, "cream"), rect(a - 4, h - 8, 8, 4, "cream")]));
    const photo = (x, y, size, coarse = false) => at(x, y,
      rect(0, 0, size, size * .72, "cream", 4, { stroke: "var(--ink)", "stroke-width": 3 }),
      disc(size * .72, size * .19, size * .075, "orange"),
      path(coarse
        ? `M8 ${size * .62}v${-size * .15}h${size * .2}v${-size * .15}h${size * .16}v${size * .12}h${size * .17}v${size * .1}h${size * .2}v${size * .08}Z`
        : `M8 ${size * .62} ${size * .34} ${size * .23} ${size * .58} ${size * .53} ${size * .73} ${size * .34} ${size - 8} ${size * .62}Z`, "teal"));
    return { h, s, text, mono, rect, path, disc, g, at, draw, art, film, photo, range, see, frame, pipe, laptop, building, tower };
  };

  // Sideband: the carrier survives the corner, but the upper voice loses detail.
  // The upcall hands the interval to the apps. Leave the measurements alone.
  const scored = new URLSearchParams(location.search).get("score") === "1";
  const sound = scored ? window.CracktroDeck.synth({ soundtrack: {
    seed: 1997, bpm: 75, key: "C", scale: "major",
    motifs: {
      route: { degrees: [8, 12, null, 9] },
      echo: { degrees: [9, null, 8] },
    },
    bands: {
      "The walk": {
        carrier: { instrument: "drone", notes: [48], gain: .011 },
        receiver: { instrument: "air", gain: .009, cutoff: 850 },
      },
    },
    slides: {
      title: {
        signal: { instrument: "glass", motif: ["route", "echo"], everyBars: 6, probability: .67, gain: .023, cutoff: 1250 },
      },
      "radio-shadow": {
        sideband: { instrument: "pad", notes: [67], cutoff: 1400, bind: {
          gain: { source: "--bandwidth", input: [40, 120], range: [.001, .016], smooth: .18 },
        } },
      },
      "shared-signal": {
        upcall: { instrument: "pluck", notes: [55, 62], cue: { step: 1 }, gain: .027, cutoff: 950 },
      },
      "three-choices": false,
      agility: false,
      "solo-trials": false,
      contention: false,
      takeaway: {
        return: { instrument: "glass", motif: ["echo", "route"], transpose: -12, beats: 2,
          everyBars: 8, probability: .7, gain: .023, cutoff: 800 },
      },
      bibliography: false,
    },
  } }) : undefined;
  window.CracktroDeck.create({
    width: 1600, height: 900, scheme: "light", animationLoops: 1, captions: window.CracktroCaptions, css, kit,
    sound, scoreButton: true,
  });
})();
