(() => {
  const sourceRoot = "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/";
  const css = `
    .ll {
      --cool: var(--sci-accent); --warm: var(--sci-vermillion-ink); --paper: var(--sci-ink); --soft: var(--sci-ink-2);
      --math: var(--sci-math); --mono: "Monaspace Neon", Menlo, monospace;
      display: grid; grid-template: 42px 238px 424px 104px 36px / 1660px;
      gap: 9px; padding: 64px 148px 136px 112px; color: var(--paper);
      background: white;
    }
    .ll-meta, .ll-source { display: flex; align-items: center; gap: 22px;
      font: 540 22px/1.25 var(--mono), var(--math); color: var(--soft); }
    .ll-meta { letter-spacing: .09em; text-transform: uppercase; }
    .ll-meta strong { color: var(--cool); }
    .ll-rule { flex: 1; height: 1px; background: var(--sci-rule); }
    .ll-index { color: var(--paper); letter-spacing: 0; }
    .ll-intro .ll-meta strong { color: var(--warm); }
    .ll-banner { display: grid; align-content: center; gap: 16px; }
    .ll-title { margin: 0; font: 700 96px/1.07 "Helvetica Neue", Arial, sans-serif; letter-spacing: -.025em; }
    .ll-finale .ll-title { color: var(--cool); }
    .ll-lead { margin: 0; font: 400 37px/1.25 var(--sans), var(--math); color: var(--soft);
      letter-spacing: -.013em; text-wrap: balance; }
    .ll-wire { stroke: currentColor; stroke-width: 2.4; fill: none; }
    .ll-hint { color: var(--cool); font: 530 23px/1.4 var(--mono), var(--math); }
    .ll.cr-still .ll-hint { display: none; }
    .ll-take { display: flex; gap: 28px; align-items: center; margin: 0;
      font: 650 38px/1.21 var(--sans), var(--math); letter-spacing: -.024em; text-wrap: balance; }
    .ll-take svg { flex: none; color: var(--warm); }
    .ll-source a { color: inherit; text-decoration-color: #688394; text-underline-offset: 6px; }
    .ll-source a:is(:focus,:hover) { color: var(--cool); }
    .ll-source b { color: var(--cool); font-weight: 590; }
    .ll-source { font-size: 20px; }
    .ll-figure { color: var(--cool); font-family: var(--mono), var(--math); font-weight: 580; font-variant-ligatures:none; }
    .ll-figure [data-probe] { cursor: pointer; }
    @media screen {
      .ll:not(.cr-still,.still) [data-lit]:not(.cr-reveal-lit) { opacity: .68; }
      .ll:not(.cr-still,.still) .cr-reveal-lit text { font-weight: 800; }
      .ll:not(.cr-still,.still) .cr-reveal-lit .ll-wire { stroke-width: 6; }
    }
    .ll-figure .ll-wire { stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
    .ll-figure g[tabindex]:is(:focus,:hover) { outline: 3px solid var(--cool); }
    .ll-lab { display: grid; grid-template-rows: 1fr auto; gap: 14px; }
    .ll-controls { display: flex; gap: 14px; align-items: center; font: 550 26px/1.25 var(--mono), var(--math); }
    .ll-controls button { color: var(--cool); background: #e6f2fa; border: 2px solid var(--cool);
      font: inherit; padding: 11px 18px; border-radius: 8px; }
    .ll-controls button:is(:focus-visible,:hover) { outline: 3px solid var(--warm); }
    .ll-controls button:disabled { color: var(--soft); border-color: var(--sci-rule); }
    .ll-controls output { color: var(--warm); margin-left: 20px; }
    .ll-derivative .ll-controls { white-space: nowrap; }
    .ll-derivative .ll-controls button { min-width: 66px; }
    .ll-derivative .ll-example { display: none; }
    @media screen {
      .ll:not(.cr-still,.still) .ll-derivative .ll-current > text { fill: var(--cool); font-weight: 800; }
      .ll:not(.cr-still,.still) .ll-derivative .ll-current .ll-wire { stroke-width: 6; }
    }
    .ll-derivative .ll-static { display: none; font: 550 26px/1.3 var(--mono), var(--math); }
    .ll.cr-still .ll-derivative .ll-static { display: block; }
    .ll.cr-still .ll-controls { display: none; }
    @media print {
      .ll-derivative .ll-figure { display: none; }
      .ll-derivative .ll-example { display: block; }
      .ll-derivative .ll-static { display: block; }
      .ll-controls, .ll-hint { display: none; }
    }
    @keyframes ll-traverse {
      from { stroke-dashoffset: 1; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes ll-measure { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes ll-focus {
      from { transform: translateY(12px); opacity: .68; }
      to { transform: translateY(0); opacity: 1; }
    }
    @media screen and (prefers-reduced-motion: no-preference) {
      html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-figure path.ll-wire:not([data-lit]:not(.cr-reveal-lit) path) {
        stroke-dasharray: 1 1;
        animation: ll-traverse .68s ease-out var(--delay, 0ms) backwards paused;
      }
      html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-figure .cr-reveal-lit path.ll-wire { animation-delay: 0ms; }
      html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-derivative .ll-figure > g:not(.ll-current) path.ll-wire {
        animation: none;
      }
      html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-figure :is(.cr-reveal-lit,.ll-current) {
        animation: ll-focus .42s ease-out paused;
      }
      html:not(.motion-off) .ll.active:not(.cr-still,.still) .ll-figure rect[data-cr-chart-mark] {
        transform-box: fill-box; transform-origin: left center;
        animation: ll-measure 1.15s cubic-bezier(.25,.65,.25,1) var(--delay, 0ms) backwards paused;
      }
    }
  `;

  // Crop to the panel's focal subject; opening it restores the full diagram.
  const previewFocus = {
    "crossing-cuts": [0, 0, .66, .91], // Token cut through the number
    "indexed-derivatives": [.15, 0, .77, 1], // Delimiters, shared residual, separate scans
    "derivative-lab": [0, 0, .49, 1], // Both tag tracks, starting at epsilon
    "nullable-number": [.04, .15, .51, .82], // The number stops inside an open list
    "compressed-columns": [.27, 0, .55, .98], // Digit arrows converge on one column
    "transition-miss": [.17, 0, .44, .89], // Cache slot and first derivation
    "comma-overread": [.13, .07, .57, .82], // Same comma moves down to the retry row
    "earley-closure": [.22, 0, .54, .95], // Dot and empty-tail arc
    "contextual-lexer": [.31, 0, .52, 1], // Before and after the comma
    "four-byte-token": [.35, 0, .65, .78], // Staircase up through the delimiter scans
    "dead-branches": [.48, 0, .52, 1], // Both failed paths meet at the empty quotient
    "measured-replay": [.64, 0, .36, .67], // Set counts, XOR, six probes, and EOS
    "complement-domain": [.55, .32, .45, .68], // UTF-8 gate blocks the malformed suffix
    "completion-chain": [.38, 0, .62, .93], // Completion arrows look back across columns
    "canonical-mask": [.06, 0, .64, .96], // Two one-byte IDs versus the combined token
    "shared-edges": [0, 0, .68, 1], // Reused byte edges from the prefix
    "flat-walk": [.48, .13, .52, .82], // Jump across the comma's three slots
    "dense-slices": [.18, 0, .68, 1], // Slice punch and existing bits
    "prefix-containment": [.55, 0, .45, .98], // The length cutoff and its witness
    "slice-tree": [0, 0, .64, 1], // Nested contours and the overlapping whitespace slice
    "slice-descent": [.25, .12, .48, .75], // Certified child and the next remainder
    "stop-reasons": [.45, 0, .55, 1], // EOS returns a value; other stops do not
  };
  const kit = ({ h, s, reveal, preview }) => {
    const icon = (width, height, ...nodes) => s("svg", {
      width, height, viewBox: `0 0 ${width} ${height}`, fill: "none", "aria-hidden": "true",
    }, nodes);
    const wire = (d, delay = null) => s("path", { d, class: "ll-wire", pathLength: 1,
      ...(delay == null ? {} : { "--delay": `${delay}ms` }) });
    const point = (cx, cy, r) => s("circle", { cx, cy, r, fill: "currentColor" });
    const digits = n => String(n).padStart(2, "0");
    const label = (x, y, text, size = 32, color = "paper", align = "middle") =>
      s("text", { x, y, "font-size": size, fill: `var(--${color}, white)`, "text-anchor": align }, text);
    const figure = (data, ...nodes) => s("svg", {
      class: "ll-figure", width: 1660, height: 424, viewBox: "0 0 1660 424",
      ...(["maskbench", "mask-tail"].includes(data.id) ? { "data-cr-chart": data.id } : {}),
      role: "img", "aria-label": data.rows.map(row => row.join(" ")).join(". "),
    }, nodes);
    const ring = (cx, cy, r) => s("circle", { cx, cy, r, class: "ll-wire" });

    const ink = (color, ...nodes) => s("g", { color: `var(--${color})` }, ...nodes);
    const phase = (index, ...nodes) => s("g", { "data-lit": index }, ...nodes);
    const edge = (x, y, end, delay, color = "cool") =>
      ink(color, wire(`M${x} ${y}H${end}m-16 -12l16 12 -16 12`, delay));
    const bracket = (x, y, end, dy, color, delay) =>
      ink(color, wire(`M${x} ${y}v${dy}H${end}v${-dy}`, delay));
    const state = (x, y, r, text, accept = false, color = "cool", size = 36) =>
      ink(color, ring(x, y, r), ...(accept ? [ring(x, y, r - 10)] : []),
        label(x, y + size * .34, text, size, color));
    const rule = (x1, y1, x2, y2) => s("line", {
      x1, y1, x2, y2, stroke: "var(--soft)", "stroke-opacity": .36, "stroke-width": 2,
    });
    const probes = ["3", ",4", "]", "3,4]", ",]", "]0"];
    const line = (d, color = "soft", width = 2) =>
      s("path", { d, stroke: `var(--${color})`, "stroke-width": width, fill: "none" });
    const slot = (x, y, width, height, color = "cool", opacity = .07) =>
      s("rect", { x, y, width, height, stroke: `var(--${color})`, "stroke-width": 2,
        fill: `var(--${color})`, "fill-opacity": opacity });
    const guide = (x, y, end, color = "warm") => s("line", {
      x1: x, x2: x, y1: y, y2: end, stroke: `var(--${color})`, "stroke-width": 3, "stroke-dasharray": "9 9"
    });
    const run = (x, end, y, delay, color = "cool") => ink(color,
      wire(`M${x} ${y}H${end}m-13 -10l13 10 -13 10`, delay));
    const span = (x, end, y, delay, color = "cool") => ink(color,
      wire(`M${x} ${y - 15}v15H${end}v-15`, delay));
    const sets = {
      V: [10, 10, 1640, 404], A: [355, 52, 1080, 338],
      B: [430, 104, 775, 264], D: [505, 156, 441, 190], W: [49, 186, 652, 138]
    };
    const region = (key, color, opacity = 0, scale = 1) => {
      const [x, y, width, height] = sets[key];
      return s("rect", { x, y, width, height, rx: 26, stroke: `var(--${color})`,
        "stroke-width": 3 * scale, fill: `var(--${color})`, "fill-opacity": opacity });
    };
    const enclosure = () => [
      region("V", "soft"), region("A", "cool", .035), region("B", "cool", .04),
      region("D", "cool", .08), region("W", "warm", .07)
    ];

    function workedDerivative(lab) {
      const graph = lab.el.querySelector(".ll-figure");
      const output = lab.el.querySelector("output");
      // The lab's still renderer draws the worked trace without feeding the live model.
      lab.still();
      const example = graph.cloneNode(true);
      example.classList.add("ll-example");
      graph.after(example);
      function preview() {
        lab.still();
        graph.querySelector("g").classList.add("ll-current");
        output.textContent = `Example: ifx!  ·  Start ${output.textContent}`;
      }
      lab.el.querySelector(".ll-controls").addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.textContent === "Reset") preview();
        else graph.lastElementChild.classList.add("ll-current");
      });
      return { ...lab, reset() { lab.reset(); preview(); } };
    }

    function frame(data, visual, index, total) {
      const group = data.id === "title" ? "intro" : data.id === "verdict" ? "finale" : "story";
      const replay = data.id === "measured-replay";
      const lab = data.id === "derivative-lab" ? workedDerivative(visual) : visual.reset ? visual : null;
      const heading = h(group === "intro" ? "h1" : "h2", { class: "ll-title" }, data.title);
      const units = Array.from(data.title, c => /[ ilI.,:!'|]/.test(c) ? .3 : /[MW@%]/.test(c) ? .95 : /[A-Z]/.test(c) ? .71 : .565);
      heading.style.fontSize = `${Math.min(group === "story" ? 103 : 128, 1600 / units.reduce((a, b) => a + b, 0))}px`;
      preview(heading, "title", [.055, .045, .89, .32]);
      preview(lab ? lab.el.querySelector(".ll-figure") : visual, "visual",
        [.035, .39, .93, .55], previewFocus[data.id]);
      const takeaway = h("span", {}, data.take);
      const el = h("section", { class: `slide ll ll-${group}` },
        h("header", { class: "ll-meta" },
          icon(60, 38, wire("M6 19H23L35 7H53 M23 19L35 31H53"), point(6, 19, 5), point(53, 7, 5), point(53, 31, 5)),
          h("strong", {}, "LLGuidance"), h("span", {}, "/"), data.chapter, lab ? " · Illustrative model" : "", h("span", { class: "ll-rule" }),
          h("span", { class: "ll-index" }, `${digits(index)} / ${digits(total)}`)),
        h("div", { class: "ll-banner" }, heading, h("p", { class: "ll-lead" }, data.lead)),
        lab ? lab.el : visual,
        h("p", { class: "ll-take" },
          icon(52, 52, s("circle", { cx: 26, cy: 26, r: 23, class: "ll-wire" }),
            s("circle", { cx: 26, cy: 26, r: 16, class: "ll-wire" }), point(26, 26, 7)), takeaway),
        h("footer", { class: "ll-source" }, h("b", {}, "SOURCE"),
          h("a", { href: sourceRoot + data.source, target: "_blank", rel: "noopener noreferrer" },
            `guidance-ai/llguidance · ${data.source} ↗`),
          h("span", { class: "ll-rule" }),
          data.evidence?.kind === "run" ? h("a", { href: "./replay.py", download: "replay.py" }, "replay.py ↓") : null,
          data.evidence ? window.CracktroDeck.evidence(data.evidence) : null,
          replay ? h("span", { class: "ll-hint" }, "Select a prefix to inspect IDs") : null, "59008fe"));
      const slide = { el };
      if (lab) {
        slide.enter = () => { el.classList.remove("cr-still"); lab.reset(); };
        slide.still = () => { el.classList.add("cr-still"); lab.still?.(); };
      }
      if (el.querySelector("[data-lit]")) Object.assign(slide, reveal(el, data.rows.length - 1, {
        describe: step => data.rows[step].join(" · "),
      }));
      if (replay) {
        const allowed = { "'[12'": "44, 48–57, 93, 256, 257", "'[12,'": "48–57, 257", "'[12]'": "260" };
        for (const row of visual.querySelectorAll("[data-probe]")) {
          const input = row.getAttribute("data-probe");
          row.addEventListener("focus", () => { takeaway.textContent = `${input}  ·  Allowed IDs: ${allowed[input]}`; });
          row.addEventListener("blur", () => { takeaway.textContent = data.take; });
          row.addEventListener("click", () => row.focus({ preventScroll: true }));
        }
        takeaway.setAttribute("aria-live", "polite");
        slide.enter = () => { el.classList.remove("cr-still"); takeaway.textContent = data.take; };
        slide.still = () => { el.classList.add("cr-still"); takeaway.textContent = data.take; };
      }
      return Object.assign(slide, { group, notes: data.notes.join("\n") });
    }
    return { frame, label, wire, point, ring, figure, ink, phase, edge, bracket, state, rule, probes,
      line, slot, guide, run, span, sets, region, enclosure };
  };
  const theme = {
    base: [7, 14, 25],
    pal: ["#123346", "#12233b", "#072835", "#142b44"],
    grid: [127, 210, 226, 0.025, 0.045],
    accent: ["#65efdc", "#269f9b", "#b7fff4", "#16726f"],
    cell: 52,
    ang: 0,
    prog: [0],
  };
  const fonts = new URL("fonts/", document.querySelector('script[src$="/runtime.js"]').src);
  window.CracktroDeck.create({
    frameAnimations: true,
    presentation: { layouts: ["grid", "spatial"], defaultLayout: "grid" },
    spatial: {
      panels: {
        "nullable-number": { breakBefore: true },
        "earley-closure": { breakBefore: true },
        "measured-replay": { breakBefore: true },
        "unbounded-obligations": { breakBefore: true },
        "shared-edges": { breakBefore: true },
        "dense-slices": { breakBefore: true },
        "slice-tree": { breakBefore: true },
        "maskbench": { breakBefore: true },
        "forced-boundary": { breakBefore: true },
      },
    },
    scheme: "light",
    skins: { science: { ...window.CracktroDeck.skins.science, sound: { volume: .8, ui: 0 } } },
    skin: "science",
    width: 1920,
    height: 1080,
    css,
    themes: {
      intro: { ...theme, pal: ["#0f494e", "#103340", "#0c3047", "#122839"] },
      story: theme,
      finale: { ...theme, accent: ["#ffb578", "#b96d34", "#ffe1c8", "#864922"] },
    },
    bands: {},
    last: "finale",
    sound: window.CracktroDeck.synth({
      muted: false, ui: false, whoosh: false,
      soundtrack: {
        // A common prefix forks twice; only the final branch descends to the root.
        seed: 59008, bpm: 102, key: "A", scale: "dorian",
        motifs: {
          branch: { degrees: [5, 8, null, 9, 6, null, 5, null] },
          extend: { degrees: [5, 8, null, 9, 10, 12, null, 9] },
          merge: { degrees: [5, 8, null, 9, 5, 3, 2, 1] },
          root: { degrees: [1, null, 3, null, null, 7, null, 3] },
          echo: { degrees: [null, null, 12, null, null, 10, null, 9] },
          prune: { degrees: [null, null, 12, null, null, 8, null, null] },
        },
        layers: {
          signal: { instrument: "bloom", motif: ["branch", "extend", "branch", "merge"], everyBars: 2, gain: .073 },
          floor: { instrument: "bass", motif: "root", transpose: -12, beats: .5, gain: .023, cutoff: 480 },
        },
        bands: {
          story: { reply: { instrument: "glass", motif: ["echo", "prune"], everyBars: 2, sync: "deck", gain: .006 } },
          finale: { resolve: { instrument: "pad", notes: [45, 52, 60], gain: .03 } },
        },
      },
    }),
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      faces: [
        { family: "Mona Sans", src: `url("${fonts}MonaSansVF.woff2") format("woff2")`, weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: `url("${fonts}MonaspaceNeonVF.woff") format("woff")`, weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
    kit,
  });
})();
