/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "plug",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "plug");
    const task = h("div", { class: "jd-card" }, h("h3", {}, "Make a two-module circuit"),
      h("p", {}, "Plug Thermometer A and the lamp. Move the temperature slider, then read the sensor. Toggle the lamp with a register write."),
      h("p", {}, "The slider changes the simulator's environment. Reading the sensor is what sends the request."));
    return { ...hooks, group: "plug", el: frame({ number: 2, topic: "PLUG / VIRTUAL ELECTRONICS",
      title: "Plug in. Then ask.", lead: "The bench uses official Jacdac simulators, not scripted replies.",
      body: h("div", { class: "jd-split" }, task, bench), graphic,
      sources: [["jacdac-ts", "https://github.com/jacdac/jacdac-ts"]] }) };
  },
});
