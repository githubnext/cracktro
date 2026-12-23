window.CracktroDeck.slide({
  id: "radio-shadow",
  scope: true,
  css: `
    .shadow-probe { transition: transform .68s cubic-bezier(.22,.7,.25,1); }
    [data-step="1"] .shadow-probe { transform: translateX(474px); }
    [data-step="2"] .shadow-probe { transform: translateX(948px); }
    .ody .shadow-readout { font: 800 24px ui-monospace, monospace; }
    .cr-still .shadow-probe, .motion-off .shadow-probe { transition: none; }
    .motion-off .shadow-trace { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .shadow-probe { transition: none; }
    }
  `,
  experience: {
    soundtrack: {
      sideband: { instrument: "pad", notes: [67], cutoff: 1400, bind: {
        gain: { source: "--bandwidth", input: [40, 120], range: [0, .032], smooth: .18 },
      } },
    },
  },
  build({ art, text, mono, rect, path, disc, g, at, draw, building, laptop, tower, see, frame }) {
    const rates = [120, 40, 120];
    const stops = ["OPEN STREET", "RADIO SHADOW", "BACK IN RANGE"];
    const points = rates.map((rate, i) => ({ x: 246 + 474 * i, y: 445 - (rate - 40) * .75 }));
    const summaries = [
      "A laptop starts in the open at 120 KB/s. Three street stops align with their scenario samples below.",
      "Behind the city block the laptop drops to 40 KB/s. The trace retains the open-street sample at 120 KB/s.",
      "Outside the shadow the laptop returns to 120 KB/s. The trace holds all three samples: high, low, high.",
    ];
    const visual = art(summaries[0], [
      rect(0, 12, 1440, 332, "cream", 12),
      mono(26, 48, "STREET MAP · CONCEPTUAL"),
      path("M720 50 82 298H1358Z", "mint"),
      path("M596 145H844L928 298H512Z", "peach"),
      path("M596 145 512 298M844 145l84 153", "warm-line dash"),
      at(720, 48, g({ transform: "scale(.56)" }, tower(0, 0))),
      building(596, 132, 248, 80, 36, "peach"),
      path("M571 154h25", "line"),
      text(559, 161, "City block", "", "end"),
      path("M96 280H1344", "line"),
      path("m1330 271 14 9-14 9", "line"),
      rect(0, 350, 1440, 144, "cream", 12),
      mono(26, 477, "SCENARIO SAMPLES · KB/s"),
      ...points.map(({ x, y }, i) => [
        disc(x, 280, 7, "ink"),
        mono(x, 334, stops[i], "middle", i === 1 ? "warm-text" : ""),
        path(`M${x} 351V449`, "thin dash"),
        i ? see(i, draw(`M${points[i - 1].x} ${points[i - 1].y}L${x} ${y}`, "teal-line shadow-trace")) : null,
        see(i, [
          disc(x, y, 10, i === 1 ? "orange" : "teal"),
          text(x, y + (i === 1 ? 33 : -14), String(rates[i]), i === 1 ? "warm-text" : "teal-text", "middle"),
        ]),
      ]),
      g({ class: "shadow-probe" }, at(246, 280,
        disc(0, 0, 34, "ink"),
        laptop(-22, -19, .31),
        path("M0-41v7", "line"),
        rect(-81, -75, 162, 34, "cream", 17, { stroke: "var(--ink)", "stroke-width": 3 }),
        ...rates.map((rate, i) =>
          see(i, text(0, -50, `${rate} KB/s`, "shadow-readout", "middle"), i)),
      )),
    ]);
    const slide = frame("The walk", "01 / Setting out", "Bandwidth dips and then rebounds",
      "The same link weakens and recovers. Each app still has to decide what to give up.", visual,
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
