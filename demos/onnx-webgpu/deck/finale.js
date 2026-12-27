window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .factory.finale { background: var(--paper); gap: 18px; }
    .finale h2 { font-size: 64px; }
    .finale-chat { display: block; width: 100%; height: auto; overflow: visible; }
    .finale-chat .finale-bubble { fill: var(--panel); stroke: var(--rule); stroke-width: 3; }
    .finale-chat .finale-hatch { stroke: var(--rule); stroke-width: 3; opacity: .55; }
    .finale-chat .finale-blank { font: 650 21px ui-monospace, monospace; letter-spacing: .06em; fill: var(--dim); }
    .finale-chat .finale-prompt-line { fill: var(--rule); }
    .finale-chat .finale-sent { font-size: 17px; opacity: 0; --cr-tween: opacity .3s ease .4s; }
    .finale:not([data-step="0"]) .finale-sent { opacity: 1; }
    .finale[data-step="1"] .finale-sent.finale-later { opacity: 0; }
    .finale-chat .finale-gauge.finale-interval { stroke-width: 14; stroke-linecap: butt; }
    .finale-chat .finale-terminal { fill: var(--paper); stroke: var(--ink); stroke-width: 4; }
    .finale-chat .finale-terminal-label { font: 650 16px ui-monospace, monospace; fill: var(--ink); }
    .finale .finale-terminal, .finale .finale-terminal-label {
      opacity: 0; visibility: hidden; --cr-tween: opacity .3s ease, visibility .3s;
    }
    .finale:is(.active, .leaving):is([data-step="2"], [data-step="3"]) :is(.finale-terminal, .finale-terminal-label) {
      opacity: 1; visibility: visible;
    }
    .finale-chat .finale-blank-after, .finale:not([data-step="0"]) .finale-blank-before { visibility: hidden; }
    .finale:not([data-step="0"]) .finale-blank-after { visibility: visible; }
    .finale-chat .finale-caret {
      fill: var(--ink); transform: translateX(0);
      --cr-tween: transform .6s cubic-bezier(.45,0,.2,1);
    }
    .finale[data-step="1"] .finale-caret { transform: translateX(var(--first)); }
    .finale:is([data-step="2"], [data-step="3"]) .finale-caret { transform: translateX(var(--last)); }
    .finale-chat .finale-word {
      opacity: 0; transform: translateY(-34px);
      --cr-tween: opacity .3s ease var(--delay, 0s), transform .45s cubic-bezier(.2,.7,.2,1) var(--delay, 0s);
    }
    .finale-chat .finale-word[data-from="1"] { fill: var(--old); }
    .finale-chat .finale-word[data-from="2"] { fill: var(--active); }
    .finale:not([data-step="0"]) .finale-word[data-from="1"],
    .finale:is([data-step="2"], [data-step="3"]) .finale-word[data-from="2"] { opacity: 1; transform: translateY(0); }
    .finale-chat .finale-gauge {
      fill: none; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round;
      stroke-dasharray: 1; stroke-dashoffset: 1; --cr-tween: stroke-dashoffset .75s ease;
    }
    .finale-chat .finale-gauge[data-from="1"] { stroke: var(--old); }
    .finale-chat .finale-gauge[data-from="2"] { stroke: var(--active); --cr-tween: stroke-dashoffset 1.1s ease; }
    .finale-chat .finale-replay { fill: none; stroke: var(--ink); stroke-width: 5; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; --cr-tween: stroke-dashoffset .8s ease; }
    .finale-chat .finale-replay-head { fill: var(--ink); opacity: 0; --cr-tween: opacity .2s ease .7s; }
    .finale-chat .finale-replay-label { font: 650 20px ui-monospace, monospace; letter-spacing: .05em; fill: var(--ink); opacity: 0; --cr-tween: opacity .3s ease .5s; }
    .finale:not([data-step="0"]) .finale-gauge[data-from="1"],
    .finale:is([data-step="2"], [data-step="3"]) .finale-gauge[data-from="2"],
    .finale[data-step="3"] .finale-replay { stroke-dashoffset: 0; }
    .finale[data-step="3"] :is(.finale-replay-head, .finale-replay-label) { opacity: 1; }
    .finale-legend {
      display: grid; grid-template-columns: 486px minmax(0, 1fr); column-gap: 54px;
      margin: 10px 0 0 54px; row-gap: 14px;
    }
    .finale-metric {
      display: grid; gap: 6px; align-content: start; visibility: visible;
      --cr-tween: opacity .35s ease, transform .45s ease, visibility .45s;
    }
    .finale[data-step="0"] .finale-metric,
    .finale[data-step="1"] .finale-metric[data-from="2"] { opacity: 0; transform: translateY(16px); visibility: hidden; }
    .finale .finale-measure { margin: 0; font-size: 52px; line-height: 1; letter-spacing: -.045em; color: var(--ink); }
    .finale-unit { font: 650 21px/1.3 ui-monospace, monospace; letter-spacing: .045em; }
    .finale-metric[data-from="1"] .finale-unit { color: var(--old); }
    .finale-metric[data-from="2"] .finale-unit { color: var(--active); }
    .finale-detail { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; }
    .finale-detail > * { grid-row: 1; }
    .finale-leads[data-from="1"] { grid-column: 1; }
    .finale-leads[data-from="2"] { grid-column: 2; }
    .finale-leads {
      display: grid; gap: 10px; align-content: start; visibility: visible;
      --cr-tween: opacity .4s ease, transform .45s ease, visibility .45s;
    }
    .finale[data-step="0"] .finale-leads,
    .finale[data-step="1"] .finale-leads[data-from="2"],
    .finale[data-step="3"] .finale-leads { opacity: 0; transform: translateY(14px); visibility: hidden; }
    .finale-leads p { margin: 0; font: 650 18px/1.3 ui-monospace, monospace; letter-spacing: .05em; color: var(--dim); }
    .finale-links { display: flex; flex-wrap: wrap; gap: 6px 22px; }
    .finale-links a { color: var(--ink); font-size: 24px; text-underline-offset: .22em; }
    .finale-links a:focus-visible { outline: 3px solid var(--active); outline-offset: 4px; }
    .finale .finale-claim { font: 25px/1.3 system-ui, sans-serif; color: var(--dim); letter-spacing: 0; }
    .finale .finale-open {
      grid-column: 1 / -1; align-self: start; font-size: 34px; color: var(--dim);
      --cr-tween: opacity .3s ease;
    }
    .finale:not([data-step="0"]) .finale-open { opacity: 0; visibility: hidden; }
    .finale-rerun {
      grid-column: 1 / -1; align-self: start; display: grid; grid-template-columns: auto 1fr; gap: 6px 40px; align-items: baseline;
      padding: 20px 30px 22px; border: 2px solid var(--rule); border-radius: 16px; background: var(--panel);
      visibility: visible; --cr-tween: opacity .4s ease .35s, transform .55s cubic-bezier(.2,.7,.2,1) .35s, visibility .55s;
    }
    .finale:not([data-step="3"]) .finale-rerun { opacity: 0; transform: translateY(30px); visibility: hidden; }
    .finale .finale-action { margin: 0; font-size: 40px; font-weight: 720; letter-spacing: -.03em; color: var(--ink); }
    .finale .finale-baseline { margin: 0; font-size: 30px; color: var(--ink); }
    .finale .finale-baseline strong { color: var(--old); }
    .finale .finale-note { justify-self: end; color: var(--dim); font: 20px/1.3 ui-monospace, monospace; }
    .finale.still *, .finale.cr-still *, .still .finale *, .motion-off .finale * { --cr-tween: none !important; }
    @media (prefers-reduced-motion: reduce) { .finale * { --cr-tween: none !important; } }
  `,
  build({ h, s, stepper, preview }) {
    const prRoot = "https://github.com/microsoft/onnxruntime/pull/";
    const top = 146, tall = 50, gap = 20;
    const firstX = 540, firstW = 104;
    const widths = Array(7).fill(firstW);
    const words = [];
    let x = firstX + firstW + gap;
    for (const w of widths) { words.push([x, w]); x += w + gap; }
    const lastX = x - gap;
    const caretStart = 62;
    const ticks = [[firstX, 0], ...words].map(([wx]) => `M${wx} 250V276`).join("");
    const chat = s("svg", { class: "finale-chat", viewBox: "0 0 1704 306", role: "img" },
      s("defs", {}, s("pattern", { id: "finale-hatch", width: 18, height: 18, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
        s("line", { x1: 0, y1: 0, x2: 0, y2: 18, class: "finale-hatch" }))),
      s("path", { class: "finale-bubble", d: "M1196 6H1658Q1680 6 1680 28V56Q1680 78 1658 78H1640L1660 98L1610 78H1196Q1174 78 1174 56V28Q1174 6 1196 6Z" }),
      s("text", { x: 1200, y: 50, class: "finale-blank" }, "PROMPT"),
      [[1300, 200], [1514, 100], [1628, 30]].map(([px, pw]) => s("rect", { class: "finale-prompt-line", x: px, y: 34, width: pw, height: 16, rx: 8 })),
      s("path", { class: "finale-bubble", d: "M52 110H1606Q1634 110 1634 138V214Q1634 242 1606 242H76L40 266L50 242Q24 238 24 214V138Q24 110 52 110Z" }),
      s("rect", { x: caretStart - 8, y: top - 6, width: firstX - caretStart - 6, height: tall + 12, rx: 10, fill: "url(#finale-hatch)" }),
      s("text", { x: (caretStart + firstX) / 2, y: top + 32, class: "finale-blank finale-blank-before", "text-anchor": "middle" }, "NOTHING ON SCREEN YET"),
      s("text", { x: (caretStart + firstX) / 2, y: top + 32, class: "finale-blank finale-blank-after", "text-anchor": "middle" }, "BLANK UNTIL TOKEN 1"),
      s("rect", { class: "finale-word", "data-from": "1", x: firstX, y: top, width: firstW, height: tall, rx: 12 }),
      words.map(([wx, w], i) => s("rect", {
        class: "finale-word", "data-from": "2", x: wx, y: top, width: w, height: tall, rx: 12, style: `--delay: ${(0.1 + i * 0.13).toFixed(2)}s`,
      })),
      s("rect", {
        class: "finale-caret", x: caretStart - 14, y: top - 4, width: 7, height: tall + 8, rx: 3,
        style: `--first: ${firstX + firstW + 10 - caretStart + 14}px; --last: ${lastX + 10 - caretStart + 14}px`,
      }),
      s("path", { class: "finale-gauge", "data-from": "1", pathLength: 1, d: `M${caretStart - 8} 250V276H${firstX - 6}V250` }),
      s("path", { class: "finale-gauge", "data-from": "2", pathLength: 1, d: `M${firstX} 263H${lastX}${ticks}M${lastX} 250V276` }),
      s("circle", { class: "finale-terminal", cx: lastX, cy: 263, r: 8 }),
      s("text", { x: lastX, y: 241, class: "finale-terminal-label", "text-anchor": "middle" }, "END"),
      s("path", { class: "finale-replay", pathLength: 1, d: "M1640 176H1668Q1694 176 1694 150V112" }),
      s("path", { class: "finale-replay-head", d: "M1680 114L1694 92L1708 114Z" }),
      s("text", { x: 1580, y: 100, class: "finale-replay-label", "text-anchor": "end" }, "SAME PROMPT"),
      s("path", { class: "finale-gauge finale-interval", "data-from": "2", pathLength: 1, d: `M${words[1][0]} 263H${words[2][0]}` }),
      s("text", { x: caretStart - 8, y: 300, class: "finale-blank finale-sent" }, "SENT"),
      s("text", { x: (caretStart + firstX) / 2, y: 300, class: "finale-blank finale-sent", "text-anchor": "middle" }, "WAIT TO TOKEN 1"),
      s("text", { x: firstX, y: 300, class: "finale-blank finale-sent" }, "TOKEN 1"),
      s("text", { x: (words[1][0] + words[2][0]) / 2, y: 300, class: "finale-blank finale-sent finale-later", "text-anchor": "middle" }, "TIME BETWEEN TOKENS"),
      s("text", { x: (words[3][0] + lastX) / 2, y: 300, class: "finale-blank finale-sent finale-later", "text-anchor": "middle" }, "COUNT ARRIVALS PER SECOND"));
    const lead = (id, measure, unit) => [
      h("div", { class: "finale-metric", "data-from": id },
        h("h3", { class: "finale-measure" }, measure),
        h("p", { class: "finale-unit" }, unit)),
    ];
    const leads = (id, links, claim) => h("div", { class: "finale-leads", "data-from": id },
      h("p", {}, "PR LEADS · EACH AGAINST ITS OWN BASELINE"),
      h("div", { class: "finale-links" }, links.map(([pr, name]) =>
        h("a", { href: prRoot + pr, "aria-label": `${name}, pull request ${pr}` }, `#${pr} ${name}`))),
      h("p", { class: "finale-claim" }, claim));
    const leadBoxes = [
      leads("1", [[34489, "Wider sums"], [34613, "Chunked prefill"], [34687, "Vector scans"]],
        "#34489’s wider sums fix accuracy, not necessarily latency."),
      leads("2", [[34501, "Shared cache"], [34589, "Local TopK"], [34719, "Shared INT4 reads"]],
        "In #34589’s own benchmark, fewer TopK dispatches barely moved tokens per second."),
    ];
    const open = h("p", { class: "finale-open" }, "Someone says the answer feels slow. What is on their screen?");
    const rerun = h("div", { class: "finale-rerun" },
      h("p", { class: "finale-action" }, "Changed a kernel? Rerun the same prompt."),
      h("p", { class: "finale-baseline" }, "Measure the wait you meant to fix.  ", h("strong", {}, "Six PRs, six baselines: don’t add the gains.")));
    const el = h("section", { class: "slide factory finale" },
      h("p", { class: "factory-eyebrow" }, "Exit the factory / Read the reply"),
      preview(h("h2", {}, "Time the blank before token 1, then the gaps between tokens"), "title"),
      preview(chat, "visual"),
      h("div", { class: "finale-legend" },
        lead("1", "Time to first token", "INCLUDES PREFILL · ONCE PER PROMPT"),
        lead("2", "Tokens per second", "ARRIVALS PER SECOND · DECODE"),
        h("div", { class: "finale-detail" }, leadBoxes, open, rerun)),
      h("p", { class: "finale-note" }, "Schematic reply · no timescale"));
    const labels = [
      "A prompt has been sent and the reply bubble is still blank, with the cursor waiting at its start.",
      "The first token lands. An orange gauge spans from sending the prompt to that arrival: time to first token.",
      "The remaining tokens trickle in. A cyan gauge ticks off each arrival: one interval is the time between tokens; counting arrivals per second gives tokens per second. An outlined ring marks the end of the schematic reply.",
      "An arrow loops from the end of the reply back to the same prompt: rerun it after changing a kernel. An outlined ring marks the reply end. Six PRs, six baselines: don’t add the gains.",
    ];
    const hide = (item, hidden) => {
      item.inert = hidden;
      item.setAttribute("aria-hidden", String(hidden));
    };
    const metrics = [...el.querySelectorAll(".finale-metric")];
    const navigation = stepper(3, {
      el,
      describe: [
        "If nothing has appeared, measure time to first token. Wider sums fix accuracy, not necessarily latency.",
        "If the answer has started but trickles out, measure tokens per second. Fewer TopK dispatches barely moved that metric.",
        "Rerun the same prompt and measure the wait you meant to fix. Each pull request uses its own baseline; do not add the gains.",
      ],
      onStep(step) {
        chat.setAttribute("aria-label", `${labels[step]} Schematic reply, no timescale.`);
        metrics.forEach((item, i) => hide(item, step <= i));
        leadBoxes.forEach((item, i) => hide(item, step <= i || step === 3));
        hide(open, step !== 0);
        hide(rerun, step !== 3);
      },
    });
    return { group: "finale", ...navigation, el,
      graph: { soundtrack: {
        echo: { instrument: "bloom", motif: ["return", "feed"], beats: 1.5, everyBars: 4.5, gain: .065, cutoff: 850 },
      } },
      notes: "What: Read the user's screen: a blank before the first token is time to first token; slow gaps between tokens set tokens per second.\nWhy: Accuracy, kernel time and user-visible waits are different measures, and each PR compares with its own baseline.\nWhen: After changing a kernel, rerun the same prompt and measure the gap you set out to fix." };
  },
});
