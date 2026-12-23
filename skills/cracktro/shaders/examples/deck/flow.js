/* global CracktroDeck, plate */
CracktroDeck.slide({
  id: "flow",
  loop: { bindings: { "--throughput": ".55 + .25 * sin(t * .785398163)" }, cycleMs: 8000, stillMs: 2000 },
  build({ h }) {
    const { el, host, reading } = plate(h, 1, "Preset  /  Throughput", "Same speed.", "More data.",
      "Longer packets carry more data in the same time. The gaps shrink as throughput rises.",
      "Seven lanes run from sender to receiver. At high throughput, long packets leave short gaps.",
      "Illustration   /   Fixed link speed");
    host.append(h("div", { class: "endpoints" }, h("span", {}, "Sender →"), h("span", {}, "→ Receiver")));
    const meter = h("div", { class: "meter", "aria-hidden": "true" });
    reading.after(meter);
    const view = CracktroDeck.shader(el, {
      shader: "flow", params: { density: 5, speed: .625 },
      bind: { intensity: "--throughput" },
    }, { host });
    return { el, group: "dark", ...view, tick(t, frame) {
      reading.textContent = `Throughput index   ${Math.round(frame.values["--throughput"] * 100)} / 100`;
      view.tick(t, frame);
    } };
  },
});
