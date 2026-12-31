/* global CracktroDeck, CracktroDiagram */
import { benchPanel } from "../panels.mjs";
import { modules } from "../bench.mjs";
import { CMD_GET_REG, CMD_SET_REG, LightBulbReg, TemperatureReg } from "../third-party/jacdac.mjs";
import routes from "../routes.scene.json" with { type: "json" };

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
    .discovery { height:100%; display:grid; grid-template-rows:minmax(0,1fr) auto; gap:14px; }
    .route-switch { display:flex; align-items:center; gap:24px; color:#c0d5cd; font-size:24px; }
    .routes { grid-template-columns:minmax(0,1fr) 550px; }
    .routes .jd-bench { padding:18px; gap:16px; }
    .routes button { font-size:21px; }
    .route-map { display:grid; grid-template-rows:minmax(0,1fr) auto; --diagram-paper:#102322; }
    .route-map .cr-diagram [data-id].hot .wire, .route-map .cr-diagram [data-id].hot .head { stroke:#ffda99; }
    .route-map .sub { font-size:19px; }
    .route-map p { color:#ffda99; font:600 24px/1.4 ui-monospace,monospace; text-align:center; }
    :scope[data-cr-reframe] .discovery > .jd-split:first-child[hidden] { display:grid !important; }
    :scope[data-cr-reframe] .routes { display:none; }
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
    const bench = benchPanel(h, "discover", observe);
    const player = CracktroDiagram.create(routes);
    const receipt = h("p", { role: "status" });
    const map = h("div", { class: "route-map" }, player.el, receipt);
    let last, topology, seen;
    const traffic = benchPanel(h, "routes", b => {
      const ambient = b.binding("ambient"), trigger = b.binding("trigger"), indicator = b.binding("indicator");
      const devices = b.devices;
      const advertised = key => devices.find(d => d.name === modules[key].label);
      const bound = (key, target) => !!target && advertised(key)?.id === target.id;
      const a = bound("temperature", ambient), other = bound("spare", ambient);
      const button = bound("button", trigger), lamp = bound("lamp", indicator);
      const key = [ambient, trigger, indicator].map(t => `${t?.id}:${t?.index}`).join("|");
      if (key !== topology || !b.trace.length) {
        last = undefined;
        seen = b.trace[0];
      }
      topology = key;
      const packet = b.trace[0];
      const matches = target => packet !== seen && target && packet?.address === target.id && packet.index === target.index;
      if ((a || other) && matches(ambient) && packet.type === "Report" && packet.code === (CMD_GET_REG | TemperatureReg.Temperature))
        last = { packet, path: `${ambient.name} → ambient → Host app` };
      if (button && matches(trigger) && packet.type === "Event")
        last = { packet, path: "Button → trigger → Host app" };
      if (lamp && matches(indicator) && packet.type === "Write" && packet.code === (CMD_SET_REG | LightBulbReg.Brightness))
        last = { packet, path: "Host app → indicator → Lamp" };
      seen = packet;
      const report = last?.packet.type === "Report";
      const strength = connected => connected ? 1 : .32;
      player.seek(0, 1, {
        "--temperature": strength(advertised("temperature")), "--spare": strength(advertised("spare")),
        "--button": strength(button), "--lamp": strength(lamp),
        "--boundA": +a, "--boundB": +other, "--ambient": +(a || other), "--trigger": +button, "--indicator": +lamp,
        "--reportA": +(a && report), "--reportB": +(other && report), "--report": +report,
        "--event": +(last?.packet.type === "Event"), "--write": +(last?.packet.type === "Write"),
      });
      const text = last ? `${last.packet.type} · ${last.path} · ${last.packet.address} #${last.packet.index}` :
        "Connect modules, then read, press or write. Only bound routes appear.";
      if (receipt.textContent !== text) receipt.textContent = text;
    });
    const handoff = h("div", { class: "jd-split" }, graphic, bench.el);
    const network = h("div", { class: "jd-split routes", hidden: true }, map, traffic.el);
    const hint = h("span");
    let panel = bench;
    const toggle = h("button", { type: "button", "aria-expanded": "false", onclick() {
      panel.leave();
      network.hidden = !network.hidden;
      handoff.hidden = !network.hidden;
      panel = network.hidden ? bench : traffic;
      topology = undefined;
      panel.enter();
      describe();
    } });
    function describe() {
      toggle.setAttribute("aria-expanded", String(!network.hidden));
      toggle.textContent = network.hidden ? "Show message routes" : "Show role handoff";
      hint.textContent = network.hidden ? "Plug both thermometers, then swap. Which device ID takes over?" :
        "Gold marks the last matching packet. Roles are app names, not extra hops on the wire.";
    }
    describe();
    return { enter() { panel.enter(); }, leave() { panel.leave(); }, group: "trace",
      notes: "What: The amber tether connects a role to a device and service index.\nWhy: A host can replace one sensor without changing the other routes.\nWhen: Show message routes, connect all four, read, swap and read again. Compare a button event and a lamp write.",
      graph: {
        signals: { swap: { delay: 1400, duration: 1000, bezier: [.3, 0, .2, 1] } }, stillMs: 2400,
        render(frame) { if (!live) connect(frame.values["--swap"]); },
      },
      el: frame({ number: 4, topic: "TRACE / ADVERTISEMENTS & BINDING",
      title: "Change the device. Keep the role.", lead: "The device advertises services by index. The app names the job: ambient.",
      body: h("div", { class: "discovery" }, handoff, network, h("div", { class: "route-switch" }, toggle, hint)), graphic,
      sources: [["Control advertisements", "https://github.com/microsoft/jacdac/blob/main/services/control.md"]] }) };
  },
});
