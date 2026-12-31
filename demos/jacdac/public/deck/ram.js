/* global CracktroDeck */
import { memoryPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "ram",
  build({ h, frame }) {
    const memory = memoryPanel(h);
    const task = h("div", { class: "jd-card" }, h("h3", {}, "Eight cycles per UART bit"),
      h("p", {}, "At 8 MHz and 1 Mbaud, firmware has eight clock periods per bit. A timer detects activity, then software handles the UART by bit-banging."),
      h("p", {}, "Queue the same temperature request twice. It still costs one pending bit. After reserving the wire, the firmware builds a response in its shared buffer."),
      h("p", {}, "Teaching allocation, not an address map. Remaining bytes include service state, timers and flags."));
    return { group: "fit", el: frame({ number: 7, topic: "FIT / 64–96 BYTE PADAUK MCUS",
      title: "Queue an intention, not a packet.", lead: "One 24-byte buffer serves RX and TX. A 6-byte stack leaves little room for function calls.",
      body: h("div", { class: "jd-split" }, task, memory.el), graphic: memory.graphic,
      sources: [["PADAUK firmware (historical)", "https://github.com/microsoft/jacdac-padauk"], ["PLDI 2024 · §5.3.2", "https://doi.org/10.1145/3656405"]] }) };
  },
});
