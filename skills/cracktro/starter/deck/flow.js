window.CracktroDeck.slide({
  id: "flow",
  build({ h, shaderPlate }) {
    const { el, host, reading } = shaderPlate(h, 1, "Preset  /  Throughput", "Same speed.", "More data.",
      "Longer packets carry more data in the same time. The gaps shrink as throughput rises.",
      "Seven lanes run from sender to receiver. At high throughput, long packets leave short gaps.",
      "Illustration   /   Fixed link speed");
    host.append(h("div", { class: "endpoints" }, h("span", {}, "Sender →"), h("span", {}, "→ Receiver")));
    const slide = {
      el, group: "features",
      notes: "What: Follow one packet from sender to receiver in this illustrative link.\nWhy: Longer packets close the gaps without changing link speed. The flow preset and the meter read the same throughput value, so they stay together even when you pause.\nWhen: Use a preset when one changing quantity explains the motion. Point to the meter before following a lane.",
    };
    if (window.location?.protocol === "file:") return slide;
    el.querySelector(".copy").append(h("div", { class: "meter", "aria-hidden": "true" }));
    const view = window.CracktroDeck.shader(el, {
      shader: "flow", params: { density: 5, speed: .625 },
      bind: { intensity: "--throughput" },
    }, { host });
    return {
      ...slide, ...view,
      loop: { bindings: { "--throughput": ".55 + .25 * sin(t * .785398163)" }, cycleMs: 8000, stillMs: 2000 },
      tick(t, frame) {
        reading.textContent = `Throughput index   ${Math.round(frame.values["--throughput"] * 100)} / 100`;
        view.tick(t, frame);
      },
    };
  },
});
