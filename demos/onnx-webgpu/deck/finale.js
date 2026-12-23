window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .slide.factory.finale { background-color: var(--paper); }
    .finale-stage { position: relative; margin-top: 44px; }
    .finale-line { display: block; width: 100%; }
    .finale-line .finale-phase { font: 650 24px ui-monospace, monospace; }
    .finale-line .finale-metric { fill: var(--ink); font: 720 60px system-ui, sans-serif; letter-spacing: -.04em; }
    .finale-line .finale-mark { fill: var(--paper); font: 750 30px ui-monospace, monospace; }
    .finale-line .finale-booth { fill: none; stroke: var(--rule); stroke-width: 4; stroke-linejoin: round; }
    .finale-line .finale-gate { fill: none; stroke: var(--active); stroke-width: 6; stroke-linejoin: round; }
    .finale-line .finale-loop { fill: none; stroke: var(--rule); stroke-width: 5; stroke-linecap: round; }
    .finale-line .finale-draw { stroke-dasharray: 1; }
    .finale-line .finale-tok, .finale-line .finale-pop { transform-box: fill-box; transform-origin: center; }
    .finale-plate {
      position: absolute; translate: -50% -100%; width: 146px; display: grid; gap: 1px;
      padding: 7px 9px 8px; border: 1px solid var(--rule); border-top: 3px solid var(--old);
      background: var(--panel); color: var(--ink); font-size: 22px; line-height: 1.12;
      text-decoration: none; text-align: center;
    }
    .finale-plate[data-stage="decode"] { border-top-color: var(--active); }
    .finale-plate .finale-pr { color: var(--dim); font: 19px ui-monospace, monospace; }
    .finale-plate .finale-tag { color: var(--old); font: 650 15px ui-monospace, monospace; letter-spacing: .06em; }
    .finale-plate:is(:hover, :focus-visible) span:nth-child(2) { text-decoration: underline; text-underline-offset: .18em; }
    .finale-plate:focus-visible { outline: 3px solid var(--active); outline-offset: 4px; }
    .finale-foot { margin-top: 28px; display: flex; justify-content: space-between; gap: 32px; align-items: baseline; }
    .finale-foot .factory-side-note { font-size: 30px; }
    .finale[data-step="3"] .finale-foot .factory-side-note { color: var(--ink); }
    .finale-foot .finale-note { color: var(--dim); font: 18px ui-monospace, monospace; white-space: nowrap; }

    .finale[data-step="0"] [data-from="1"], .finale:is([data-step="0"], [data-step="1"]) [data-from="2"] { visibility: hidden; }
    .finale:not([data-step="0"]) .finale-work { transform: translateX(620px); }
    .finale:is([data-step="2"], [data-step="3"]) .finale-plate[data-stage="prefill"] { opacity: .6; }
    .finale[data-step="3"] .finale-plate { opacity: .6; }
    .finale .finale-again { display: none; }
    .finale[data-step="3"] .finale-again { display: inline; }
    .finale[data-step="3"] .finale-first { display: none; }

    .finale[data-step="1"] .finale-plate[data-stage="prefill"],
    .finale[data-step="2"] .finale-plate[data-stage="decode"] { animation: finale-drop .45s ease-out both; }
    .finale[data-step="1"] .finale-plate[data-stage="prefill"]:nth-of-type(2),
    .finale[data-step="2"] .finale-plate[data-stage="decode"]:nth-of-type(5) { animation-delay: .1s; }
    .finale[data-step="1"] .finale-plate[data-stage="prefill"]:nth-of-type(3),
    .finale[data-step="2"] .finale-plate[data-stage="decode"]:nth-of-type(6) { animation-delay: .2s; }
    .finale:is([data-step="1"], [data-step="3"]) .finale-work { animation: finale-ride 1.5s cubic-bezier(.45,0,.3,1) .15s both; }
    .finale:is([data-step="1"], [data-step="3"]) .finale-ttft { animation: finale-draw 1.5s cubic-bezier(.45,0,.3,1) .15s both; }
    .finale:is([data-step="1"], [data-step="3"]) .finale-pop { animation: finale-pop .45s cubic-bezier(.2,1.4,.4,1) 1.55s both; }
    .finale[data-step="1"] .finale-metric[data-from="1"],
    .finale[data-step="2"] .finale-metric[data-from="2"] { animation: finale-rise .5s ease-out .2s both; }
    .finale[data-step="2"] .finale-tps { animation: finale-draw 1s ease-in-out both; }
    .finale[data-step="3"] .finale-tps { animation: finale-draw 1s ease-in-out 1.9s both; }
    .finale[data-step="2"] .finale-tok { animation: finale-roll var(--dur) linear both; }
    .finale[data-step="3"] .finale-tok { animation: finale-roll var(--dur) linear 1.9s both; }
    .finale[data-step="2"] .finale-tok:nth-of-type(2) { animation-delay: .4s; }
    .finale[data-step="2"] .finale-tok:nth-of-type(3) { animation-delay: .8s; }
    .finale[data-step="3"] .finale-tok:nth-of-type(2) { animation-delay: 2.3s; }
    .finale[data-step="3"] .finale-tok:nth-of-type(3) { animation-delay: 2.7s; }

    @keyframes finale-drop { from { opacity: 0; transform: translateY(-26px); } }
    @keyframes finale-ride { from { transform: translateX(0); } to { transform: translateX(620px); } }
    @keyframes finale-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes finale-pop { from { opacity: 0; transform: translateX(-60px) scale(.4); } }
    @keyframes finale-rise { from { opacity: 0; transform: translateY(18px); } }
    @keyframes finale-roll { 0% { opacity: 0; transform: translateX(var(--from)); } 12% { opacity: 1; } }
    .finale.cr-still *, .still .finale *, .motion-off .finale * { animation: none !important; }
    @media (prefers-reduced-motion: reduce) { .finale * { animation: none !important; } }
  `,
  build({ h, s, stepper, factoryGraph }) {
    const top = 60, height = 470, width = 1704;
    const path = "https://github.com/microsoft/onnxruntime/pull/";
    const plate = (stage, x, n, name, tag) => h("a", {
      class: "finale-plate", href: path + n, "data-stage": stage,
      "data-from": stage === "prefill" ? "1" : "2",
      "aria-label": `Pull request ${n}: ${name}${tag ? `, ${tag.toLowerCase()}` : ""}`,
      style: `left: ${(x / width * 100).toFixed(2)}%; top: ${((200 - top) / height * 100).toFixed(2)}%`,
    }, h("span", { class: "finale-pr" }, `#${n}`), h("span", {}, name), tag ? h("span", { class: "finale-tag" }, tag) : null);
    const prefillX = [262, 412, 562], decodeX = [975, 1125, 1275];
    const plates = [
      plate("prefill", prefillX[0], 34489, "Wider attention sums", "ACCURACY"),
      plate("prefill", prefillX[1], 34613, "Chunked prefill"),
      plate("prefill", prefillX[2], 34687, "Scan state in vectors"),
      plate("decode", decodeX[0], 34501, "Share cache reads"),
      plate("decode", decodeX[1], 34589, "Select drafts locally"),
      plate("decode", decodeX[2], 34719, "Reuse verifier weights"),
    ];
    const text = (x, y, value, cls, extra = {}) => s("text", { x, y, class: cls, "text-anchor": "middle", ...extra }, value);
    const tile = (x, y, size, cls = "") => s("rect", { x, y, width: size, height: size, rx: 9, class: cls });
    const booth = x => s("path", { class: "finale-booth", d: `M${x - 50} 330V205H${x + 50}V330` });
    const work = s("g", { class: "finale-work" },
      Array.from({ length: 8 }, (_, i) => tile(52 + (i % 4) * 25, 280 + Math.floor(i / 4) * 25, 22, "old")));
    const finals = [1420, 1520, 1620];
    const tokens = s("g", { "data-from": "2" }, finals.map((x, i) =>
      s("g", { class: "finale-tok", style: `--from: ${900 - x}px; --dur: ${((x - 900) / 520).toFixed(2)}s` },
        tile(x - 35, 260, 70, "new"), text(x, 306, String(i + 2), "finale-mark"))));
    const art = s("svg", { class: "finale-line", viewBox: `0 ${top} ${width} ${height}`, role: "img" },
      s("path", { class: "cell", d: "M30 330H1670a15 15 0 0 1 0 30H30a15 15 0 0 1 0-30Z" }),
      Array.from({ length: 21 }, (_, i) => s("circle", { cx: 45 + i * 81, cy: 345, r: 7, class: "cell" })),
      s("path", { class: "cell", d: "M30 200H150l20 30V330H30Z" }),
      s("text", { x: 100, y: 185, class: "finale-phase old", "text-anchor": "middle" },
        s("tspan", { class: "finale-first" }, "PROMPT"), s("tspan", { class: "finale-again" }, "SAME PROMPT")),
      prefillX.map(booth), decodeX.map(booth),
      s("path", { class: "finale-gate", d: "M662 330V215Q720 180 778 215V330" }),
      text(720, 168, "FIRST TOKEN", "finale-phase new"),
      s("path", { class: "finale-loop", d: "M1670 360c45 0 45 70 0 70H910c-45 0-45-70 0-70" }),
      s("path", { class: "finale-loop", d: "M896 349l14 11-14 11" }),
      work,
      s("g", { "data-from": "1" },
        s("path", { class: "wire warm-wire finale-draw finale-ttft", pathLength: 1, d: "M30 385v18H830v-18" }),
        s("g", { class: "finale-pop" }, tile(795, 260, 70, "new"), text(830, 306, "1", "finale-mark"))),
      s("g", { "data-from": "2" },
        s("path", { class: "wire finale-draw finale-tps", pathLength: 1, d: "M1670 360c45 0 45 70 0 70H910c-45 0-45-70 0-70" }),
        s("path", { class: "wire", d: "M896 349l14 11-14 11" })),
      tokens,
      text(430, 452, "PREFILL  ·  ONCE", "finale-phase old"),
      text(1290, 403, "DECODE  ·  REPEAT", "finale-phase new"),
      text(430, 510, "Time to first token", "finale-metric", { "data-from": "1" }),
      text(1290, 510, "Tokens per second", "finale-metric", { "data-from": "2" }));
    const caption = h("p", { class: "factory-side-note" });
    const el = h("section", { class: "slide factory finale" },
      h("p", { class: "factory-eyebrow" }, "Exit the factory / Field notes"),
      h("h2", {}, "Time the prompt and the stream as two different waits"),
      h("div", { class: "finale-stage" }, art, plates),
      h("div", { class: "finale-foot" }, caption, h("span", { class: "finale-note" }, "Schematic, not a timing trace")));
    const labels = [
      "The prompt waits in the hopper. Prefill stations sit before the first-token gate; decode stations sit on the repeating loop after it.",
      "The prompt rides once under three prefill stations to the first-token gate: time to first token.",
      "Tokens two to four roll around the decode loop under three decode stations: tokens per second.",
      "The same prompt runs the whole line again, so each wait is remeasured on the same workload.",
    ];
    const navigation = stepper(3, {
      el,
      describe: [
        "The prompt rides once through the prefill stations to the first token. The accuracy station fixes error, not necessarily latency.",
        "Later tokens roll through the decode stations on the repeating loop. Each pull request has its own baseline.",
        "The same prompt runs the line again: pick one wait and remeasure it on the same workload.",
      ],
      onStep(step) {
        art.setAttribute("aria-label", `${labels[step]} Schematic, not a timing trace.`);
        caption.textContent = [
          "Where would you start if an answer takes too long to appear?",
          "#34489: wider sums fix numerical error, not necessarily latency.",
          "#34589: TopK dispatches fell, yet decode barely moved. Each PR has its own baseline.",
          "Pick the wait you want to fix. Measure it again on the same workload.",
        ][step];
      },
    });
    const experience = {
      graph: factoryGraph,
      soundtrack: {
        echo: { instrument: "bloom", motif: ["return", "feed"], beats: 1.5, everyBars: 4.5, gain: .065, cutoff: 850 },
      },
    };
    return { group: "finale", experience, ...navigation, el,
      notes: "What: The prompt crosses prefill once to the first token; decode repeats for every later token.\nWhy: Each PR sits on the stage it changes, and accuracy, kernel time and user-visible waits measure different things.\nWhen: Pick one wait, time to first token or tokens per second, and remeasure it on the same workload." };
  },
});
