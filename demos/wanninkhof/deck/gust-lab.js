window.CracktroDeck.slide({
  id: "gust-lab",
  scope: true,
  build({ h, s, art, slide, label, text, line, rect, reveal, plot, trace, plotMark }) {
    const readout = label(52, 109, "", "mist");
    const result = text(950, 339, "", "value lime");
    const delta = label(950, 394, "", "lime");
    const gustPath = trace("", "wind");
    const gustBar = rect(949, 355, 356, 11, "lime bar", 5, {
      style: { transformOrigin: "949px 355px" }, ...plotMark,
    });
    const lever = h("input", { id: "gust-size", type: "range", min: 0, max: 6, step: 1, value: 4 });
    const caption = h("label", { for: "gust-size" }, "Gust size: 4 m/s");
    const reset = h("button", { type: "button" }, "Reset");
    const status = h("output", { for: "gust-size", class: "sr-only", "aria-live": "polite" });
    const graphic = art("Synthetic winds with equal time in each interval and the same mean. Advance to compare the transfer velocities.", [
      plot("matched-winds", [
        label(52, 56, "SYNTHETIC WIND HISTORY  /  EQUAL TIME SLICES", "foam"),
        readout,
        ...[0, 6, 12].flatMap(u => [
          line(`M92 ${411 - 22 * u}H838`),
          text(73, 418 - 22 * u, String(u), "axis-label mist", "end"),
        ]),
        label(96, 453, "EARLIER", "mist"), label(833, 453, "LATER", "mist", "end"),
        gustPath,
        line("M94 279H834", "steady dash"),
      ]),
      rect(907, 30, 499, 433, "deep", 16),
      label(950, 85, "SAME MEAN  /  6 m/s", "foam"),
      text(950, 145, "Which sea transfers more?"),
      reveal(1, [
        label(950, 196, "STEADY · CM/H", "foam"),
        text(950, 252, "11.16", "value foam"),
        label(950, 288, "VARIABLE · CM/H", "lime"),
        result, gustBar, delta,
      ]),
    ], "0 0 1440 486");
    let step = 0;
    const update = () => {
      const d = Number(lever.value);
      const low = 6 - d, high = 6 + d;
      const k = .31 * (36 + d * d);
      const change = Math.round(d * d / 36 * 100);
      caption.textContent = `Gust size: ${d} m/s`;
      lever.setAttribute("aria-valuetext", `${d} meters per second around the mean`);
      readout.textContent = `STEADY 6 m/s   /   VARIABLE ${low} ↔ ${high} m/s`;
      gustPath.setAttribute("d", `M94 ${411 - 22 * low}H279V${411 - 22 * high}H464V${411 - 22 * low}H649V${411 - 22 * high}H834`);
      result.textContent = k.toFixed(2);
      delta.textContent = d ? `+${change}% AT THE SAME MEAN` : "SAME TRANSFER WITH NO GUSTS";
      gustBar.style.transform = `scaleX(${k / 22.32})`;
      graphic.setAttribute("aria-label", `Synthetic winds. Steady at 6 meters per second versus equal time at ${low} and ${high}.` +
        (step > 0 ? ` Modeled transfer is 11.16 versus ${k.toFixed(2)} centimeters per hour, a ${change} percent increase.` : " Advance to compare transfer."));
      status.textContent = step > 0 ? `Variable-wind transfer: ${k.toFixed(2)} centimeters per hour.` : "";
    };
    lever.addEventListener("input", update);
    lever.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.stopPropagation();
    });
    reset.addEventListener("click", () => { lever.value = "4"; update(); });
    const controls = h("div", { class: "lever" }, caption, lever, reset, status);
    for (const event of ["touchstart", "touchmove", "touchend"]) controls.addEventListener(event, e => e.stopPropagation(), { passive: true });
    return { ...slide({
      tag: "02 / Make a prediction", title: "Same mean. More transfer.",
      lead: "Move the slider: the wind rises and falls by the same amount. The mean stays put.",
      visual: h("div", { class: "lab" }, graphic, controls),
      source: "SYNTHETIC · 1992 SHORT-TERM FIT (EQ. 3) · SCHMIDT NUMBER 660 · NOT A FLUX MEASUREMENT",
      steps: ["Square each interval before averaging. A gust adds more than the matching lull subtracts."],
      onStep(n, _, { instant }) {
        step = n;
        if (instant) lever.value = "4";
        update();
      },
    }), group: "The wind at the surface" };
  },
});
