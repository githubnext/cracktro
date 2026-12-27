window.CracktroDeck.slide({
  id: "gust-lab",
  scope: true,
  css: `
    .lever .choice { display: flex; gap: 15px; }
    [data-cr-prediction] :focus-visible { outline: 3px solid var(--foam); outline-offset: 6px; }
  `,
  build({ hbib, h, s, art, slide, label, text, line, rect, reveal, plot, graph, dot, sea }) {
    const mean = 6, maxDeparture = 6, ymax = 24;
    const transfer = wind => .31 * wind ** 2;
    const steady = transfer(mean);
    const sizes = Array.from({ length: maxDeparture + 1 }, (_, i) => i);
    const averages = sizes.map(d => (transfer(mean - d) + transfer(mean + d)) / 2);
    const bounds = { x: 73, y: 78, width: 764, height: 327 };
    const { x, y, axes } = graph({
      ...bounds, left: bounds.x, top: bounds.y, xmax: maxDeparture, ymax,
      xticks: sizes, yticks: [0, 6, 12, 18, 24],
    });
    const title = h("span", {}, "Do the gust and lull cancel out?");
    const lead = h("span");
    const highlight = line("", "rule dash", { style: { stroke: "var(--mist)" } });
    const marker = dot(0, 0, 9, "lime");
    const winds = text(1173, 116, "", "value foam", "middle");
    const legend = label(560, 40, "YOURS", "pink");
    const prompt = label(1173, 337, "← → PICK SIZE   ↑ ↓ SET HEIGHT", "mist", "middle");
    const guess = text(1173, 224, "", "pink", "middle");
    const difference = text(1173, 269, "", "", "middle");
    const delta = text(1173, 370, "", "value lime delta", "middle");
    const result = text(1173, 417, "", "axis-label mist", "middle");
    const lever = h("input", { id: "gust-size", type: "range", min: 0, max: maxDeparture, step: 1, value: 4 });
    const caption = h("label", { for: "gust-size" }, "Gust size: 4 m/s");
    const reset = h("button", { type: "button" }, "Reset");
    const commit = h("button", { type: "button" }, "Commit prediction");
    const viewBox = "0 0 1440 486";
    const chart = art("Predict average transfer velocity by gust size.", [
      plot("transfer-by-gust", [
        label(73, 40, "MEAN TRANSFER VELOCITY · cm/h", "mist"),
        label(837, 469, "GUST SIZE · m/s", "mist", "end"),
        ...axes,
        line(`M${x(0)} ${y(steady)}H${x(6)}`, "steady dash", { style: { strokeWidth: 2 } }),
        label(85, y(steady) + 31, "STEADY · 11.16", "foam"),
        highlight, reveal(1, marker),
        line("M492 33H549", "caution dash"), legend,
        reveal(1, [line("M679 33H736", "wind"), label(747, 40, "MODEL", "lime")]),
      ]),
      rect(906, 14, 534, 450, "deep", 16, { "data-result-card": "" }),
      label(1173, 54, "EQUAL TIME · 6 m/s MEAN", "mist", "middle"),
      winds,
      line("M945 151H1401"),
      guess, difference,
      reveal(0, [
        prompt,
        label(1173, 393, "NEXT STEP TO REVEAL", "foam", "middle"),
      ], 0),
      reveal(1, [line("M945 305H1401"), delta, result]),
    ], viewBox);
    chart.setAttribute("aria-live", "polite");
    chart.setAttribute("aria-atomic", "true");
    const graphic = s("svg", { viewBox, role: "group", "aria-label": "Gust experiment" }, chart);
    let wind;
    const sketch = window.CracktroSketch.prediction(graphic, {
      ...bounds, label: "Predict average transfer velocity", actual: averages.map(k => k / ymax),
      fallback: sizes.map(() => steady / ymax),
      color: "var(--pink)", modelColor: "var(--lime)", index: 4, initial: steady / ymax, step: .25 / ymax,
      describe: (i, value) => `Gust size ${i} meters per second: ${(value * ymax).toFixed(2)} centimeters per hour`,
      onChange: update,
    });
    function update({ index: d, values, revealed: step, committed, fallback }) {
      lever.value = String(d);
      commit.hidden = step;
      commit.textContent = committed ? "Revise prediction" : "Commit prediction";
      commit.disabled = !committed && values.every(v => v == null);
      prompt.textContent = committed ? "PREDICTION LOCKED" : "← → PICK SIZE   ↑ ↓ SET HEIGHT";
      legend.textContent = fallback ? "EXAMPLE" : "YOURS";
      const low = mean - d, high = mean + d;
      const k = averages[d];
      const surplus = k - steady;
      caption.textContent = `Gust size: ${d} m/s`;
      lever.setAttribute("aria-valuetext", `${d} meters per second around the mean`);
      winds.textContent = `${low} and ${high} m/s`;
      highlight.setAttribute("d", `M${x(d)} ${y(0)}V${y(ymax)}`);
      marker.setAttribute("cx", x(d));
      marker.setAttribute("cy", y(k));
      const departure = d / maxDeparture;
      wind = { "--departure": departure, "--prediction": step ? 0 : 1, "--swell": step ? 0 : departure };
      const marked = values[d] != null;
      const predicted = (values[d] * ymax).toFixed(2);
      guess.textContent = marked ? `${fallback ? "Example" : "Yours"}: ${predicted} cm/h` : step ? `Steady: ${steady.toFixed(2)} cm/h` : "Less, the same, or more?";
      const gap = k - Number(predicted);
      difference.textContent = !step ? (committed ? "What would explain a gap?" : "Tap the plot or draw a curve.")
        : !marked ? `Model: 0.31 × (36 + ${d}²)`
        : Math.abs(gap) < .005 ? "Matches the model to 0.01."
        : `Model ${Math.abs(gap).toFixed(2)} cm/h ${gap > 0 ? "higher" : "lower"}.`;
      result.textContent = `${k.toFixed(2)} cm/h across both intervals`;
      delta.textContent = `${d ? "+" : ""}${surplus.toFixed(2)} cm/h vs steady`;
      title.textContent = !step ? "Do the gust and lull cancel out?"
        : d ? "The gust adds more than the lull takes away." : "No gust, no transfer surplus.";
      const outcome = `${guess.textContent} ${difference.textContent} ${result.textContent}, ${delta.textContent}.`;
      const cue = committed ? "Prediction locked. Advance to reveal or revise." : "Predict the average, then advance to reveal.";
      chart.setAttribute("aria-label", `Synthetic winds: equal time at ${low} and ${high} meters per second. Steady transfer: 11.16 cm/h. ${step ? outcome : cue}`);
    }
    lever.addEventListener("input", () => sketch.select(Number(lever.value)));
    lever.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.stopPropagation();
    });
    reset.addEventListener("click", () => {
      const { revealed } = sketch.snapshot();
      sketch.reset();
      if (revealed) sketch.reveal();
    });
    commit.addEventListener("click", () => {
      if (sketch.snapshot().committed) sketch.revise();
      else sketch.commit();
    });
    const math = window.CracktroDeck.explain({
      title: "Why the gust adds more",
      text: "Wanninkhof (1992), Eq. 3 at Schmidt number 660. The two synthetic winds last equally long. Squaring cancels the opposite linear terms but keeps both squared gust sizes.",
      math: ["k = 0.31 * u^2", "average = 0.31 * ((6-d)^2 + (6+d)^2)/2", "average = 11.16 + 0.31 * d^2"],
    });
    const controls = h("div", { class: "lever" }, caption, lever, h("div", { class: "choice" }, commit, reset));
    for (const event of ["touchstart", "touchmove", "touchend"]) controls.addEventListener(event, e => e.stopPropagation(), { passive: true });
    const prediction = { source: "--prediction", range: [0, 1] };
    const departureVoice = {
      instrument: "pad", cutoff: 720,
      bind: { intensity: prediction, gain: { source: "--departure", range: [0, .028], smooth: .14 } },
    };
    const soundtrack = {
      mean: { ...sea.mean, bind: { intensity: prediction } },
      current: { instrument: "bass", motif: "current", everyBars: 3, transpose: -12,
        bind: { gain: { source: "--swell", range: [0, .016] } } },
      tide: { instrument: "bloom", motif: ["swell", "ebb", "swell", "spray"], everyBars: 3, cutoff: 950,
        bind: { gain: { source: "--swell", range: [0, .09] } } },
      lull: { ...departureVoice, notes: [50], pan: -.32 },
      gust: { ...departureVoice, notes: [64], pan: .32 },
    };
    return { ...slide({
      tag: "02 / Draw your prediction", title,
      lead,
      visual: graphic, controls, focus: [0, 0, .61, 1],
      source: ["SYNTHETIC · ", hbib("wanninkhof-1992", "1992 SHORT-TERM FIT (EQ. 3)"), " · SCHMIDT NUMBER 660 · NOT A FLUX MEASUREMENT"],
      steps: ["Why does the hatched gap appear? Squaring before averaging leaves both squared gust terms. Go back one step to revise."],
      onStep(n, _, { instant }) {
        if (instant) sketch.still();
        else if (n) sketch.reveal();
        else sketch.revise();
        if (n) lead.replaceChildren("Explain the hatched gap. Squaring adds 0.31 × gust size² above steady. Back to revise. ", math);
        else lead.textContent = "As gusts grow, how will average transfer change? Draw your prediction or tab to the plot.";
      },
    }), graph: { soundtrack, inputs: () => wind }, notes: [
      "What: Set the gust size and ask whether equal wind changes cancel in modeled transfer velocity.",
      "Why: Squaring the two synthetic winds leaves a surplus proportional to the squared gust size.",
      "When: After revealing the surplus, turn to how the model coefficient was calibrated.",
    ].join("\n"), group: "The wind at the surface" };
  },
});
