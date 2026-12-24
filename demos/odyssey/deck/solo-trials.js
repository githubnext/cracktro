window.CracktroDeck.slide({
  id: "solo-trials",
  scope: true,
  experience: { soundtrack: false },
  css: `
    .solo-frame {
      transform-origin: 282px 196px;
      --cr-tween: transform .68s cubic-bezier(.22,.7,.25,1);
    }
    [data-step="1"] .solo-frame { transform: translate(135px, 30px) rotate(10deg); }
    .solo-spread {
      transform-box: fill-box;
      transform-origin: center;
      animation: solo-expand .54s .50s ease-out both paused;
    }
    .solo-mean { animation: solo-transfer .54s .50s ease-out both paused; }
    .solo-mean-label { animation: solo-land .20s 1.04s ease-out both paused; }
    .solo-overlap {
      transform-box: fill-box;
      transform-origin: center;
      animation: solo-expand .36s .84s ease-out both paused;
    }
    @keyframes solo-expand { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes solo-transfer {
      from { transform: translate(var(--from-x), var(--from-y)) rotate(10deg); }
      to { transform: translate(0, 0) rotate(0); }
    }
    @keyframes solo-land { from { opacity: 0; } to { opacity: 1; } }
    .ody-show[aria-hidden="true"] :is(.solo-spread,.solo-mean,.solo-mean-label,.solo-overlap),
    .cr-still :is(.solo-spread,.solo-mean,.solo-mean-label,.solo-overlap),
    html.motion-off :is(.solo-spread,.solo-mean,.solo-mean-label,.solo-overlap) { animation: none; }
    .cr-still .solo-frame, html.motion-off .solo-frame { --cr-tween: none; }
    .ody svg .solo-conclusion { font: 700 31px Georgia, serif; }
    .solo-evidence .cr-evb {
      width: 28px;
      height: 28px;
      margin-inline-start: 12px;
      vertical-align: middle;
      color: var(--teal);
      opacity: 1;
    }
    @media (prefers-reduced-motion: reduce) {
      .solo-frame { --cr-tween: none; }
      :is(.solo-spread,.solo-mean,.solo-mean-label,.solo-overlap) { animation: none; }
    }
  `,
  build({ hbib, art, text, mono, rect, path, disc, g, see, film, frame }) {
    const policies = [
      { name: "Adaptive video", mean: 14, sd: 6.5, row: 171, tone: "teal" },
      { name: "Fixed JPEG(99)", mean: 12, sd: 5.7, row: 283, tone: "ink" },
    ];
    const x = drops => 827 + drops * 22;
    const sharedLo = x(Math.max(...policies.map(({ mean, sd }) => mean - sd)));
    const sharedHi = x(Math.min(...policies.map(({ mean, sd }) => mean + sd)));
    const marks = policies.map(({ mean, sd, row, tone }) => {
      const lo = x(mean - sd), hi = x(mean + sd);
      return [
        path(`M${lo} ${row}H${hi}M${lo} ${row - 9}v18M${hi} ${row - 9}v18`,
          `${tone === "teal" ? "teal-line" : "line"} solo-spread`, { "data-cr-chart-mark": "" }),
        g({ transform: `translate(${x(mean)}, ${row})` },
          g({ class: "solo-mean", style: { "--from-x": `${417 - x(mean)}px`, "--from-y": `${226 - row}px` } },
            g({ transform: "scale(.52)" }, film(-48, -32, 96, 64, tone)),
            disc(0, 0, 5, tone))),
        text(x(mean), row - 30, String(mean), "number solo-mean-label", "middle"),
      ];
    });
    const setup = "A schematic film frame approaches its playback deadline during a brief bandwidth dip. The same test trace was replayed with adaptive video and fixed JPEG(99).";
    const result = "In the schematic, a frame misses the playback deadline. In the solo video trials on the same downward pulse, adaptive video dropped a mean of 14 frames per trial, with a standard deviation of 6.5. Fixed JPEG(99) dropped 12, with a standard deviation of 5.7. The gap was smaller than either standard deviation.";
    const visual = art(setup, [
      mono(0, 43, "PLAYBACK DEADLINE · SCHEMATIC"),
      rect(339, 79, 181, 240, "peach", 8),
      mono(429, 115, "DROPPED", "middle", "warm-text"),
      path("M0 196H505", "thin dash"),
      path("M339 79V319", "warm-line", { style: { strokeWidth: 6 } }),
      film(16, 164, 92, 64), film(125, 164, 92, 64),
      g({ class: "solo-frame" }, film(234, 164, 96, 64, "orange")),
      text(0, 372, "Miss the deadline,"),
      text(0, 403, "count a dropped frame."),

      path("M552 22V446", "thin"),
      mono(592, 43, "MEASURED MISSED FRAME DEADLINES PER TRIAL"),
      mono(592, 73, "SAME PROGRAMMED DIP"),
      [0, 8, 16, 24].map(tick => [
        path(`M${x(tick)} 99V339`, "thin"),
        mono(x(tick), 367, String(tick), "middle"),
      ]),
      policies.map(({ name, sd, row }) => [
        text(592, row - 6, name),
        see(1, mono(592, row + 24, `SD ${sd}`)),
        path(`M${x(0)} ${row}H${x(24)}`, "thin"),
      ]),
      see(1, [
        rect(sharedLo, 171, sharedHi - sharedLo, 112, "mint solo-overlap"),
        mono((sharedLo + sharedHi) / 2, 209, "WHISKER OVERLAP", "middle", "teal-text solo-mean-label"),
        marks,
        text(592, 413, "The gap is smaller than either standard deviation.", "solo-conclusion"),
        mono(592, 444, "DOT = MEAN · WHISKERS = ±1 STANDARD DEVIATION"),
      ]),
    ], { "data-cr-chart": "solo-video-drops", "data-ody-summary": result }, "0 0 1440 460");
    const slide = frame("05 / One app at a time",
      "Adapting did not cut video drops in the brief dip",
      "The same brief bandwidth dip tested two policies: switch quality when needed, or hold it fixed.",
      visual, [hbib("odyssey", "Noble et al."), " · Figure 10 · Solo video, downward pulse"], 1);
    const footer = slide.el.lastElementChild;
    footer.classList.add("solo-evidence");
    footer.append(window.CracktroDeck.evidence({
      kind: "markdown",
      title: "Odyssey solo video: downward pulse",
      file: "demos/odyssey/refresh/odyssey-paper.md",
      first: 29,
      lines: [
        "| Impulse down | 14 / 12 | 0.36 (0.02) | 0.76 / 0.76 |",
        "",
        "Figure 11 describes the adaptive web strategy as meeting the goal within experimental error, not as having all four means below 0.4 seconds. The means for Figure 10's Impulse-Down video comparison differ by only two frames; the corresponding standard deviations are 6.5 (Odyssey) and 5.7 (fixed JPEG(99)).",
      ],
      mark: [31],
      note: "The pinned evidence record points to the reported means and trial spread in Figure 10; the playback sketch is not a trace.",
      href: "https://github.com/githubnext/cracktro/blob/1a22f5413c4e2fc3cdec9cdff2c55e19758024e1/demos/odyssey/refresh/odyssey-paper.md?plain=1#L29-L31",
    }));
    return {
      group: "The experiments", ...slide,
      notes: "What: Compare adaptive video with fixed JPEG(99) on the same brief downward pulse.\nWhy: A late frame misses playback, and the trial-to-trial spread was larger than the difference in mean drops.\nWhen: Advance once to cross the deadline and reveal the measured comparison.",
    };
  },
});
