/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "twins",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "twins");
    const task = h("div", { class: "jd-card" }, h("h3", {}, "Same contract, different endpoint"),
      h("p", {}, "A virtual module is a behavioral stand-in, not an electrical model. A compatible physical module can fill the same role."),
      h("p", {}, "Without hardware: plug in both thermometers and set them to different values. Read, swap the bound thermometer, then use the same read again."),
      h("p", {}, "With hardware: connect a supported Jacdac USB bridge in a WebUSB browser. Unplug both virtual thermometers to free the role. Read again, then disconnect USB here."));
    return { ...hooks, group: "fit", el: frame({ number: 9, topic: "FIT / DIGITAL TWINS",
      title: "Swap the sensor. Keep the client.", lead: "A real sensor and its virtual stand-in can advertise the same service class.",
      body: h("div", { class: "jd-split" }, task, bench), graphic,
      sources: [["Jacdac hardware and tools", "https://jacdac.org/"], ["Jacdac project repositories", "https://github.com/jacdac"]] }) };
  },
});
