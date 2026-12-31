/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "twins",
  build({ h, frame }) {
    const client = h("strong", {}, "Read temperature");
    const probe = (kind, label, source) => h("div", { class: `jd-probe jd-${kind}` },
      h("div", { class: "jd-stem", role: "img", "aria-label": `${label} thermometer` }), h("b", {}, label), h("span", {}, source));
    const graphic = h("div", { class: "jd-mirror" },
      probe("virtual", "Virtual", "Slider → °C"), probe("physical", "Physical", "Sensor → °C"), client);
    const { el: bench, enter, leave } = benchPanel(h, "twins", b => {
      const target = b.binding("ambient");
      graphic.dataset.source = !target ? "none" : target.name.startsWith("External ") ? "physical" : "virtual";
      const text = target ? `Read → ${target.name}` : "Read temperature";
      if (text !== client.textContent) client.textContent = text;
    });
    const task = h("div", { class: "jd-twin-task" }, graphic,
      h("p", {}, "Try both virtual sensors at different settings. Read, swap, then read again."),
      h("p", {}, "Optional: connect a Jacdac bridge via WebUSB. Unplug both virtual sensors, read a compatible physical sensor, then disconnect USB."));
    return { enter, leave, group: "fit",
      notes: "What: The dashed and solid probes share a read interface.\nWhy: Software substitution cannot validate a circuit.\nWhen: Change both virtual inputs, swap the bound service and read it again.",
      el: frame({ number: 9, topic: "FIT / DIGITAL TWINS",
      title: "A twin copies the interface, not the physics.", lead: "One client can read either source in °C. A slider cannot tell you about sensor noise or power draw.",
      body: h("div", { class: "jd-split jd-twin-split" }, task, bench), graphic,
      sources: [["Jacdac hardware and tools", "https://jacdac.org/"], ["Jacdac project repositories", "https://github.com/jacdac"]] }) };
  },
});
