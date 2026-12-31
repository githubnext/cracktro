/* global CracktroDeck, CracktroDiagram */
import { catalogExample } from "../bench.mjs";
import scene from "../services.scene.json" with { type: "json" };

CracktroDeck.slide({
  id: "services",
  scope: true,
  css: `
    .contract { display:grid; height:100%; grid-template-rows:minmax(0,1fr) auto; gap:20px; }
    .rack { display:grid; grid-template-columns:250px 370px 1fr; align-items:center; text-align:center; }
    .host { display:grid; place-content:center; height:218px; border:5px solid #93b4a8; border-radius:20px;
      background:#18352e; font-weight:700; font-size:40px; }
    .host small { font-size:27px; color:#c0d5cd; }
    .path { display:grid; gap:74px; font:600 29px ui-monospace,monospace; color:#ffda99; }
    .path span { position:relative; border-bottom:7px solid; padding-bottom:15px; }
    .path span::after { content:""; position:absolute; bottom:-17px; right:0; border:14px solid transparent;
      border-left:26px solid currentColor; border-right:0; }
    .path span + span { color:#aef28b; }
    .path span + span::after { left:0; right:auto; transform:rotate(180deg); }
    .dock { position:relative; display:grid; grid-template-columns:480px 1fr 480px; align-items:center; height:460px; }
    .socket,.spare { height:100%; font-weight:700; font-size:34px; }
    .socket { color:#aef28b; background:#18352e; border:5px solid; border-radius:32px; }
    .spare { color:#c0d5cd; padding-top:5px; }
    .dock strong { position:relative; z-index:1; display:inline-block; padding:7px 16px; margin-top:12px;
      background:#102322; border-radius:12px; }
    .socket strong { background:#18352e; }
    .exchange { font:74px/.7 system-ui; color:#ffda99; }
    .board { position:absolute; left:0; top:94px; width:480px; display:grid; place-items:center;
      grid-template-rows:225px auto; font-size:30px; --cr-tween:transform .9s ease-in-out;
      transform:translateX(178px) rotate(0deg) translateX(-178px) rotate(0deg); }
    .board:last-child { transform:translateX(462px) rotate(0deg) translateX(178px) rotate(0deg); }
    .rack[data-swapped=true] .board { transform:translateX(462px) rotate(180deg) translateX(-178px) rotate(-180deg); }
    .rack[data-swapped=true] .board:last-child { transform:translateX(178px) rotate(180deg) translateX(178px) rotate(-180deg); }
    .board span { padding-top:18px; }
    .board small { font-size:25px; color:#c0d5cd; }
    .pcb { position:relative; align-self:center; background:#28684d; border:4px solid #93b4a8;
      border-radius:22px; box-shadow:0 9px #0b1918; display:grid; place-items:center; }
    .pcb::before,.pcb::after { content:""; position:absolute; left:12px; right:12px; height:22px;
      background:radial-gradient(circle at 11px,#102322 6px,#ffda99 7px 10px,transparent 11px),
        radial-gradient(circle at calc(100% - 11px),#102322 6px,#ffda99 7px 10px,transparent 11px); }
    .pcb::before { top:10px; }
    .pcb::after { bottom:10px; }
    .env { width:210px; height:210px; }
    .env i { width:76px; height:82px; border:10px solid #102322; border-radius:5px;
      background:repeating-linear-gradient(0deg,#d5e5dc 0 7px,#243f38 7px 13px); }
    .env i::before,.env i::after { content:""; position:absolute; top:50px; left:-14px; width:43px; height:98px;
      border:7px solid #f4f4e4; border-radius:6px; background:repeating-linear-gradient(0deg,#93b4a8 0 18px,#f4f4e4 18px 24px); }
    .env i::after { left:auto; right:-14px; }
    .air { width:378px; height:193px; border-radius:48px 18px 18px 48px; border-color:#73bfe2;
      background:#1b4f69; grid-template-columns:1fr 118px; padding:0 24px; }
    .air b { width:160px; height:100px; background:#102322; color:#d5ecff; font:700 58px/90px ui-monospace,monospace;
      border:5px solid #93b4a8; border-radius:8px; }
    .air i { width:100px; height:90px; border-block:20px solid #102322;
      background:repeating-linear-gradient(90deg,#ffda99 0 7px,transparent 7px 13px); }
    .actions { display:flex; align-items:center; gap:18px; }
    .actions span { margin-left:auto; font-size:26px; color:#c0d5cd; }
    .read { width:1180px; justify-self:center; }
    :scope[data-cr-reframe] .rack[hidden] { display:grid !important; }
    :scope[data-cr-reframe] .read { display:none; }
    :scope[data-cr-reframe] .dock { width:480px; height:1000px; grid-template-columns:480px;
      grid-template-rows:460px 80px 460px; }
    :scope[data-cr-reframe] .exchange { transform:rotate(90deg); }
    :scope[data-cr-reframe] .rack .board { transform:none; }
    :scope[data-cr-reframe] .rack[data-swapped=false] .board:last-child,
    :scope[data-cr-reframe] .rack[data-swapped=true] .board:not(:last-child) { transform:translateY(540px); }
  `,
  build({ h, frame, stepper }) {
    const { service, devices } = catalogExample("temperature");
    const modules = ["kittenbot-envsensorv10", "kitronik-airqualityboardv10"].map(id => devices.find(d => d.id === id));
    const boards = modules.map((device, i) => h("div", { class: "board cr-motion", "data-cr-chart-mark": device.id },
      h("div", { class: `pcb ${i ? "air" : "env"}`, "aria-hidden": "true" },
        i ? h("b", {}, "°C") : null, h("i")),
      h("span", {}, h("small", {}, device.company), " ", h("b", {}, device.name))));
    const spare = h("strong");
    const dock = h("div", { class: "dock", "data-cr-chart": "service-swap" },
      h("div", { class: "socket" }, h("strong", {}, `${service.name} service`)),
      h("div", { class: "exchange" }, "⇄"), h("div", { class: "spare" }, spare), ...boards);
    const rack = h("div", { class: "rack", role: "img" },
      h("div", { class: "host" }, "Host", h("small", {}, "Thermostat app")),
      h("div", { class: "path" }, h("span", {}, "Read temperature"), h("span", {}, "Report °C")), dock);
    const read = h("div", { class: "read jd-card jd-diagram", hidden: true });
    const swap = h("button", { type: "button", class: "jd-primary" }, "Swap boards");
    const trace = h("button", { type: "button" });
    const status = h("span", { role: "status" });
    function showRead(open, step) {
      if (open && !read.firstChild) {
        const player = CracktroDiagram.create(scene);
        player.hooks.still();
        read.append(player.el);
      }
      rack.hidden = open;
      read.hidden = !open;
      trace.setAttribute("aria-expanded", String(open));
      trace.textContent = open ? "Show boards" : "Show one read";
      status.textContent = open ? "One example. The board can also return a stored sample." :
        `Reading from ${modules[step].name}. The value can differ.`;
    }
    const el = frame({ number: 3, topic: "PLUG / SERVICE CONTRACTS",
      title: "Change the board. Keep the read.",
      lead: "Bind the app to the new board’s Temperature service. The register and unit stay the same.",
      body: h("div", { class: "contract" }, rack, read, h("div", { class: "actions" }, swap, trace, status)), graphic: dock,
      sources: [["Jacdac catalogs", "https://jacdac.org/"], ["Jacdac technical report", "https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/"]] });
    const steps = stepper(1, { el, describe: ["Replace the Env Sensor with the Air Quality Board. The host still reads temperature in °C."],
      onStep(step) {
        spare.textContent = step ? "Replaced" : "Ready to swap";
        rack.setAttribute("aria-label", `Host reads temperature in °C from ${modules[step].company} ${modules[step].name}. ${spare.textContent}: ${modules[1 - step].company} ${modules[1 - step].name}.`);
        rack.dataset.swapped = String(!!step);
        showRead(false, step);
      },
    });
    swap.addEventListener("click", () => CracktroDeck.deck().step(steps.current() ? -1 : 1));
    trace.addEventListener("click", () => showRead(read.hidden, steps.current()));
    return { ...steps, group: "plug", el,
      notes: "What: Two catalog boards offer the Temperature service.\nWhy: The host reads the same register while each board handles its sensor.\nWhen: Swap boards and follow the fixed arrows. The socket represents a service, not a physical connector.",
    };
  },
});
