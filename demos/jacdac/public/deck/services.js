/* global CracktroDeck, CracktroDiagram */
import { catalogExample } from "../bench.mjs";
import scene from "../services.scene.json" with { type: "json" };

CracktroDeck.slide({
  id: "services",
  scope: true,
  css: `
    .contract { display:grid; grid-template-columns:1.75fr 1fr; height:100%; gap:42px; }
    .contract h3 { font-size:34px; margin:0; }
    .read { display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:16px; }
    .read small { color:#c0d5cd; font-size:24px; }
    .catalog { display:grid; grid-template-rows:auto 1fr auto 1fr; gap:18px; }
    .catalog > b { text-align:center; font:600 24px ui-monospace,monospace; color:#ffda99; }
    .board { position:relative; display:grid; align-content:center; gap:4px; background:#1f493a;
      border:3px solid #71968a; border-radius:18px; padding-left:90px; margin-left:24px; }
    .board::before { content:""; position:absolute; left:-30px; top:30%; width:55px; height:40%;
      background:#f4f4e4; border:8px solid #93b4a8; border-radius:7px; }
    .board small { font-size:24px; color:#d5e5dc; }
    .board b { font-size:37px; }
    .board code { margin-top:14px; font-size:24px; color:#ffda99; }
  `,
  build({ h, frame }) {
    const player = CracktroDiagram.create(scene);
    const { service, devices } = catalogExample("temperature");
    const board = device => h("div", { class: "board", role: "img",
      "aria-label": `${device.company} ${device.name} provides the ${service.name} service in degrees Celsius` },
      h("small", {}, device.company), h("b", {}, device.name), h("code", {}, `${service.name} service → °C`));
    const catalog = h("div", { class: "catalog" }, h("h3", {}, "Either module"),
      board(devices[1]), h("b", {}, "OR"), board(devices[2]));
    const body = h("div", { class: "contract" },
      h("div", { class: "read" }, h("h3", {}, "Same request from the host"),
        h("div", { class: "jd-card jd-diagram" }, player.el),
        h("small", {}, "One possible exchange. The module can also return a stored sample.")),
      catalog);
    return { ...player.hooks, group: "plug",
      notes: "What: Two catalog boards offer the Temperature service.\nWhy: The host reads the same register while each module handles its sensor.\nWhen: Trace the report, then swap boards in thought. The address changes, not the request type.",
      el: frame({ number: 3, topic: "PLUG / SERVICE CONTRACTS",
      title: "Change the board. Keep the read.", lead: "The host reads the same Temperature register. Each module handles its own sensor.",
      body, graphic: catalog,
      sources: [["Jacdac catalogs", "https://jacdac.org/"], ["2023 technical report", "https://www.microsoft.com/en-us/research/publication/jacdac-service-based-prototyping-of-embedded-systems/"]] }) };
  },
});
