window.CracktroDeck.slide({
  id: "gust-lab",
  scope: true,
  build({ hbib, h, s, art, slide, label, text, line, rect, reveal, plot, plotMark, sea }) {
    const mean = 6, maxDeparture = 6;
    const transfer = wind => .31 * wind ** 2;
    const steady = transfer(mean), maxGain = transfer(mean + maxDeparture) - steady;
    const zero = 430;
    const origin = { transformOrigin: `${zero}px 0` };
    const arrow = (y, direction, cls) => line(
      `M${zero} ${y - 16}h${280 * direction}v-12l${20 * direction} 28l${-20 * direction} 28v-12H${zero}Z`,
      `${cls} bar`, { ...plotMark, style: origin },
    );
    const growArrows = (left, right) => s("g", {
      class: "grow", ...plotMark, style: { ...origin, transformBox: "view-box" },
    }, left, right);
    const windLoss = arrow(165, -1, "foam"), windGain = arrow(165, 1, "foam");
    const transferLoss = arrow(368, -1, "foam"), transferGain = arrow(368, 1, "lime");
    const lowWind = text(160, 119, "", "foam", "middle");
    const highWind = text(700, 119, "", "foam", "middle");
    const loss = text(160, 420, "", "foam", "middle");
    const gain = text(700, 420, "", "lime", "middle");
    const title = h("span", {}, "Do the gust and lull cancel out?");
    const lead = h("span", {}, "Use Gust size to set equal departures from 6 m/s. Predict the average transfer velocity.");
    const delta = text(1173, 384, "", "value lime delta", "middle");
    const result = text(1173, 431, "", "axis-label mist", "middle");
    const cancelled = rect(956, 177, 0, 32, "shelf", 0);
    const leftover = rect(956, 177, 0, 32, "lime", 0);
    const firstHalf = rect(956, 273, 0, 26, "lime", 0);
    const secondHalf = rect(956, 273, 0, 26, "lime", 0);
    const shares = line("", "rule");
    const lever = h("input", { id: "gust-size", type: "range", min: 0, max: maxDeparture, step: 1, value: 4 });
    const caption = h("label", { for: "gust-size" }, "Gust size: 4 m/s");
    const reset = h("button", { type: "button" }, "Reset");
    const status = h("output", { for: "gust-size", class: "sr-only", "aria-live": "polite" });
    const graphic = art("Compare a lull and a gust against steady wind.", [
      rect(0, 30, 874, 433, "deep", 16),
      plot("wind-offsets", [
        label(48, 77, "WIND CHANGE FROM STEADY · m/s", "foam"),
        lowWind, text(zero, 119, "0", "mist", "middle"), highWind,
        line("M95 165H765"), reveal(0, growArrows(windLoss, windGain)),
        line(`M${zero} 130V200`),
        label(zero, 221, "LULL  ←    6 m/s STEADY    →  GUST", "mist", "middle"),
      ]),
      line("M48 251H826"),
      reveal(0, [
        label(48, 299, "TRANSFER VELOCITY CHANGE · cm/h", "mist"),
        text(zero, 381, "Do the changes cancel?", "", "middle"),
      ], 0),
      reveal(1, [
        plot("transfer-offsets", [
          label(48, 299, "TRANSFER VELOCITY CHANGE · cm/h", "foam"),
          text(zero, 339, "0", "mist", "middle"),
          line("M95 368H765"),
          growArrows(transferLoss, transferGain),
          line(`M${zero} 344V397`),
          loss, gain,
        ]),
      ]),
      rect(906, 30, 534, 433, "deep", 16, { "data-result-card": "" }),
      label(956, 85, "SAME MEAN WIND · 6 m/s", "foam"),
      reveal(0, [
        label(956, 131, "EQUAL TIME IN LULL AND GUST", "mist"),
        text(956, 192, "Less, the same, or more?"),
        label(956, 272, "PICK A GUST SIZE BELOW", "mist"),
        label(956, 311, "THEN ADVANCE TO REVEAL", "foam"),
      ], 0),
      reveal(1, [
        label(956, 147, "CANCEL THE LULL LOSS", "mist"),
        line("M956 193H1390"),
        reveal(1, [cancelled, leftover]),
        label(956, 329, "SPLIT WHAT'S LEFT OVER TWO INTERVALS", "mist"),
        reveal(1, [shares, firstHalf, secondHalf]),
        delta,
        result,
      ]),
    ], "0 0 1440 486");
    let step = 0, wind;
    const update = () => {
      const d = Number(lever.value);
      const low = mean - d, high = mean + d;
      const lowTransfer = transfer(low), highTransfer = transfer(high);
      const k = (lowTransfer + highTransfer) / 2;
      const lost = steady - lowTransfer, gained = highTransfer - steady;
      const surplus = k - steady;
      caption.textContent = `Gust size: ${d} m/s`;
      lever.setAttribute("aria-valuetext", `${d} meters per second around the mean`);
      lowWind.textContent = d ? `−${d} → ${low} m/s` : `${low} m/s`;
      highWind.textContent = d ? `+${d} → ${high} m/s` : `${high} m/s`;
      const departure = d / maxDeparture;
      wind = { "--departure": departure, "--prediction": step ? 0 : 1, "--swell": step ? 0 : departure };
      windLoss.style.transform = windGain.style.transform = `scaleX(${departure})`;
      loss.textContent = d ? `LULL −${lost.toFixed(2)}` : "LULL 0.00";
      gain.textContent = d ? `GUST +${gained.toFixed(2)}` : "GUST 0.00";
      transferLoss.style.transform = `scaleX(${lost / maxGain})`;
      transferGain.style.transform = `scaleX(${gained / maxGain})`;
      const cardScale = 415 / maxGain;
      const cancelledWidth = lost * cardScale;
      const halfWidth = surplus * cardScale;
      const left = 956 + cancelledWidth;
      cancelled.setAttribute("width", String(cancelledWidth));
      leftover.setAttribute("x", String(left));
      leftover.setAttribute("width", String(2 * halfWidth));
      firstHalf.setAttribute("x", String(left));
      firstHalf.setAttribute("width", String(halfWidth));
      secondHalf.setAttribute("x", String(left + halfWidth + 4));
      secondHalf.setAttribute("width", String(halfWidth));
      shares.setAttribute("d", d ? `M${left} 212V267M${left + 2 * halfWidth} 212V256l4 11` : "");
      result.textContent = `${k.toFixed(2)} cm/h across both intervals`;
      delta.textContent = `${d ? "+" : ""}${surplus.toFixed(2)} cm/h vs steady`;
      title.textContent = !step ? "Do the gust and lull cancel out?"
        : d ? "The gust adds more than the lull takes away." : "No gust, no transfer surplus.";
      const winds = `Synthetic winds: equal time at ${low} and ${high} meters per second, compared with steady wind at 6.`;
      const outcome = d
        ? `The lull loses ${lost.toFixed(2)} and the gust gains ${gained.toFixed(2)} centimeters per hour relative to steady wind. The average is ${k.toFixed(2)}, or ${surplus.toFixed(2)} above steady.`
        : `With no gusts, the average matches steady wind at ${steady.toFixed(2)} centimeters per hour.`;
      graphic.setAttribute("aria-label", `${winds} ${step ? outcome : "Advance to compare transfer velocities."}`);
      status.textContent = step ? outcome : "";
    };
    lever.addEventListener("input", update);
    lever.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.stopPropagation();
    });
    reset.addEventListener("click", () => { lever.value = "4"; update(); });
    const controls = h("div", { class: "lever" }, caption, lever, reset, status);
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
      tag: "02 / Make a prediction", title,
      lead,
      visual: graphic, controls, focus: [0, 0, .61, 1],
      source: ["SYNTHETIC · ", hbib("wanninkhof-1992", "1992 SHORT-TERM FIT (EQ. 3)"), " · SCHMIDT NUMBER 660 · NOT A FLUX MEASUREMENT"],
      steps: ["The wind changes cancel, but squaring makes the gust's gain longer than the lull's loss. Average the two equal intervals to get the surplus."],
      onStep(n, _, { instant }) {
        step = n;
        if (instant) lever.value = "4";
        lead.textContent = n ? "Average the two transfer changes, not the two wind changes."
          : "Use Gust size to set equal departures from 6 m/s. Predict the average transfer velocity.";
        update();
      },
    }), graph: { soundtrack, inputs: () => wind }, notes: [
      "What: Set the gust size and ask whether equal wind changes cancel in modeled transfer velocity.",
      "Why: The shared zero shows why the gust adds more than the lull takes away when wind is squared.",
      "When: After revealing the surplus, turn to how the model coefficient was calibrated.",
    ].join("\n"), group: "The wind at the surface" };
  },
});
