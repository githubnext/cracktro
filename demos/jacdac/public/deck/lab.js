/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "lab",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "lab");
    return { ...hooks, group: "fit", el: frame({ number: 10, topic: "FIT / OPEN LAB",
      title: "Can you keep the role alive?", lead: "Read a thermometer, switch the lamp, then swap the bound sensor. Compare the addresses before and after.",
      body: bench, graphic, sources: [["Jacdac", "https://jacdac.org/"], ["PADAUK firmware", "https://github.com/microsoft/jacdac-padauk"],
        ["2023 technical report", "https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/"]] }) };
  },
});
