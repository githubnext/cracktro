/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "twins",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "twins");
    const task = h("div", { class: "jd-card" }, h("h3", {}, "Same contract, different endpoint"),
      h("p", {}, "A virtual module is a behavioral stand-in, not an electrical model. A compatible physical module can fill the same role."),
      h("p", {}, "Optional: in a WebUSB-capable browser, use a supported USB Jacdac bridge. Unplug your virtual thermometer to let a physical one take its role. Disconnect USB here before returning to virtual-only work."));
    return { ...hooks, group: "fit", el: frame({ number: 9, topic: "FIT / DIGITAL TWINS",
      title: "Swap virtual for physical.", lead: "A real sensor and a digital twin can advertise the same class; neither has to pretend to be the other.",
      body: h("div", { class: "jd-split" }, task, bench), graphic,
      sources: [["Jacdac hardware and tools", "https://jacdac.org/"], ["Jacdac project repositories", "https://github.com/jacdac"]] }) };
  },
});
