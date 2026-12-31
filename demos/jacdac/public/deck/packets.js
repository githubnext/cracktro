/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "packets",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "packets");
    return { ...hooks, group: "trace", el: frame({ number: 5, topic: "TRACE / PACKET ANATOMY",
      title: "Find the byte that answers.", lead: "Read a register, write one, send a command, or press a button. Then freeze a packet by selecting it.",
      body: bench, graphic, sources: [["Frame and packet specification", "https://github.com/jacdac/jacdac-spec"], ["Service catalog", "https://jacdac.org/"]] }) };
  },
});
