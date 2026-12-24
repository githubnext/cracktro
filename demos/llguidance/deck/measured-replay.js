window.CracktroDeck.slide({
  id: "measured-replay",
  scope: true,
  css: `
    .ll-figure .zoom { display: none; }
    .ll-figure [data-probe]:focus + .zoom,
    .ll-figure:not(:focus-within) [data-default-probe] + .zoom { display: block; }
    .ll-figure g[data-probe]:is(:focus,:hover) { outline: none; }
    .ll-figure [data-probe]:is(:focus,:hover) .hit-area { stroke: var(--cool); stroke-width: 3; }
    @keyframes align-masks { from { transform: translateY(var(--offset)); } to { transform: translateY(0); } }
    @media screen and (prefers-reduced-motion: no-preference) {
      html:not(.motion-off) :scope.active:not(.cr-still,.still) .mask-layer {
        animation: align-masks .9s ease-in-out .25s backwards paused;
      }
    }
  `,
  build({ frame, s, label, figure, probes, rule, slot }) {
    const data = {
      id: "measured-replay",
      chapter: "Measured",
      title: "Slicing changes none of the 261 bits here",
      lead: "LLMatcher 1.3.0 · replay.py checks both masks against an independent prefix test and checks EOS separately. Each mark is an enabled ID.",
      rows: [
        ["Prefix", "3 / ,4 / ] / 3,4] / ,] / ]0", "Total set bits"],
        ["'[12'", "111100", "14"],
        ["'[12,'", "100100", "11"],
        ["'[12]'", "000000", "1 · EOS only"]
      ],
      take: "At '[12]', all six probes read zero. Which ID can the sampler still choose?",
      notes: [
        "Read columns three and six at '[12': the bracket survives and the bracket followed by zero does not.",
        "A comma leaves us needing a digit. A close leaves only ID 260, the end-of-sequence marker outside our six probes.",
        "The XOR compares all 256 byte IDs, four extra strings and EOS. Zero differences tell us neither whether a slice fired nor how much time it saved.",
        "So far viability predicts every ordinary bit. Keep the byte vocabulary and change the alphabet the grammar describes."
      ],
      source: "python/llguidance/_lib.pyi",
      evidence: {
        kind: "run",
        title: "LLMatcher 1.3.0 · byte vocabulary",
        file: "replay.py",
        first: 1,
        mark: [1, 4],
        lines: [
          "off b'[12' 111100 14 False",
          "off b'[12,' 100100 11 False",
          "off b'[12]' 000000 1 True",
          "default b'[12' 111100 14 False",
          "default b'[12,' 100100 11 False",
          "default b'[12]' 000000 1 True"
        ],
        note: "Run the bundled replay.py with llguidance==1.3.0 to reproduce this projection; the source link describes the Python interface.",
        href: "https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi"
      }
    };

    const digits = Array.from({ length: 10 }, (_, i) => i + 48);
    const enabled = [[44, ...digits, 93, 256, 257], [...digits, 257], [260]];
    const x = id => 205 + id * 3.5;
    const probeIds = [51, 256, 93, 257, 258, 259];
    const visual = figure(data,
      label(16, 34, "prefix", 27, "soft", "start"),
      label(x(0), 34, "ID 0", 26, "soft", "start"),
      label(654, 34, "default + slices off", 28, "cool"),
      label(x(261), 34, "260", 26, "soft", "end"),
      label(1202, 34, "set", 26, "soft"), label(1324, 34, "Δ bits", 26, "soft"),
      label(1489, 34, "probes", 26, "soft"), label(1612, 34, "EOS", 26, "soft"),
      rule(6, 286, 1654, 286),
      data.rows.slice(1).map(([input, bits], i) => {
        const y = 85 + i * 76;
        const ids = enabled[i];
        const eos = Number(ids.includes(260));
        const row = s("g", { tabindex: 0, "data-probe": input, ...(i === 2 ? { "data-default-probe": "" } : {}), role: "button",
          "aria-label": `${input}: both ${bits}, EOS ${eos}, zero differences in 261 bits, enabled IDs ${ids.join(", ")}` },
          s("rect", { class: "hit-area", x: 4, y: y - 35, width: 1652, height: 70, fill: "transparent" }),
          label(16, y + 12, input, 36, "cool", "start"),
          ["warm", "cool"].map((color, k) => s("g", { class: "mask-layer", style: { "--offset": k ? "15px" : "-15px" } },
            s("rect", { x: x(0), y: y - 8, width: 261 * 3.5, height: 16, fill: "var(--soft)", "fill-opacity": .1 }),
            ids.map(id => s("rect", { x: x(id), y: y - 16, width: 3.5, height: 32, fill: `var(--${color})` })))),
          label(1202, y + 12, ids.length.toString(), 36), label(1324, y + 14, "0", 42, "cool"),
          label(1489, y + 11, bits, 33), label(1612, y + 12, String(eos), 36, eos ? "cool" : "soft"));
        return [row,
          s("g", { class: "zoom", "pointer-events": "none" },
            label(16, 343, input, 36, "cool", "start"), label(16, 391, `EOS 260: ${eos}`, 28, "soft", "start"),
            probes.map((token, j) => {
              const cx = 351 + 231 * j;
              return s("g", {}, slot(cx - 105, 307, 210, 106, bits[j] === "1" ? "cool" : "soft", bits[j] === "1" ? .12 : .02),
                label(cx, 343, `ID ${probeIds[j]}`, 26, "soft"),
                label(cx, 393, token, 35, "paper", "end"), label(cx + 55, 393, bits[j], 39, bits[j] === "1" ? "cool" : "soft"));
            }))];
      }));
    visual.setAttribute("role", "group");
    return frame(data, visual, 16, 40);
  },
});
