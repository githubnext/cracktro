// One clock drives the whole radar
window.CracktroDeck.slide({
  id: "feature-animation-graph",
  css: `
    .ct-radar-board { display: grid; grid-template-columns: 42% 1fr; align-items: center; }
    .ct-radar-screen { position: relative; display: grid; place-items: center; height: 100%; background: radial-gradient(circle, #123831, #08151b 70%); }
    .ct-radar-dial { position: relative; width: 440px; aspect-ratio: 1; border: 2px solid #5fed8399; border-radius: 50%;
      background: linear-gradient(#438174, #438174) center / 100% 1px no-repeat,
        linear-gradient(#438174, #438174) center / 1px 100% no-repeat; }
    .ct-radar-ring { position: absolute; inset: var(--inset); border: 1px solid #438174; border-radius: 50%; }
    .ct-radar-dial::before { content: ""; position: absolute; inset: -15px; border-radius: 50%;
      background: repeating-conic-gradient(#94cfbe 0 .5deg, transparent .5deg 5deg); mask: radial-gradient(circle, transparent 67%, black 67%); }
    .ct-radar-bearing { position: absolute; left: 50%; top: 50%; color: #b9e7dc; font: 500 21px var(--mono);
      transform: translate(-50%, -50%) rotate(var(--bearing)) translateY(-256px) rotate(calc(-1 * var(--bearing))); }
    .ct-radar-arm { position: absolute; inset: 0; border-radius: 50%; transform: rotate(calc(var(--angle, 45) * 1deg));
      background: conic-gradient(transparent calc(360deg - var(--width, 72) * 1deg), #5fed8399 360deg); }
    .ct-radar-arm::before { content: ""; position: absolute; bottom: 50%; left: 50%; width: 4px; height: 50%; background: #8cffac; box-shadow: 0 0 18px #5fed83; }
    .ct-radar-arm::after { content: ""; position: absolute; inset: calc(50% - 9px); border-radius: 50%; background: #e6fff4; }
    .ct-radar-blip { position: absolute; left: 50%; bottom: calc(50% + var(--range, 76) * .5%); transform: translate(-50%, 50%);
      width: 26px; height: 26px; border-radius: 50%; background: #ffda82; box-shadow: 0 0 24px #ffb23c; }
    .ct-radar-blip::before { content: ""; position: absolute; inset: -30px; border: 4px solid #ffda82; border-radius: 50%;
      transform: scale(calc(.5 + var(--pulse, 1) * .5)); opacity: calc(.25 + var(--pulse, 1) * .75); }
    .ct-radar-api { padding: 18px 40px; display: grid; gap: 14px; }
    .ct-radar-api p { margin: 0; font-size: 27px; line-height: 1.3; }
    .ct-radar-api .ct-code { background: #0d1117; font-size: 24px; line-height: 1.28; padding: 14px 24px; }
    .ct-radar-api .ct-echo { color: #ffda82; }
  `,
  build: ({ h, head, em }) => {
    const context = {
      "--angle": "expr:beat * 45",
      "--width": "track:beam",
      "--range": "track:distance",
      "--pulse": "expr:1 - beat % 1",
    };
    const scan = { op: "Loop", params: { host: true }, context };
    /** @type {CracktroDeck.SlideGraph} */
    const graph = {
      operators: { scan },
      tracks: {
        version: 1, bpm: 120, rowsPerBeat: 4,
        tracks: {
          beam: [
            { row: 0, value: 36, interp: "smooth" },
            { row: 4, value: 72, interp: "smooth" },
            { row: 16, value: 24, interp: "smooth" },
            { row: 32, value: 36 },
          ],
          distance: [
            { row: 0, value: 48, interp: "linear" },
            { row: 4, value: 76, interp: "smooth" },
            { row: 16, value: 32, interp: "smooth" },
            { row: 32, value: 48 },
          ],
        },
      },
      cycleMs: 4000, stillMs: 500,
    };
    const dial = h("div", { class: "ct-radar-screen", role: "img",
      "aria-label": "A green radar beam turns 45 degrees per beat. The gold echo pulses on the beam as its distance and the beam width change." },
      h("div", { class: "ct-radar-dial", "aria-hidden": "true" },
        [12.5, 25, 37.5].map(inset => h("span", { class: "ct-radar-ring", "--inset": `${inset}%` })),
        ["N", "E", "S", "W"].map((label, i) => h("span", { class: "ct-radar-bearing", "--bearing": `${90 * i}deg` }, label)),
        h("div", { class: "ct-radar-arm" }, h("div", { class: "ct-radar-blip", id: "radar-echo",
          ambient: window.location?.protocol === "file:" ? false : "pulse" }))
      )
    );
    const el = h("section", { class: "slide ct features" },
      head("Features · animation graph", ["One clock drives ", em("the whole radar")],
        "A host Loop writes numbers to CSS variables on this slide. CSS turns them into motion."),
      h("div", { class: "ct-demo ct-radar-board" }, dial,
        h("div", { class: "ct-radar-api" },
          h("div", { class: "ct-demo-label" }, "graph.operators.scan"),
          h("pre", { class: "ct-code" },
            '{\n  op: "Loop", params: { host: true },\n  context: {\n',
            Object.entries(context).map(([name, binding], i) =>
              h("b", { class: i < 2 ? "" : "ct-echo" }, `    "${name}": "${binding}",\n`)),
            "  }\n}"),
          h("p", {}, h("code", {}, "track:"), " sets beam width and echo distance.", h("br", {}),
            h("code", {}, 'ambient: "pulse"'), " keeps the echo glowing after the sweep stops."),
          h("pre", { class: "ct-code" }, "transform: rotate(calc(", h("b", {}, "var(--angle, 45)"), " * 1deg));")
        )
      )
    );
    return {
      id: "feature-animation-graph",
      group: "features",
      el,
      ...(window.location?.protocol === "file:" ? { loop: "legacy" } : { graph }),
      reading: { blocks: [
        { type: "text", text: "Return graph on the slide. The Loop operator targets the slide element with host: true. Each context entry binds a CSS variable to a named track or a numeric expression." },
        { type: "code", text: JSON.stringify(graph, null, 2) },
        { type: "text", text: "At 120 BPM and four rows per beat, row 4 lands at 500 ms. The beam is 72 degrees wide and the echo sits 76% of the way out. The angle is 45 degrees and the pulse is at full strength. This is the still frame for reduced motion and export." },
        { type: "code", text: "transform: rotate(calc(var(--angle, 45) * 1deg));" },
      ] },
      notes:
        "What: Follow the gold echo as the simulated radar beam turns. Two tracks shape the first sweep; two expressions keep turning and pulsing on the beat.\nWhy: The worker samples all four values together. CSS supplies units and draws the result without a tick callback.\nWhen: Use this pattern when several elements must stay in sync. Each turn takes four seconds. The cycle cap limits playback, but the tracks hold their final keys rather than restarting.",
    };
  },
});
