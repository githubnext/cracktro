import { bytes, createBench, hex, modules } from "./bench.mjs";
import { allocation, capacities, padauk, phases } from "./padauk.mjs";

let bench;
const getBench = () => {
  if (!bench) {
    bench = createBench();
    window.addEventListener("pagehide", event => {
      if (!event.persisted) void bench.dispose();
    }, { once: true });
  }
  return bench;
};

const button = (h, text, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, text);
const range = (h, label, min, max, value, oninput) => h("input", {
  type: "range", min, max, value, oninput, "aria-label": label,
});
const status = h => h("p", { class: "jd-status", role: "status" });

export function benchPanel(h, mode, observe) {
  let b, unsubscribe, selected, filter = "", active = false;
  const isWire = mode === "wire", isLab = mode === "lab", isTwins = mode === "twins", isPlug = mode === "plug";
  const sensorsOnly = isTwins || isWire || mode === "discover";
  const showTrace = isWire || isLab || mode === "packets";
  const showInputs = isLab || mode === "plug" || mode === "packets";
  const isRoutes = mode === "routes";
  const showActions = showTrace || showInputs || isTwins || isRoutes;
  const message = status(h), bindings = h("div", { class: "jd-bindings" });
  const badge = h("div", { class: "jd-eyebrow" }, "● JDOM BENCH / VIRTUAL MODULES");
  const deviceList = h("p", { class: "jd-devices" });
  const counters = h("span", { class: "jd-counts" });
  const report = text => { if (active) message.textContent = text; };
  const run = (action, text) => async event => {
    const control = event.currentTarget;
    if (control.getAttribute("aria-disabled") === "true") return;
    control.setAttribute("aria-disabled", "true");
    try { report(typeof text === "function" ? text(await action()) : (await action(), text)); }
    catch (error) { report(error.message); console.error(error); }
    finally { control.removeAttribute("aria-disabled"); paint(); }
  };
  const plugs = Object.entries(modules).map(([key, { label }]) => button(h, `Plug ${label}`, run(
    () => b.toggle(key), attached => attached ? `${label} attached; waiting for its advertisement.` : `${label} unplugged.`,
  ), { "aria-pressed": "false", "aria-label": `Toggle ${label}` }));
  const thermometers = ["temperature", "spare"].map(key => {
    const { label } = modules[key];
    const slider = range(h, `${label} temperature`, 0, 50, 22, event => {
      const value = Number(event.currentTarget.value);
      b.temperature(key, value);
      report(`${label} set to ${value} °C. Read the bound sensor to send its value.`);
    });
    return { key, slider, el: h("label", {}, label, slider) };
  });
  const lamp = button(h, "Turn lamp on", run(() => b.lamp(!b.lampOn), "Brightness register write sent."));
  const press = button(h, "Press button", run(() => b.press(!b.buttonState()), "Button state changed; see Event in the trace."));
  const read = button(h, "Read temperature", run(() => b.read(), value =>
    value === undefined ? "No temperature report arrived in time." : `Temperature report: ${value.toFixed(1)} °C.`));
  const askAck = button(h, "Read + request ACK", run(() => b.read(true), value => value === undefined
    ? "No temperature report arrived in time. Check the trace for a CRC-ACK."
    : "Look for a CRC-ACK and a separate temperature report."));
  const ping = button(h, "Send No-op", run(() => b.ping(), "No-op command sent to the bound thermometer's Control service."));
  const burst = button(h, "Send 12 reads", run(async () => {
    for (let i = 0; i < 12 && active; i++) await b.read();
  }, "Burst sent on the virtual bus. Browser timestamps are not wire timings."));
  const swap = button(h, "Swap bound thermometer", run(() => b.swapAmbient(), text => text), {
    class: "jd-primary", title: "Plug in both thermometers and wait for their advertisements.", disabled: true,
  });
  const connectAll = isRoutes && button(h, "Connect all four", run(() => {
    for (const key of Object.keys(modules)) if (!b.plugged.includes(key)) b.toggle(key);
  }, "Virtual modules attached. Wait for the roles to bind."));
  const clear = button(h, "Clear trace", () => {
    selected = undefined;
    b.clear();
    paintTrace(true);
    report("Trace cleared.");
  });
  const usb = button(h, "Connect USB bridge", run(() => b.connectUSB(), "Bridge connected. Compatible hardware will advertise on this bus."));
  const disconnect = button(h, "Disconnect USB", run(() => b.disconnectUSB(), "USB bridge disconnected."));
  const picker = h("select", { "aria-label": "Packet filter", onchange(event) {
    filter = event.currentTarget.value; selected = undefined; paintTrace(true);
  } }, ...["", "Advertisement", "Read", "Write", "Command", "ACK", "Report", "Event"]
    .map(type => h("option", { value: type }, type || "All packets")));
  let visible = [];
  const rows = Array.from({ length: 5 }, (_, i) => button(h, "", () => {
    selected = visible[i];
    paintTrace();
  }, { class: "jd-packet", hidden: true, "aria-pressed": "false" }));
  const packetList = h("div", {}, ...rows);
  packetList.addEventListener("focusout", event => {
    if (!packetList.contains(event.relatedTarget) && active) paintTrace(true);
  });
  const data = h("div", { class: "jd-fields" });
  const detail = h("div", { class: "jd-inspect", tabindex: "0", role: "region", "aria-label": "Decoded packet" },
    h("h3", {}, "Decoded packet"), data);
  const trace = h("div", { class: "jd-trace" }, h("div", {},
    h("div", { class: "jd-tracehead" }, picker, clear, counters), packetList), detail);
  const slots = Object.entries(modules).map(([key, { label }]) => ({
    key, el: h("span", { class: "jd-slot" }, label),
  }));
  const graphic = h("div", { class: `jd-bus jd-bus-${mode}`, role: "img", "aria-label": "Host and module positions on the shared bus" },
    h("span", { class: "jd-slot jd-host", "data-connected": "true" }, "Host"),
    ...slots.filter(({ key }) => isPlug ? key !== "button"
      : !sensorsOnly || key === "temperature" || key === "spare").map(slot => slot.el));
  const packetGraphic = h("div", { class: "jd-packet-layout jd-anatomy", role: "img", "aria-label": "Standalone Jacdac frame layout" },
    h("span", { style: { flex: 12 } }, "Frame header · 12 B"),
    h("span", { style: { flex: 4 } }, "Service header · 4 B"),
    h("span", { style: { flex: 8 } }, "Payload · variable"));

  function paintTrace(refresh = false) {
    // Keep the packet under keyboard focus stable while the live log advances.
    if (refresh || !packetList.matches(":focus-within")) {
      visible = b.trace.filter(entry => !filter || entry.type === filter).slice(0, rows.length);
    }
    const packet = selected ?? visible[0];
    rows.forEach((row, i) => {
      const entry = visible[i];
      row.hidden = !entry;
      if (!entry) return;
      row.dataset.packet = entry.id;
      const label = `${entry.type} · ${entry.endpoint} · ${entry.service}`;
      if (row.textContent !== label) row.textContent = label;
      row.setAttribute("aria-pressed", String(entry === packet));
    });
    const { frames, octets } = b.counters;
    counters.textContent = `JDOM · ${frames} frames · ${octets} B (includes host broadcasts)`;
    if (data.dataset.packet === String(packet?.id)) return;
    data.dataset.packet = String(packet?.id);
    if (!packet) {
      data.replaceChildren(h("p", {}, filter ? "No matching packets yet." : "Plug a thermometer to capture an advertisement, then read its register."));
      return;
    }
    const field = (label, text) => h("div", {}, h("b", {}, label), h("code", {}, text));
    data.replaceChildren(
      field("Type", `${packet.type} · ${packet.command || "unnamed"} · ${packet.time.toFixed(1)} ms`),
      field("Address", `${packet.address} · service ${packet.index}`),
      field("Frame header (12 B)", bytes(packet.raw.subarray(0, 12))),
      field("Service header (4 B)", `${bytes(packet.raw.subarray(12, 16))} · code 0x${hex(packet.code, 4)}`),
      field("Payload", bytes(packet.raw.subarray(16)) || "Empty"),
      field("CRC / ACK flag", `0x${hex(packet.crc, 4)} · ${packet.ack ? "Requested" : "Not requested"}`),
    );
  }

  function paint() {
    if (!active) return;
    badge.textContent = b.usbConnected ? "● JDOM / USB + VIRTUAL" : "● JDOM / SYNTHETIC · VIRTUAL MODULES";
    // Returning from a later experiment must not strand a bound spare on the introductory bench.
    if (isPlug) plugs[1].hidden = slots[1].el.hidden = !b.plugged.includes("spare");
    plugs.forEach((el, i) => {
      const [key, { label }] = Object.entries(modules)[i];
      const attached = b.plugged.includes(key), text = `${attached ? "Unplug" : "Plug"} ${label}`;
      if (el.textContent !== text) el.textContent = text;
      el.setAttribute("aria-pressed", String(attached));
    });
    for (const { key, el } of slots) {
      el.dataset.connected = String(b.plugged.includes(key));
      if (key === "temperature" || key === "spare") {
        const bound = b.binding("ambient")?.name === modules[key].label;
        const text = `${modules[key].label}${bound ? " · ambient" : ""}`;
        if (el.textContent !== text) el.textContent = text;
        el.dataset.bound = String(bound);
      }
      if (key === "lamp") {
        el.dataset.lit = String(b.plugged.includes(key) && b.lampOn);
        el.textContent = b.plugged.includes(key) && b.lampOn ? "Lamp · on" : "Lamp";
      }
    }
    graphic.setAttribute("aria-label", `Shared bus. Connected: host${b.plugged.map(key => `, ${modules[key].label}`).join("")}.`);
    const text = [["ambient", "Thermometer"], ["indicator", "Lamp"], ["trigger", "Button"]]
      .filter(([role]) => isPlug ? role !== "trigger" : !sensorsOnly || role === "ambient")
      .map(([role, label]) => {
        const target = b.binding(role);
        return `${role} · ${target ? `${target.name} #${target.index}` : `No ${label.toLowerCase()}`}`;
      });
    if (bindings.dataset.roles !== text.join("|")) {
      bindings.dataset.roles = text.join("|");
      bindings.replaceChildren(...text.map(role => h("span", {}, role)));
    }
    const detected = b.devices;
    const devices = detected.map(device => `${device.name}: ${device.id}`).join(" · ");
    deviceList.textContent = devices || "No module advertisements decoded yet.";
    const virtualThermometers = [modules.temperature.label, modules.spare.label];
    swap.disabled = !virtualThermometers.includes(b.binding("ambient")?.name)
      || !virtualThermometers.every(label => detected.some(device => device.name === label));
    for (const { key, slider } of thermometers) {
      slider.disabled = !b.plugged.includes(key);
      slider.value = b.reading(key) ?? 22;
    }
    lamp.textContent = b.lampOn ? "Turn lamp off" : "Turn lamp on";
    press.textContent = b.buttonState() ? "Release button" : "Press button";
    if (isRoutes) {
      connectAll.disabled = b.plugged.length === plugs.length;
      read.disabled = !virtualThermometers.includes(b.binding("ambient")?.name);
      press.disabled = b.binding("trigger")?.name !== modules.button.label;
      lamp.disabled = b.binding("indicator")?.name !== modules.lamp.label;
    }
    if (showTrace) paintTrace();
    observe?.(b);
  }

  const devices = isPlug ? plugs.slice(0, 3) : sensorsOnly ? plugs.slice(0, 2) : plugs;
  const el = h("div", { class: "jd-bench", "aria-label": "Live Jacdac bench" },
    badge,
    mode === "packets" ? packetGraphic : isRoutes ? null : graphic,
    bindings,
    h("div", { class: "jd-controls" }, ...devices, isRoutes ? connectAll : null,
      isLab || isTwins || isRoutes || mode === "discover" ? swap : null),
    mode === "discover" || isTwins ? deviceList : null,
    showInputs || isTwins ? h("div", { class: "jd-controls" }, ...thermometers.slice(0, isPlug ? 1 : 2).map(item => item.el),
      showInputs && !isPlug ? press : null) : null,
    showActions ? h("div", { class: "jd-controls" }, ...(isWire ? [read, askAck, burst] : isTwins ? [read] :
      [read, lamp, ...(isRoutes ? [press] : []), ...(showTrace ? [askAck, ping] : []), ...(isLab ? [burst] : [])])) : null,
    isTwins ? h("div", { class: "jd-controls" }, usb, disconnect) : null,
    showTrace ? trace : null,
    message,
  );
  return { el, graphic: mode === "packets" ? packetGraphic : graphic, enter() {
    active = true;
    b = getBench();
    unsubscribe ??= b.subscribe(paint);
    if (isTwins) report(b.usbConnected ? "USB bridge connected." : "Virtual only. No USB bridge connected.");
    paint();
  }, leave() {
    active = false;
    unsubscribe?.();
    unsubscribe = undefined;
  } };
}

export function memoryPanel(h) {
  let model = padauk(), capacity = 64;
  const cells = h("div", { class: "jd-cells", role: "img", "aria-label": "RAM allocation by byte" });
  const readout = status(h);
  const summary = h("p", { class: "jd-memory-summary" });
  const bits = h("div", { class: "jd-bits" });
  const buffer = h("div", { class: "jd-packet-layout", "aria-label": "Shared buffer contents" });
  const uart = h("div", { class: "jd-bits", "aria-label": "Example UART byte, least significant bit first" });
  const receive = (response, ack) => {
    if (!model.receive(response, ack)) {
      readout.textContent = "Finish this transmission before accepting another request.";
      return;
    }
    paint();
  };
  function paint() {
    const { pending, ack, phase, built, requests } = model.state();
    const used = allocation.reduce((sum, [count]) => sum + count, 0);
    const classes = allocation.flatMap(([n, , cls]) => Array(n).fill(cls));
    cells.replaceChildren(...Array.from({ length: capacity }, (_, i) =>
      h("i", { class: `jd-cell ${classes[i] ?? "other"}` })));
    cells.dataset.phase = String(phase);
    summary.textContent = [...allocation.map(([n, name]) => `${n} B  ${name}`), `${capacity - used} B  Other state`].join("\n");
    bits.replaceChildren(...["Temperature", "Variant", "Announce", "ACK"].map((name, i) => {
      const on = i === 3 ? ack : !!(pending & (1 << i));
      return h("span", { "data-on": String(on) }, `${name}: ${Number(on)}`);
    }));
    if (built) {
      const payload = { temperature: 4, variant: 1, announce: 8 }[built] ?? 0;
      buffer.replaceChildren(...[[12, "Frame header + CRC"], [4, "Service header"],
        [payload, "Payload"], [8 - payload, "Unused"]].filter(([length]) => length)
        .map(([length, label]) => h("span", { style: { flex: length } }, `${label} · ${length} B`)));
    } else {
      buffer.replaceChildren(h("span", {}, phase === 0 ? "Shared buffer ready for RX" : "Receive buffer can be reused for TX"));
    }
    uart.hidden = phase !== 4;
    if (phase === 4) {
      // Teaching byte only: 0x04, UART least-significant bit first.
      uart.replaceChildren(...["Start 0", "0", "0", "1", "0", "0", "0", "0", "0", "Stop 1"]
        .map(bit => h("span", {}, bit)), h("strong", {}, "Example 0x04 · 10 µs total"));
    }
    readout.textContent = `${phases[phase]} · ${requests} request${requests === 1 ? "" : "s"} seen${built ? ` · Buffer holds ${built}` : ""}`;
  }
  const size = h("select", { "aria-label": "PADAUK RAM capacity", onchange(event) {
    capacity = Number(event.currentTarget.value); paint();
  } }, ...capacities.map(n => h("option", { value: n }, `${n} B RAM`)));
  paint();
  const el = h("div", { class: "jd-card jd-memory" },
    h("div", { class: "jd-eyebrow" }, "LIVE MODEL / Queue temperature twice, then step."),
    readout,
    h("div", { class: "jd-controls" }, size,
      button(h, "Queue temperature", () => receive("temperature", false)),
      button(h, "Queue variant + ACK", () => receive("variant", true)),
      button(h, "Queue announce", () => receive("announce", false)),
      button(h, "Step firmware", () => { model.advance(); paint(); }),
      button(h, "Reset memory model", () => { model = padauk(); paint(); })),
    h("div", { class: "ram-allocation" }, cells, summary),
    h("div", { class: "ram-live" }, bits, buffer, uart),
    h("div", { class: "ram-clock" }, h("strong", {}, "UART · Eight clock cycles per bit"),
      " at 8 MHz and 1 Mbaud. A timer detects activity, then software reads or writes each bit."),
  );
  return { el };
}

export function loadPanel(h) {
  const message = status(h);
  const ads = h("strong"), reports = h("strong");
  const adCost = h("strong"), reportCost = h("span"), balance = h("span");
  const pairs = h("div", { class: "budget-pairs", role: "img", "data-cr-chart": "advertisements" });
  const packets = h("b");
  const strip = h("div", { class: "budget-strip", "data-cr-chart": "", "aria-hidden": "true" },
    h("div", { class: "budget-ads", "data-cr-chart-mark": "" }),
    h("div", { class: "budget-reports", "data-cr-chart-mark": "" }),
    h("div", { class: "budget-excess" }),
    h("div", { class: "budget-limit" }, "1 second"));
  const graphic = h("div", { class: "jd-load-graphic" },
    h("div", { class: "budget-summary" },
      h("div", { class: "budget-ads" }, ads, " discovery", h("span", {}, "2 ads per device per second")),
      h("div", { class: "budget-reports" }, reports, " sensor reports", reportCost),
      h("div", {}, message, balance)),
    strip,
    h("div", { class: "budget-detail" },
      h("div", { class: "budget-lens" }, pairs,
        h("div", { class: "budget-key" }, "Grouped by device, not send time · Each stripe is one payload byte")),
      h("div", { class: "budget-cost" }, packets, adCost,
        h("span", {}, "464 µs each · 8 B minimum payload"))));
  const knobs = [["devices", "Streaming devices", 1, 32, 10], ["hz", "Reports per device (Hz)", 0, 200, 50],
    ["payload", "Payload bytes per report", 0, 236, 4]].map(([key, name, min, max, value]) => {
    const input = range(h, name, min, max, value);
    input.disabled = true;
    const valueLabel = h("b", {}, String(value));
    return { key, input, valueLabel, el: h("label", {}, name, valueLabel, input) };
  });
  const rate = knobs[1].input;
  let resumeRate = rate.value;
  const pause = button(h, "Pause reports", () => {
    rate.value = rate.value === "0" ? resumeRate : "0";
    rate.dispatchEvent(new Event("input", { bubbles: true }));
  }, { class: "jd-primary", disabled: true });
  let cleanup;
  const el = h("div", { class: "budget-model" }, graphic,
    h("div", { class: "budget-controls" }, ...knobs.map(knob => knob.el)),
    h("div", { class: "budget-method" },
      h("b", {}, "Published average · "), "384 µs + 10 µs per payload byte, including framing and spacing. ",
      h("b", {}, "Estimate · "), "No retries, reads, batching or contention."));
  const share = us => `${Number((us / 10_000).toFixed(4))}%`;
  function render({ state, inputs }) {
    const { advertisements, reports: reportTime, percent } = state;
    const { devices, hz, payload } = inputs;
    const demand = advertisements + reportTime;
    const scale = Math.max(demand, 1_000_000);
    graphic.style.setProperty("--ad-share", `${100 * advertisements / scale}%`);
    strip.style.setProperty("--report-share", `${100 * reportTime / scale}%`);
    strip.style.setProperty("--capacity", `${100_000_000 / scale}%`);
    graphic.dataset.over = String(demand > 1_000_000);
    ads.textContent = share(advertisements);
    reports.textContent = share(reportTime);
    if (pairs.childElementCount !== devices) {
      pairs.style.setProperty("--devices", devices);
      pairs.setAttribute("aria-label", `${devices} devices, two advertisements per device per second. Grouped by device, not send time.`);
      const packet = () => h("i", { "data-cr-chart-mark": "advertisement" });
      while (pairs.childElementCount > devices) pairs.lastElementChild.remove();
      for (let i = pairs.childElementCount + 1; i <= devices; i++) {
        pairs.append(h("div", { class: "budget-pair" }, packet(), packet(), h("b", {}, String(i).padStart(2, "0"))));
      }
    }
    packets.textContent = `${devices * 2} advertisements per second`;
    adCost.textContent = `${advertisements / 1000} ms`;
    const count = devices * hz;
    if (hz) resumeRate = String(hz);
    pause.textContent = hz ? "Pause reports" : "Resume reports";
    reportCost.textContent = hz ? `${count} report${count === 1 ? "" : "s"} × ${384 + 10 * payload} µs` : "Reports paused · discovery continues";
    const remaining = (1_000_000 - demand) / 1000;
    message.replaceChildren(h("strong", {}, `${percent.toFixed(1)}%`),
      ` offered wire load${remaining < 0 ? " · exceeds capacity" : hz ? "" : " · discovery only"}`);
    balance.textContent = `${Math.abs(remaining)} ms ${remaining < 0 ? "over budget" : "left"}`;
    knobs.forEach(({ key, valueLabel }) => { valueLabel.textContent = String(inputs[key]); });
  }
  // Cold spatial panels don't start workers. Show the worked example in refresh/wire-budget.md.
  render({ state: { advertisements: 9280, reports: 212000, percent: 22.128 }, inputs: { devices: 10, hz: 50, payload: 4 } });
  return { el, graphic, pause, ready({ wire }) {
    cleanup?.();
    if (wire.status === "FAILED") {
      message.textContent = "The load model could not start. Reload to try again.";
      pause.disabled = true;
      knobs.forEach(({ input }) => { input.disabled = true; });
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    pause.disabled = false;
    knobs.forEach(({ input }) => { input.disabled = false; });
    const unwire = knobs.map(({ key, input }) => wire.control(input, key));
    let previous;
    const stop = wire.onFrame(frame => {
      if (!frame.state || !frame.inputs) return;
      const { devices, hz, payload } = frame.inputs;
      const settings = `${devices}/${hz}/${payload}`;
      if (previous === settings) return;
      previous = settings;
      render(frame);
    });
    cleanup = () => { stop(); unwire.forEach(fn => fn()); };
  }, leave() { cleanup?.(); cleanup = undefined; } };
}
