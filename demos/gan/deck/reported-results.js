window.CracktroDeck.slide({
  id: "reported-results",
  scope: true,
  css: `
    .gan-results-art .rr-rule { fill:none; stroke:var(--gan-rule); stroke-width:2; }
    .gan-results-art .rr-rank-rule { stroke-dasharray:5 8; }
    .gan-results-art .rr-label { font-size:24px; }
    .gan-results-art .rr-data { font-size:28px; font-weight:750; }
    .gan-results-art .rr-rank { font-size:42px; font-weight:800; }
    .gan-results-art .rr-axis { font-size:22px; }
    .gan-results-art .rr-gan { color:var(--gan-model); }
    .gan-results-art .rr-other { color:var(--gan-data); }
    .gan-results-art .rr-gan text, .gan-results-art .rr-other text { fill:currentColor; }
    .gan-results-art .rr-path { fill:none; stroke:currentColor; stroke-width:9; stroke-linecap:round; }
    .gan-results-art .rr-point { fill:currentColor; stroke:var(--gan-bg); stroke-width:3; }
    .gan-results-art .rr-whisker { fill:none; stroke:currentColor; stroke-width:4; }
    .gan-results-art .rr-stage:not([data-revealed]) { visibility:hidden; }
    .gan-results-art [data-revealed] .rr-path {
      stroke-dasharray:1; animation:rr-trace 650ms ease-out both;
    }
    .gan-results-art [data-revealed] .rr-whisker {
      transform-box:fill-box; transform-origin:center;
      animation:rr-spread 500ms ease-out both;
    }
    @keyframes rr-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes rr-spread { from { transform:scaleX(.05); } to { transform:scaleX(1); } }
    :is(.cr-still,.still,.motion-off) .gan-results-art [data-cr-chart-mark] { animation:none !important; }
    @media (prefers-reduced-motion: reduce) {
      .gan-results-art [data-cr-chart-mark] { animation:none !important; }
    }
    .gan-results-source { display:flex; flex-wrap:wrap; gap:.3em 1em; align-items:baseline; }
    .gan-results-source a { color:var(--gan-gold); text-underline-offset:.2em; }
    .gan-results-source a:focus-visible { outline:3px solid var(--gan-gold); outline-offset:5px; }
  `,
  build: ({ h, s, stepper, frame }) => {
    const text = (x, y, label, cls, anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, label);
    const rule = (d, cls = "rr-rule") => s("path", { d, class: cls });
    const mark = (tag, attrs) => s(tag, { ...attrs, "data-cr-chart-mark": "" });
    const point = (x, y, gan, r) => gan
      ? mark("path", { class: "rr-point", d: `M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}z` })
      : mark("circle", { class: "rr-point", cx: x, cy: y, r });
    const plot = (left, ticks, rows) => {
      const position = value => 242 + 462 * (value - ticks[0]) / (ticks.at(-1) - ticks[0]);
      return s("g", { transform: `translate(${left} 0)`, class: "rr-stage", "data-cr-chart": "" },
        rule("M242 451H704"),
        ...ticks.map(value => {
          const x = position(value);
          return s("g", {}, rule(`M${x} 445v12`), text(x, 483, String(value), "gan-mono gan-muted rr-axis", "middle"));
        }),
        ...rows.map(([name, mean, sem, gan], i) => {
          const y = 381 + i * 43, lo = position(mean - sem), hi = position(mean + sem);
          return s("g", { class: gan ? "rr-gan" : "rr-other" },
            text(0, y+9, name, "rr-label"),
            mark("path", { class: "rr-whisker", d: `M${lo} ${y-9}v18 M${lo} ${y}H${hi} M${hi} ${y-9}v18` }),
            point(position(mean), y, gan, 9),
            text(764, y+9, `${mean} ±${sem}`, "gan-mono rr-label", "end"));
        }));
    };
    const rankLabel = (x, y, name, gan, right = false) =>
      s("g", { class: gan ? "rr-gan" : "rr-other" },
        point(x, y, gan, 15),
        text(x + (right ? 30 : -30), y+10, name, "rr-data", right ? "start" : "end"));
    const rankLeft = s("g", { class: "rr-stage" },
      rankLabel(580, 113, "GAN", true),
      rankLabel(580, 217, "Deep GSN", false));
    const rankRight = s("g", { class: "rr-stage" },
      s("g", { class: "rr-gan" },
        mark("path", { class: "rr-path", pathLength: 1, d: "M580 113L1040 217" })),
      rankLabel(1040, 113, "Stacked CAE", false, true),
      rankLabel(1040, 217, "GAN", true, true));
    const mnist = plot(35, [210, 215, 220, 225, 230],
      [["GAN", 225, 2, true], ["Deep GSN", 214, 1.1, false]]);
    const tfd = plot(825, [1950, 2000, 2050, 2100, 2150, 2200],
      [["Stacked CAE", 2110, 50, false], ["GAN", 2057, 26, true]]);
    const art = s("svg", { class: "gan-art gan-results-art", viewBox: "0 0 1600 580", role: "img" },
      text(35, 41, "RANK BY REPORTED MEAN", "gan-mono gan-muted rr-label"),
      text(580, 45, "MNIST", "gan-mono gan-ink rr-data", "middle"),
      text(1040, 45, "TFD", "gan-mono gan-ink rr-data", "middle"),
      rule("M140 113H1460 M140 217H1460", "rr-rule rr-rank-rule"),
      text(35, 127, "#1", "gan-mono gan-ink rr-rank"),
      text(35, 231, "#2", "gan-mono gan-ink rr-rank"),
      s("g", { "data-cr-chart": "" }, rankRight, rankLeft),
      rule("M35 272H1565 M800 335V487 M35 514H1565"),
      text(35, 310, "GAUSSIAN PARZEN ESTIMATES OF MEAN TEST LOG-LIKELIHOOD · SEPARATE SCALES", "gan-mono gan-muted rr-label"),
      text(35, 348, "MNIST · REAL-VALUED DIGITS", "gan-mono gan-ink rr-label"),
      text(799, 348, "SEM across test examples", "gan-muted rr-axis", "end"),
      text(825, 348, "TFD · TORONTO FACE DATABASE", "gan-mono gan-ink rr-label"),
      text(1589, 348, "SEM across folds", "gan-muted rr-axis", "end"),
      mnist, tfd,
      text(35, 545, "Fit a Parzen density to generated samples; score held-out examples. Not exact likelihood.",
        "gan-ink rr-label"),
      text(35, 574, "Whiskers: ±1 standard error of the mean (SEM). Not a significance test.", "gan-muted rr-label"));
    const source = h("div", { class: "gan-results-source" },
      h("span", {}, "Goodfellow et al. (2014) · arXiv v1 · Table 1, p. 6"),
      h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=6", target: "_blank", rel: "noopener noreferrer",
        "aria-label": "Show evidence: Goodfellow et al. (2014), Table 1, PDF page 6 (opens in a new tab)" }, "Show evidence"));
    const el = frame("REPORTED RESULTS / 2014", "GAN ranks first on digits, second on faces",
      "The top two in Table 1, ranked separately on each dataset. The line tracks GAN’s rank, not its score.", art, source);
    const describe = [
      "On MNIST, GAN ranks first at 225 ±2; Deep GSN is second at 214 ±1.1. SEM is across test examples.",
      "On TFD, Stacked CAE ranks first at 2110 ±50; GAN is second at 2057 ±26. SEM is across folds.",
    ];
    return {
      el, group: "evidence",
      experience: { soundtrack: false },
      notes: "What: The paper fits a Gaussian Parzen density to generated samples, then scores held-out data.\nWhy: GAN drops from first on digits to second on faces in this table. That ordering is not a significance result or a universal winner.\nWhen: After the selected samples, reveal the two ranks in turn. Then ask what tests could separate coverage from discriminability.",
      ...stepper(2, { el, describe, onStep(i) {
        for (const stage of [rankLeft, mnist]) stage.toggleAttribute("data-revealed", i >= 1);
        for (const stage of [rankRight, tfd]) stage.toggleAttribute("data-revealed", i >= 2);
        art.setAttribute("aria-label", [
          "Rank by reported mean in Table 1 of the 2014 GAN paper. See separate scales for the estimates.",
          ...describe.slice(0, i),
          "The whiskers are standard errors, not a significance test. The Gaussian Parzen estimate is not exact likelihood.",
        ].join(" "));
      } }),
    };
  },
});
