/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";
import { modules } from "../bench.mjs";

CracktroDeck.slide({
  id: "discover",
  scope: true,
  css: `
    .jd-split { grid-template-columns: 1.25fr 1fr; }
    .jd-binding-map { width:100%; height:100%; font:600 26px ui-monospace,monospace; }
    .jd-binding-map text { fill:#f4f4e4; }
    .jd-binding-map .socket { color:#aef28b; }
    .jd-binding-map .socket[data-idle="true"] { color:#93b4a8; }
    .jd-binding-map .role { fill:#102322; font-size:48px; }
    .jd-binding-map .state { fill:#ffda99; font-size:23px; }
    .jd-binding-map .address { fill:#c0d5cd; font-size:25px; }
    .jd-bench .swap-tip { font-size:27px; line-height:1.4; margin:20px 0; }
    .swap-tip b { color:#ffda99; }
  `,
  build({ h, s, svgLabel, frame }) {
    const label = svgLabel({ "text-anchor": "middle" });
    const status = label(450, 42, "EXAMPLE / SWAP A → B", { class: "state" });
    const tether = s("path", { fill: "none", stroke: "#ffda99", "stroke-width": 11, "stroke-linecap": "round" });
    const sockets = ["temperature", "spare"].map((key, i) => {
      const name = label(0, 200, modules[key].label);
      const address = label(0, 240, `ID 000000000000000${i ? "B" : "A"}`, { class: "address" });
      const state = label(0, 281, "Temperature · #1", { class: "state" });
      const el = s("g", { class: "socket", transform: `translate(${225 + i * 450} 300)` },
        s("circle", { r: 15, fill: "#102322", stroke: "currentColor", "stroke-width": 7 }),
        s("path", { d: "M-20 102V50a20 20 0 0 1 40 0v52a33 33 0 1 1-40 0ZM0 70v57M37 55h20M37 78h12",
          stroke: "currentColor", "stroke-width": 8, fill: "none", "stroke-linecap": "round" }),
        s("circle", { cy: 128, r: 16, fill: "currentColor" }), name, address, state);
      return { key, el, name, address, state };
    });
    const graphic = s("svg", { class: "jd-binding-map", viewBox: "0 0 900 600", role: "img",
      "aria-label": "Example: the app keeps the name ambient as its binding moves from thermometer A to B." },
    status, s("rect", { x: 290, y: 79, width: 320, height: 92, rx: 46, fill: "#ffda99" }),
    label(450, 140, "ambient", { class: "role" }),
    s("path", { d: "M450 171C450 242 225 210 225 300M450 171C450 242 675 210 675 300",
      fill: "none", stroke: "#71968a", "stroke-width": 5, "stroke-dasharray": "9 10" }),
    tether, ...sockets.map(socket => socket.el));
    function connect(fraction) {
      const x = 225 + fraction * 450;
      tether.setAttribute("d", `M450 171C450 242 ${x} 210 ${x} 300`);
    }
    connect(0);
    let live = false;
    function observe(b) {
      const target = b.binding("ambient");
      if (!live && !target && !sockets.some(({ key }) => b.plugged.includes(key))) return;
      live = true;
      const devices = b.devices;
      const external = target && !sockets.some(({ key }) => modules[key].label === target.name);
      status.textContent = target ? `JDOM / BOUND TO ${target.name.toUpperCase()} · #${target.index}` : "JDOM / AMBIENT UNBOUND";
      graphic.setAttribute("aria-label", target ? `Ambient uses ${target.name}, device ${target.id}, service ${target.index}.` : "Ambient is unbound.");
      tether.style.display = target ? "" : "none";
      sockets.forEach(({ key, el, name, address, state }, i) => {
        const device = external && !i ? target : devices.find(d => d.name === modules[key].label);
        const bound = device && device.id === target?.id;
        if (bound) connect(i);
        el.dataset.idle = String(!device);
        name.textContent = device?.name ?? modules[key].label;
        address.textContent = device ? `ID ${device.id}` : b.plugged.includes(key) ? "Listening…" : "Unplugged";
        state.textContent = bound ? `Bound · #${target.index}` : device ? "Standby" : "";
      });
    }
    const { el: bench, enter, leave } = benchPanel(h, "discover", observe);
    bench.append(h("p", { class: "swap-tip" }, h("b", {}, "Try the handoff. "),
      "Plug both thermometers. Swap removes the bound one. Which 64-bit device ID takes its place?"));
    return { enter, leave, group: "trace",
      notes: "What: The amber tether links a local role to a device and service index.\nWhy: The thermostat can keep its name for a replaceable part.\nWhen: Plug both thermometers and swap after both advertise.",
      graph: {
        signals: { swap: { delay: 1400, duration: 1000, bezier: [.3, 0, .2, 1] } }, stillMs: 2400,
        render(frame) { if (!live) connect(frame.values["--swap"]); },
      },
      el: frame({ number: 4, topic: "TRACE / ADVERTISEMENTS & BINDING",
      title: "Change the device. Keep the role.", lead: "The device advertises services by index. The app names the job: ambient.",
      body: h("div", { class: "jd-split" }, graphic, bench), graphic,
      sources: [["Control advertisements", "https://github.com/microsoft/jacdac/blob/main/services/control.md"]] }) };
  },
});
