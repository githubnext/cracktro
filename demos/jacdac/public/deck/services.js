/* global CracktroDeck, CracktroDiagram */
import { catalogPanel } from "../panels.mjs";
import scene from "../services.scene.json" with { type: "json" };

CracktroDeck.slide({
  id: "services",
  build({ h, frame }) {
    const player = CracktroDiagram.create(scene);
    const figure = h("div", { class: "jd-card jd-diagram" }, player.el);
    return { ...player.hooks, group: "plug", el: frame({ number: 3, topic: "PLUG / SERVICE CONTRACTS",
      title: "Program the service, not the board.", lead: "The host is a client. Each module runs the server that knows how to drive its own hardware.",
      body: h("div", { class: "jd-split" }, catalogPanel(h), figure), graphic: figure,
      sources: [["Jacdac catalogs", "https://jacdac.org/"], ["2023 technical report", "https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/"]] }) };
  },
});
