window.CracktroDeck.slide({
  id: "flow",
  css: `
    .ct-flow-preview { position:absolute; right:104px; top:300px; width:936px; height:490px; opacity:0; pointer-events:none; }
  `,
  build({ h, s, preview, shaderPlate }) {
    const { el, host, reading } = shaderPlate(h, 1, "Preset  /  Throughput", "Same speed.", "More data.",
      "Longer packets carry more data in the same time. The gaps shrink as throughput rises.",
      "Seven lanes run from sender to receiver. At high throughput, long packets leave short gaps.",
      "Illustration   /   Fixed link speed");
    preview(el.querySelector("h1"), "title", [.04, .05, .92, .25]);
    el.append(preview(s("svg", {
      class: "ct-flow-preview", viewBox: "0 0 600 300", role: "img",
      "aria-label": "Seven lanes of long packets move from sender to receiver, with short gaps between packets.",
    },
      s("rect", { width: 600, height: 300, rx: 12, fill: "#0b2136" }),
      ...Array.from({ length: 7 }, (_, i) => s("g", { transform: `translate(0 ${24 + i * 38})` },
        s("path", { d: "M20 12H580", stroke: "#365063", "stroke-width": 2 }),
        ...[26, 206, 386].map(x => s("rect", { x, y: 1, width: 145, height: 22, rx: 4, fill: "#54efd2" }))
      ))
    ), "visual", [.04, .36, .92, .58]));
    host.append(h("div", { class: "endpoints" }, h("span", {}, "Sender →"), h("span", {}, "→ Receiver")));
    const slide = {
      el, group: "features",
      notes: "What: Follow one packet from sender to receiver in this illustrative link.\nWhy: Longer packets close the gaps without changing link speed. The flow preset and the meter read the same throughput value, so they stay together even when you pause.\nWhen: Use a preset when one changing quantity explains the motion. Point to the meter before following a lane.",
    };
    if (window.location?.protocol === "file:") return slide;
    el.querySelector(".copy").append(h("div", { class: "meter", "aria-hidden": "true" }));
    return {
      ...slide,
      graph: {
        signals: { throughput: ".55 + .25 * sin(t * .785398163)" }, cycleMs: 8000, stillMs: 2000,
        shader: { host, shader: "flow", params: { density: 5, speed: .625 }, bind: { intensity: "--throughput" } },
      },
      tick(t, frame) {
        reading.textContent = `Throughput index   ${Math.round(frame.values["--throughput"] * 100)} / 100`;
      },
    };
  },
});
