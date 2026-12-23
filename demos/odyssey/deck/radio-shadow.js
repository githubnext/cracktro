window.CracktroDeck.slide({
  id: "radio-shadow",
  scope: true,
  css: `
    .shadow-probe { transition: transform .68s cubic-bezier(.22,.7,.25,1); }
    [data-step="1"] .shadow-probe { transform: translateX(474px); }
    [data-step="2"] .shadow-probe { transform: translateX(948px); }
    .ody .shadow-choice { font: 650 19px system-ui, sans-serif; }
    .ody .shadow-tick { fill: var(--muted); font: 700 18px ui-monospace, monospace; }
    .ody .shadow-value { font: 800 30px ui-monospace, monospace; }
    .shadow-bar { transform-box: fill-box; transform-origin: center bottom; animation: shadow-grow .56s cubic-bezier(.2,.6,.25,1) both; }
    .ody-show[aria-hidden="true"] .shadow-bar { animation: none; }
    @keyframes shadow-grow { from { transform: scaleY(0); } to { transform: none; } }
    .cr-still .shadow-probe, .motion-off .shadow-probe { transition: none; }
    .cr-still .shadow-bar, .motion-off .shadow-bar { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .shadow-probe { transition: none; }
      .shadow-bar { animation: none; }
    }
  `,
  experience: {
    soundtrack: {
      sideband: { instrument: "pad", notes: [67], cutoff: 1400, bind: {
        gain: { source: "--bandwidth", input: [40, 120], range: [0, .032], smooth: .18 },
      } },
    },
  },
  build({ art, text, mono, rect, path, disc, g, at, draw, building, laptop, tower, film, photo, see, frame }) {
    const rates = [120, 40, 120];
    const stops = ["OPEN STREET", "RADIO SHADOW", "BACK IN RANGE"];
    const xs = [246, 720, 1194];
    const base = 440;
    const unit = 70 / 120;
    const top = rate => base - rate * unit;
    const summaries = [
      "A laptop starts on the open street with a clear line of sight to the base station. Below its stop, the bandwidth bar rises from zero to 120 KB/s, the video plays full frames and the web page shows its full image.",
      "Behind the city block the line of sight is blocked. The bar under this stop stands at 40 KB/s beside a dashed outline of the missing bandwidth. The same drop costs each app something different: the video frames turn blocky, while the web page shows a smaller image inside the outline of the full one.",
      "Outside the shadow the line of sight returns. The bar is back at 120 KB/s and both apps return to full quality. The three columns keep the whole walk: high, low, high, with a different sacrifice per app in the shadow.",
    ];
    const visual = art(summaries[0], [
      rect(0, 12, 1440, 332, "cream", 12),
      mono(26, 48, "STREET MAP · CONCEPTUAL"),
      path("M720 64 82 298H1358Z", "mint"),
      path("M596 145H844L928 298H512Z", "peach"),
      path("M596 145 512 298M844 145l84 153", "warm-line dash"),
      at(720, 30, g({ transform: "scale(.46)" }, tower(0, 0))),
      mono(762, 62, "BASE STATION"),
      ...xs.map((x, i) => i === 1
        ? see(i, [draw(`M720 86V112`, "warm-line"), path("M708 100l24 24m0-24-24 24", "warm-line")], i)
        : see(i, draw(`M720 60L${x} 246`, "teal-line dash"), i)),
      building(596, 150, 248, 64, 36, "peach"),
      text(720, 207, "City block", "", "middle"),
      path("M96 280H1344", "line"),
      path("m1330 271 14 9-14 9", "line"),
      rect(0, 350, 1440, 248, "cream", 12),
      path(`M96 ${base}H1344`, "line"),
      path(`M96 ${top(120)}H1344M96 ${top(40)}H1344`, "thin dash"),
      text(84, base + 6, "0 KB/s", "shadow-tick", "end"),
      text(84, top(40) + 6, "40", "shadow-tick", "end"),
      text(84, top(120) + 6, "120", "shadow-tick", "end"),
      mono(26, 490, "VIDEO"),
      mono(26, 564, "WEB"),
      ...xs.map((x, i) => [
        disc(x, 280, 7, "ink"),
        mono(x, 334, stops[i], "middle", i === 1 ? "warm-text" : ""),
        i === 1 ? see(i, rect(x - 40, top(120), 80, top(40) - top(120), "", 0,
          { fill: "none", stroke: "var(--orange)", "stroke-width": 3, "stroke-dasharray": "8 8" })) : null,
        see(i, [
          rect(x - 40, top(rates[i]), 80, rates[i] * unit, `${i === 1 ? "orange" : "teal"} shadow-bar`, 3, { "data-cr-chart-mark": "" }),
          text(x + 52, Math.min(top(rates[i]) + 22, base - 12), String(rates[i]), `shadow-value ${i === 1 ? "warm-text" : "teal-text"}`),
        ]),
        see(i, g({ class: "arrival" }, [
          film(x - 80, 452, 160, 64),
          photo(x - 64, 466, 50, i === 1),
          photo(x + 8, 466, 50, i === 1),
          rect(x - 80, 526, 160, 64, "cream", 6, { stroke: "var(--ink)", "stroke-width": 2 }),
          rect(x - 80, 526, 160, 10, "ink", 0),
          i === 1
            ? [rect(x - 70, 544, 64, 40, "", 0, { fill: "none", stroke: "var(--orange)", "stroke-width": 2, "stroke-dasharray": "5 5" }),
              photo(x - 67, 563, 26)]
            : photo(x - 70, 544, 56),
          path(`M${x + 2} 552h66M${x + 2} 566h66M${x + 2} 580h44`, "thin"),
          i < 2 ? [
            text(x + 92, 491, i ? "softer frames" : "full frames", `shadow-choice ${i ? "warm-text" : "teal-text"}`),
            text(x + 92, 565, i ? "smaller image" : "full image", `shadow-choice ${i ? "warm-text" : "teal-text"}`),
          ] : null,
        ])),
      ]),
      g({ class: "shadow-probe" }, at(246, 280,
        disc(0, 0, 34, "ink"),
        laptop(-22, -19, .31),
      )),
    ], { "data-cr-chart": "radio-shadow-bandwidth" }, "0 0 1440 606");
    const slide = frame("The walk", "01 / Setting out", "Each app pays for the shadow differently",
      "Both apps share the laptop's one link. Each chooses what to give up.", visual,
      "Synthetic walk · Odyssey's high and low experiment settings, not measured street data", rates.length - 1);
    const announce = step => visual.setAttribute("aria-label", summaries[step]);
    return {
      ...slide,
      enter(dir) { slide.enter(dir); announce(slide.steps()[0]); },
      onNext() { const consumed = slide.onNext(); announce(slide.steps()[0]); return consumed; },
      onPrev() { const consumed = slide.onPrev(); announce(slide.steps()[0]); return consumed; },
      still() { slide.still(); announce(slide.steps()[0]); },
      describe: step => summaries[step],
      ambientInputs: () => ({ "--bandwidth": rates[slide.steps()[0]] }),
      notes: "What: An imagined walk uses the paper's high and low link settings.\nWhy: The drop gives apps a shared constraint, not a shared policy.\nWhen: After recovery, ask who should estimate the link and who should decide what to change.",
    };
  },
});
