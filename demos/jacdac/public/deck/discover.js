/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "discover",
  build({ h, frame }) {
    const { el: bench, graphic, ...hooks } = benchPanel(h, "discover");
    const task = h("div", { class: "jd-card" }, h("h3", {}, "Swap, don't reprogram"),
      h("p", {}, "Plug two thermometers. Compare their 64-bit device IDs. Swap the bound one and watch the ambient role move."),
      h("p", {}, "Control advertisements list service classes by index. The app binds a compatible service to the role; neither the role name nor the app's preferences are in the advertisement."));
    return { ...hooks, group: "trace", el: frame({ number: 4, topic: "TRACE / ADVERTISEMENTS & BINDING",
      title: "A role is not an address.", lead: "When a module advertises a compatible class, JDOM can fill a role with that device and service index.",
      body: h("div", { class: "jd-split" }, task, bench), graphic,
      sources: [["Jacdac specifications", "https://github.com/jacdac/jacdac-spec"]] }) };
  },
});
