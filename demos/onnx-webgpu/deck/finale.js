window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .slide.factory.finale { background-color: var(--paper); }
    .finale-line { display: block; width: 100%; }
    .finale-line .finale-phase { font: 650 24px ui-monospace, monospace; }
    .finale-line .finale-metric { fill: var(--ink); font: 720 54px system-ui, sans-serif; letter-spacing: -.04em; }
    .finale-line .finale-mark { fill: var(--paper); font: 750 30px ui-monospace, monospace; }
    .finale-line [data-decode][aria-hidden="true"] { visibility: hidden; }
    .finale[data-step="2"] .finale-arrival { animation: finale-arrival .45s ease-out both; }
    .finale-line .finale-arrival:nth-child(2) { animation-delay: .13s; }
    .finale-line .finale-arrival:nth-child(3) { animation-delay: .26s; }
    .finale-repairs { display: grid; grid-template-columns: 1fr 1fr; gap: 96px; padding: 0 42px; }
    .finale-repair { border-top: 3px solid var(--old); padding-top: 16px; }
    .finale-repair[data-stage="decode"] { grid-column: 2; border-color: var(--active); }
    .finale-repair p { margin-bottom: 12px; }
    .finale-repair a { color: var(--active); text-underline-offset: .2em; }
    .finale .finale-repair-links { display: grid; justify-items: start; gap: 4px; font-size: 24px; }
    .finale-repair a:focus-visible { outline: 3px solid var(--old); outline-offset: 4px; }
    .finale-caption { padding-left: 42px; }
    @keyframes finale-arrival { from { opacity: 0; transform: translateX(-36px); } }
    .cr-still.finale[data-step="2"] .finale-arrival,
    .still .finale[data-step="2"] .finale-arrival,
    .motion-off .finale[data-step="2"] .finale-arrival { animation: none; }
    @media (prefers-reduced-motion: reduce) { .finale[data-step="2"] .finale-arrival { animation: none; } }
  `,
  build({ h, s, stepper, factoryGraph }) {
    const path = "https://github.com/microsoft/onnxruntime/pull/";
    const repair = (stage, cue, links) => h("div", { class: "finale-repair", "data-stage": stage },
      h("p", {}, cue),
      h("div", { class: "finale-repair-links" },
        links.map(([n, name]) => h("a", { href: path + n }, `${name} · #${n}`))));
    const prefill = repair("prefill", "Check precision and the prompt kernel.",
      [[34489, "Widen attention sums (accuracy)"], [34613, "Enable chunked prefill"], [34687, "Keep scan state in vectors"]]);
    const decode = repair("decode", "Check repeated reads and the kernel shape.",
      [[34501, "Share cached keys and values"], [34589, "Select draft candidates locally"], [34719, "Reuse small-batch verification weights"]]);
    const text = (x, y, value, cls) => s("text", { x, y, class: cls, "text-anchor": "middle" }, value);
    const tile = (x, y, size, cls) => s("rect", { x, y, width: size, height: size, rx: 9, class: cls });
    const tokens = s("g", { "data-decode": "" }, [1035, 1255, 1475].map((x, i) =>
      s("g", { class: "finale-arrival" }, tile(x - 39, 222, 78, "new"),
        text(x, 272, String(i + 2), "finale-mark"))));
    const cadence = s("g", { "data-decode": "" },
      s("path", { class: "wire", d: "M831 368v28h188v-28m32 0v28h188v-28m32 0v28h188v-28" }),
      text(1145, 443, "DECODE  /  REPEAT", "finale-phase new"),
      text(1145, 506, "Tokens per second", "finale-metric"));
    const art = s("svg", { class: "finale-line", viewBox: "0 35 1704 495", role: "img" },
      s("path", { class: "cell", d: "M77 302H1583a27 27 0 0 1 0 54H77a27 27 0 0 1 0-54Z" }),
      Array.from({ length: 19 }, (_, i) =>
        s("circle", { cx: 97 + i * 81, cy: 329, r: 12, class: "cell" })),
      s("path", { class: "cell", d: "M100 121H650l98 66v115H100Z" }),
      s("path", { class: "wire warm-wire", d: "M100 121H650l98 66v115M100 302V121" }),
      text(373, 191, "PROMPT", "finale-phase old"),
      Array.from({ length: 8 }, (_, i) => tile(157 + i * 55, 227, 46, "old")),
      s("path", { class: "wire warm-wire", d: "M616 250h95m-16-16 16 16-16 16" }),
      s("path", { class: "wire", d: "M814 109v69m0 133v44" }),
      text(814, 88, "FIRST TOKEN", "finale-phase new"),
      tile(762, 196, 104, "new"), text(814, 259, "1", "finale-mark"),
      tokens,
      s("path", { class: "wire warm-wire", d: "M100 368v28h714v-28" }),
      text(457, 443, "PREFILL  /  ONCE", "finale-phase old"),
      text(457, 506, "Time to first token", "finale-metric"),
      cadence);
    const caption = h("p", { class: "factory-side-note finale-caption" });
    const el = h("section", { class: "slide factory finale" },
      h("p", { class: "factory-eyebrow" }, "Exit the factory / Field notes"),
      h("h2", {}, "Measure the wait you want to fix"),
      art, h("div", { class: "finale-repairs" }, prefill, decode), caption);
    const navigation = stepper(3, {
      el,
      describe: [
        "Before the first token, check numerical accuracy and which kernel handles the prompt.",
        "After the first token, check repeated reads and kernels that fit the decode shape.",
        "Measure time to first token and decode tokens per second separately.",
      ],
      onStep(step) {
        prefill.hidden = step !== 1;
        decode.hidden = step !== 2;
        for (const layer of [tokens, cadence]) layer.setAttribute("aria-hidden", String(step < 2));
        art.setAttribute("aria-label", step < 2
          ? "The prompt crosses one prefill stage and reaches the first token."
          : "The prompt crosses one prefill stage to the first token, then the repeating decode line delivers more tokens.");
        caption.textContent = step === 1 ? "Wider sums fix numerical error, not necessarily latency."
          : step === 2 ? "A faster kernel can leave decode throughput nearly unchanged. Each PR has its own baseline."
            : "Schematic, not a timing trace.";
      },
    });
    const experience = {
      graph: factoryGraph,
      soundtrack: {
        echo: { instrument: "bloom", motif: ["return", "feed"], beats: 1.5, everyBars: 4.5, gain: .065, cutoff: 850 },
      },
    };
    return { group: "finale", experience, ...navigation, el,
      notes: "What: One wait before the first token, then a cadence of generated tokens.\nWhy: Accuracy, kernel time, and user-visible waits measure different things.\nWhen: Pick the user-facing metric before tuning and check it again on the same workload." };
  },
});
