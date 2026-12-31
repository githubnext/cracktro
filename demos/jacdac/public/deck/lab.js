/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "lab",
  build({ h, frame }) {
    const jack = name => {
      const address = h("code", {}, "Not connected");
      const label = h("span", {}, `Thermometer ${name}`);
      let last;
      return {
        el: h("div", { class: "jd-jack" }, h("b", { role: "img", "aria-label": `Socket ${name}` }, name), label, address),
        show(device) {
          if (device?.id === last) return;
          last = device?.id;
          if (device) address.textContent = device.id;
          label.textContent = device ? `Thermometer ${name}` : `${name} · unplugged`;
        },
      };
    };
    const left = jack("A"), right = jack("B");
    const state = h("p", { role: "status" });
    const swap = h("button", { type: "button", class: "jd-primary", onclick() {
      if (bus.binding("ambient")?.name.startsWith("External ")) {
        state.textContent = "A physical sensor is bound. Return to Digital twins to disconnect USB.";
        return;
      }
      if (!bus.plugged.includes("temperature") || !bus.plugged.includes("spare")) {
        for (const key of ["temperature", "spare"]) if (!bus.plugged.includes(key)) bus.toggle(key);
      } else {
        bus.swapAmbient();
      }
    } });
    const board = h("div", { class: "jd-patchboard" },
      left.el,
      h("div", { class: "jd-switch" }, h("small", {}, "APP ROLE"), h("strong", {}, "ambient"), h("span", {}, "Temperature")),
      right.el);
    let bus, lastId;
    const { el: bench, enter, leave } = benchPanel(h, "lab", b => {
      bus = b;
      const target = b.binding("ambient");
      const a = b.devices.find(d => d.name === "Thermometer A");
      const other = b.devices.find(d => d.name === "Thermometer B");
      const both = b.plugged.includes("temperature") && b.plugged.includes("spare");
      swap.disabled = both && (!a || !other || !target);
      swap.textContent = !both ? "Connect both thermometers" : !a || !other ? "Waiting for advertisements…" : "Unplug the bound sensor";
      board.dataset.bound = target && target.id === a?.id ? "a" : target && target.id === other?.id ? "b" : "none";
      left.show(a);
      right.show(other);
      if (lastId !== target?.id || !state.textContent) {
        state.textContent = !target ? "No sensor bound. Connect a pair, then pull the active one."
          : `${lastId ? "Same role, new address" : "Now bound"}: ambient → ${target.name} #${target.index}.`;
        lastId = target?.id;
      }
    });
    const experiment = h("div", { class: "jd-experiment" }, board, state, swap);
    bench.hidden = true;
    const toggle = h("button", { type: "button", "aria-expanded": "false", onclick() {
      bench.hidden = !bench.hidden;
      experiment.hidden = !bench.hidden;
      toggle.setAttribute("aria-expanded", String(!bench.hidden));
      toggle.textContent = bench.hidden ? "Open full bench" : "Show role switch";
    } }, "Open full bench");
    const body = h("div", { class: "jd-lab" }, experiment, bench,
      h("div", { class: "jd-controls" }, toggle,
        h("span", {}, "Try your own failure: remove both sensors. Can a lamp write or an ACK replace a reading?")));
    return { enter, leave, group: "fit",
      notes: "What: Two sockets share one app role.\nWhy: Discovery can replace an endpoint, not create a missing device.\nWhen: Connect both, unplug the active one, then use the full bench to remove the other.",
      el: frame({ number: 10, topic: "FIT / OPEN LAB",
      title: "The address changes. The role survives.", lead: "Give the app two compatible sensors. Which one will answer when you pull the first?",
      body, graphic: board, sources: [["Jacdac", "https://jacdac.org/"], ["PADAUK firmware", "https://github.com/microsoft/jacdac-padauk"],
        ["2023 technical report", "https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/"]] }) };
  },
});
