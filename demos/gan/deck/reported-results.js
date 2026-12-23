window.CracktroDeck.slide({
  id: "reported-results",
  scope: true,
  css: `
    .gan-results-art .rr-panel { fill:#211337; stroke:#594572; stroke-width:2; }
    .gan-results-art .rr-rule { fill:none; stroke:#65517e; stroke-width:2; }
    .gan-results-art .rr-guide { fill:none; stroke:#594572; stroke-width:2; stroke-dasharray:3 7; }
    .gan-results-art .rr-title { fill:#fcf4ff; font-size:54px; font-weight:800; }
    .gan-results-art .rr-row { font-size:28px; font-weight:750; }
    .gan-results-art .rr-value { font-size:34px; font-weight:800; }
    .gan-results-art .rr-label { fill:#d6c6e8; font-size:22px; }
    .gan-results-art .rr-winner { font-size:23px; font-weight:750; letter-spacing:.06em; }
    .gan-results-art .rr-note { fill:#2c2041; stroke:#806b58; stroke-width:2; }
    .gan-results-art .rr-note-head { fill:var(--gan-gold); font-size:25px; font-weight:750; letter-spacing:.012em; }
    .gan-results-art .rr-note-text { fill:#fbf0ff; font-size:25px; }
    .gan-results-art .rr-model { color:var(--gan-model); fill:var(--gan-model); }
    .gan-results-art .rr-baseline { color:var(--gan-data); fill:var(--gan-data); }
    .gan-results-art .rr-whisker { fill:none; stroke:currentColor; stroke-width:5; stroke-linecap:round; }
    .gan-results-art .rr-point { fill:currentColor; stroke:#211337; stroke-width:4; }
    .gan-results-art .rr-reveal { visibility:hidden; }
    .gan-results-art [data-revealed] .rr-reveal { visibility:visible; }
    .gan-results-art [data-revealed] .rr-whisker {
      transform-box:fill-box; transform-origin:center;
      animation:rr-spread 700ms cubic-bezier(.16,.76,.26,1) both;
    }
    .gan-results-art [data-revealed] .rr-point {
      transform-box:fill-box; transform-origin:center;
      animation:rr-register 500ms cubic-bezier(.16,.76,.26,1) both;
    }
    @keyframes rr-spread { from { transform:scaleX(0); opacity:.2; } to { transform:scaleX(1); opacity:1; } }
    @keyframes rr-register { from { transform:scale(.35); opacity:.2; } to { transform:scale(1); opacity:1; } }
    :is(.cr-still,.still,.motion-off) .gan-results-art .rr-mark { animation:none !important; }
    @media (prefers-reduced-motion: reduce) { .gan-results-art .rr-mark { animation:none !important; } }
    .gan-results-source { display:flex; flex-wrap:wrap; gap:.3em 1em; align-items:baseline; }
    .gan-results-source a { color:#ffe291; text-underline-offset:.2em; }
    .gan-results-source a:focus-visible { outline:3px solid #ffe291; outline-offset:5px; }
  `,
  build: ({ h, s, stepper, uid, url, frame }) => {
    const text = (x, y, label, cls, anchor = "start") =>
      s("text", { x, y, class: cls, "text-anchor": anchor }, label);
    const plots = [
      { dataset: "MNIST", detail: "REAL-VALUED HANDWRITTEN DIGITS", domain: [210, 230], tick: 5,
        comparison: ["Deep GSN", 214, 1.1], gan: [225, 2], sem: "SEM across test examples" },
      { dataset: "TFD", detail: "TORONTO FACE DATABASE", domain: [1900, 2200], tick: 50,
        comparison: ["Stacked CAE", 2110, 50], gan: [2057, 26], sem: "SEM across folds" },
    ];
    const panel = ({ dataset, detail, domain: [min, max], tick, comparison, gan, sem }, index) => {
      const position = value => 54 + 658 * (value - min) / (max - min);
      const ganLeads = gan[0] > comparison[1];
      const modelColor = "gan-model rr-model";
      const baselineColor = "gan-data rr-baseline";
      const row = (name, mean, uncertainty, y, isGan) => {
        const x = position(mean), lo = position(mean - uncertainty), hi = position(mean + uncertainty);
        const color = isGan ? modelColor : baselineColor;
        const markAttrs = { class: "rr-point rr-mark", "data-cr-chart-mark": "" };
        return s("g", { class: color },
          text(54, y - 37, name, `rr-row ${color}`),
          s("g", { class: "rr-reveal" },
            text(712, y - 37, `${mean} ±${uncertainty}`, `gan-mono rr-value ${color}`, "end"),
            s("path", { class: "rr-whisker rr-mark", "data-cr-chart-mark": "",
              d: `M${lo} ${y - 14}v28 M${lo} ${y}H${hi} M${hi} ${y - 14}v28` }),
            isGan
              ? s("path", { ...markAttrs, d: `M${x} ${y - 17}l17 17 -17 17 -17 -17z` })
              : s("circle", { ...markAttrs, cx: x, cy: y, r: 14 })));
      };
      return s("g", { transform: `translate(${16 + index * 802} 12)`, "data-cr-chart": "" },
        s("path", { class: "rr-panel", d: "M0 0H746L766 20V448H0Z" }),
        s("path", { d: "M618 0H746L766 20V103H670Z", fill: url("registration-dots") }),
        text(42, 70, dataset, "rr-title"),
        text(44, 108, detail, "gan-mono rr-label"),
        text(712, 68, ganLeads ? "GAN MEAN HIGHER" : `${comparison[0].toUpperCase()} MEAN HIGHER`,
          `gan-mono rr-winner rr-reveal ${ganLeads ? modelColor : baselineColor}`, "end"),
        s("path", { class: "rr-rule", d: "M42 132H724 M54 373H712" }),
        ...Array.from({ length: 1 + (max - min) / tick }, (_, i) => {
          const value = min + i * tick, x = position(value);
          return s("g", {},
            s("path", { class: "rr-guide", d: `M${x} 208v48 M${x} 303v48` }),
            s("path", { class: "rr-rule", d: `M${x} 365v16` }),
            text(x, 405, String(value), "gan-mono rr-label", "middle"));
        }),
        row("GAN", ...gan, 233, true),
        row(...comparison, 328, false),
        text(54, 435, `${dataset} SCALE →`, "gan-mono rr-label"),
        text(712, 435, sem, "rr-label", "end"));
    };
    const stages = plots.map(panel);
    const art = s("svg", { class: "gan-art gan-results-art", viewBox: "0 0 1600 580", role: "img" },
      s("defs", {}, s("pattern", { id: uid("registration-dots"), patternUnits: "userSpaceOnUse", width: 10, height: 10 },
        s("circle", { cx: 2, cy: 2, r: 1.5, fill: "#715187" }))),
      ...stages,
      s("path", { class: "rr-note", d: "M16 482H1564L1584 502V568H16Z" }),
      s("path", { d: "M17 483V567", stroke: "var(--gan-gold)", "stroke-width": 5 }),
      text(44, 519, "Reported 2014 · Gaussian Parzen estimate of mean test log-likelihood · not exact likelihood",
        "gan-mono gan-gold rr-note-head"),
      text(44, 552, "Whiskers: ±1 standard error of the mean (SEM). Not a significance test or proof of state of the art.",
        "rr-note-text"));
    const source = h("div", { class: "gan-results-source" },
      h("span", {}, "Goodfellow et al. (2014) · arXiv v1 · Table 1, p. 6"),
      h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=6", target: "_blank", rel: "noopener noreferrer",
        "aria-label": "Show evidence: Goodfellow et al. (2014), Table 1, PDF page 6 (opens in a new tab)" }, "Show evidence"));
    const el = frame("REPORTED RESULTS / 2014", "The GAN’s lead didn’t carry over",
      "Compare GAN with the strongest listed alternative on each dataset. The scales are separate.", art, source);
    const describe = [
      "On MNIST, GAN has the higher reported mean: 225 ±2 versus Deep GSN’s 214 ±1.1. SEM is across test examples.",
      "On TFD, Stacked CAE has the higher reported mean: 2110 ±50 versus GAN’s 2057 ±26. SEM is across folds.",
    ];
    return {
      el, group: "evidence",
      experience: { soundtrack: false },
      notes: "What: Compare the two highest reported means per dataset from Table 1, not a rerun.\nWhy: The ordering flips, and the whiskers are standard errors of different kinds, not a test of significance.\nWhen: Reveal MNIST, then TFD; keep the Parzen caveat visible when discussing either result.",
      ...stepper(2, { el, describe, onStep(i) {
        stages.forEach((plot, index) => plot.toggleAttribute("data-revealed", index < i));
        art.setAttribute("aria-label", [
          "2014 reported GAN comparisons on independent MNIST and TFD scales.",
          ...describe.slice(0, i),
          "These are Gaussian Parzen estimates of mean test log-likelihood, not exact likelihood, a significance test or proof of state of the art.",
        ].join(" "));
      } }),
    };
  },
});
