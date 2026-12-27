window.CracktroDeck.slide({
  id: "square-law",
  scope: true,
  build({ hbib, h, frame, art, text, label, rect, line, dot, reveal, plot, plotMark }) {
    const floor = 2.5;
    const reference = 5;
    const energy = volts => (volts / reference) ** 2;
    const x = volts => 120 + 730 * (volts - floor) / (reference - floor);
    const y = fraction => 374 - 292 * fraction;
    const modeled = dot(x(floor), y(energy(floor)), 12, "mint", plotMark);
    const guides = line("", "rule", { "stroke-dasharray": "6 7" });
    const prediction = text(1000, 172, "", "value sky");
    const answer = text(1000, 189, "", "big mint");
    const calculation = text(1000, 285, "", "value");
    const remaining = rect(1000, 334, 0, 24, "mint", 6);
    const slider = h("input", {
      id: "square-law-voltage", type: "range", min: floor, max: reference, step: 0.1, value: floor,
    });
    const output = h("output", { for: "square-law-voltage", "aria-live": "polite", "aria-atomic": "true" });
    const reset = h("button", { type: "button" }, "Reset voltage");
    const visual = art("Predict the switching energy at the selected voltage.", [
      rect(0, 14, 922, 442, "panel", 18),
      rect(950, 14, 490, 442, "panel", 18),
      plot("switching-energy", [
        label(40, 54, "ENERGY PER TRANSITION · % OF 5 V", "muted"),
        ...[0, 0.25, 0.5, 0.75, 1].flatMap(fraction => [
          line(`M${x(floor)} ${y(fraction)}H${x(reference)}`),
          label(100, y(fraction) + 7, String(fraction * 100), "muted", "end"),
        ]),
        ...[2.5, 3, 3.5, 4, 4.5, 5].map(volts =>
          label(x(volts), 410, volts.toFixed(1), "muted", "middle")),
        label(485, 441, "SUPPLY VOLTAGE (V)", "muted", "middle"),
        dot(x(reference), y(1), 8, "sky", plotMark),
        label(826, 70, "5 V REFERENCE", "sky", "end"),
        reveal(1, [
          line(`M${x(floor)} ${y(energy(floor))} Q${x(3.75)} ${y(0.5)} ${x(reference)} ${y(1)}`,
            "pulse draw", { pathLength: 1, ...plotMark }),
          guides, modeled,
        ]),
      ]),
      reveal(0, [
        label(1000, 78, "PREDICT · SAME CAPACITANCE", "sky"),
        prediction,
        text(1000, 236, "What energy is left?"),
        line("M1000 279H1390"),
        label(1000, 325, "2.5 V IS THE SLIDER FLOOR", "muted"),
        label(1000, 368, "THEN ADVANCE TO REVEAL", "muted"),
      ], 0),
      reveal(1, [
        label(1000, 78, "ENERGY LEFT · FIXED LOAD", "mint"),
        answer,
        label(1000, 225, "OF THE ENERGY AT 5 V", "muted"),
        calculation,
        rect(1000, 334, 390, 24, "sky", 6, { opacity: 0.22 }),
        remaining,
        label(1000, 405, "MODEL, NOT MEASUREMENTS", "muted"),
      ]),
    ]);

    let step = 0;
    const update = () => {
      const volts = Number(slider.value);
      const voltage = volts.toFixed(1);
      const fraction = energy(volts);
      const percent = `${Number((fraction * 100).toFixed(1))}%`;
      const px = x(volts), py = y(fraction);
      modeled.setAttribute("cx", px);
      modeled.setAttribute("cy", py);
      guides.setAttribute("d", `M${x(floor)} ${py}H${px}V${y(0)}`);
      remaining.setAttribute("width", 390 * fraction);
      prediction.textContent = `${voltage} V vs 5.0 V`;
      answer.textContent = percent;
      calculation.textContent = `(${voltage} ÷ 5.0)²`;
      slider.setAttribute("aria-valuetext", `${voltage} volts`);
      output.textContent = step ? `${voltage} V · ${percent} energy` : `${voltage} V`;
      const description = `At fixed capacitance, compare ${voltage} volts with 5 volts.`;
      visual.setAttribute("aria-label", step
        ? `${description} The selected point is at ${percent} of the switching energy at 5 volts.`
        : `${description} Predict what fraction of the switching energy is left.`);
    };
    slider.addEventListener("input", update);
    slider.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
        event.stopPropagation();
      }
    });
    reset.addEventListener("click", () => { slider.value = String(floor); update(); });
    const controls = [h("label", { for: "square-law-voltage" }, "Supply voltage"), slider, output, reset];
    update();

    const { el, enter, onNext, onPrev, still, steps, stepNav } = frame({
      kicker: "SWITCHING ENERGY",
      title: "What if we halve the voltage?",
      lead: "Keep the load the same. Predict how much energy one transition uses at 2.5 V instead of 5 V.",
      visual, focus: [0, 0, .64, 1],
      controls,
      source: [hbib("chandrakasan-1992", "CHANDRAKASAN ET AL. (1992)"), " · P. 474 EQ. 2 · P. 477 FIG. 2 (TREND ONLY)"],
      steps: ["The square-law curve appears. At the 2.5-volt floor, switching energy is 25 percent of the 5-volt reference; the slider moves the model point."],
      onStep(n) { step = n; update(); },
    });
    return {
      el, enter, onNext, onPrev, still, steps, stepNav,
      notes: "What: Hold capacitance fixed and ask for a prediction at the slider floor.\nWhy: The voltage ratio is squared, so half voltage leaves a quarter of the modeled switching energy.\nWhen: After moving the slider along the model curve, ask what lowering the supply does to timing.",
      group: "Mechanism",
    };
  },
});
