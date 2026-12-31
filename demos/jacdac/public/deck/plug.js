/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";
import { modules } from "../bench.mjs";

CracktroDeck.slide({
  id: "plug",
  scope: true,
  css: `
    .circuit { display:grid; grid-template-columns:1fr 1.15fr 1fr 1.15fr 1fr;
      align-items:center; text-align:center; height:100%; font-size:32px; }
    .circuit b { display:block; font-size:36px; }
    .circuit small { display:block; color:#c0d5cd; font-size:26px; margin-top:7px; }
    .tube { border:8px solid #aef28b; border-radius:30px; width:58px; height:184px;
      position:relative; margin:0 auto 84px; padding:8px; display:flex; align-items:end; }
    .tube::after { content:""; position:absolute; bottom:-57px; left:50%; transform:translateX(-50%);
      width:92px; height:92px; border:8px solid #aef28b; border-radius:50%; background:#102322; }
    .tube i { background:#aef28b; width:100%; z-index:1; border-radius:15px; }
    .tube[data-active=true]::after { background:#aef28b; }
    .bulb { margin:0 auto 98px; position:relative; height:166px; width:166px; border-radius:50%;
      border:8px solid #ffda99; }
    .bulb::after { content:""; position:absolute; width:76px; height:45px; top:105%; left:50%;
      transform:translateX(-50%); border-block:12px solid #ffda99; }
    .bulb[data-on=true] { background:#ffda99; box-shadow:0 0 70px #ffda9988; }
    .host { padding:48px 0; border-radius:20px; border:5px solid #93b4a8; background:#18352e; }
    .route { margin:0 26px; font-weight:600; color:#aef28b; }
    .route i { position:relative; display:block; height:6px; background:currentColor; margin:18px 10px 36px; }
    .route i::after { content:""; position:absolute; right:0; top:-12px; border:solid currentColor;
      border-width:6px 6px 0 0; width:30px; height:30px; transform:rotate(45deg); }
    .route .ask { transform:rotate(180deg); }
    .write { color:#ffda99; }
    .worktop { display:grid; height:100%; grid-template-rows:1fr auto; }
    .worktop .jd-bench { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:18px 28px; }
    .worktop .jd-bus { display:none; }
    .worktop .jd-bindings { grid-column:2 / -1; justify-content:end; }
    .worktop .jd-controls { justify-content:center; }
    .worktop .jd-status { grid-column:1 / -1; margin:0; font-size:26px; }
  `,
  build({ h, frame }) {
    const fill = h("i"), tube = h("div", { class: "tube", "aria-hidden": "true" }, fill);
    const bulb = h("div", { class: "bulb", "aria-hidden": "true" });
    const source = h("b", {}, modules.temperature.label);
    const setting = h("small", {}, "Plug in to set the air");
    const target = h("b", {}, modules.lamp.label);
    const state = h("small", {}, "Plug in to switch");
    const graphic = h("div", { class: "circuit" },
      h("div", {}, tube, source, setting),
      h("div", { class: "route", role: "img", "aria-label": "The host requests temperature and the sensor reports degrees Celsius" },
        "Read temperature", h("i", { class: "ask" }), "Report °C", h("i")),
      h("div", { class: "host" }, h("b", {}, "Host"), h("small", {}, "You decide")),
      h("div", { class: "route write" }, "Write brightness", h("i")),
      h("div", {}, bulb, target, state));
    const { el: bench, enter, leave } = benchPanel(h, "plug", b => {
      const sensor = b.binding("ambient")?.name ?? modules.temperature.label;
      const lamp = b.binding("indicator")?.name ?? modules.lamp.label;
      const key = ["temperature", "spare"].find(key => modules[key].label === sensor);
      const value = key && b.reading(key);
      source.textContent = sensor;
      target.textContent = lamp;
      tube.dataset.active = String(value != null);
      fill.style.height = `${(value ?? 0) * 2}%`;
      setting.textContent = !key ? "External sensor" : value == null ? "Plug in to set the air" : `Set to ${value} °C`;
      const local = lamp === modules.lamp.label && b.plugged.includes("lamp");
      bulb.dataset.on = String(local && b.lampOn);
      state.textContent = lamp !== modules.lamp.label ? "External lamp" : !local ? "Plug in to switch" : b.lampOn ? "On" : "Off";
    });
    return { enter, leave, group: "plug",
      notes: "What: The slider sets the simulated environment; a read requests a report.\nWhy: A sensor value is not a command to the lamp.\nWhen: Plug both modules, move the slider, read, then send a separate brightness write.",
      el: frame({ number: 2, topic: "PLUG / VIRTUAL ELECTRONICS",
      title: "Warming a sensor isn’t reading it.", lead: "The slider changes the air around A. The host asks for a report with a read.",
      body: h("div", { class: "worktop" }, graphic, bench), graphic,
      sources: [["jacdac-ts", "https://github.com/jacdac/jacdac-ts"]] }) };
  },
});
