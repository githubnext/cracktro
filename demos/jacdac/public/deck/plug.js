/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";
import { modules } from "../bench.mjs";
import { CMD_GET_REG, TemperatureReg, TemperatureRegPack, jdunpack } from "../third-party/jacdac.mjs";

CracktroDeck.slide({
  id: "plug",
  scope: true,
  css: `
    .samples { display:grid; align-content:center; gap:28px; text-align:center; padding-bottom:20px; }
    .samples .jd-eyebrow { font-size:23px; }
    .readings { display:flex; justify-content:space-evenly; align-items:center; }
    .sample { display:grid; justify-items:center; align-content:center; width:480px; gap:18px; }
    .sample b { font-size:34px; }
    .sample strong { display:grid; place-items:center; width:450px; height:174px;
      font:800 105px/1 system-ui,sans-serif; font-variant-numeric:tabular-nums; letter-spacing:-.045em; }
    .air { position:relative; padding-left:105px; color:#ffca83; }
    .tube { position:absolute; left:38px; top:0; width:52px; height:194px; border:6px solid;
      border-radius:32px; padding:7px; display:flex; align-items:end; }
    .tube::before { content:""; position:absolute; left:-33px; top:22px; width:23px; height:133px;
      background:repeating-linear-gradient(currentColor 0 4px, transparent 4px 26px); }
    .tube::after { content:""; position:absolute; left:50%; bottom:-58px; transform:translateX(-50%);
      border-radius:50%; width:85px; height:85px; border:6px solid; background:#ff9c50;
      box-shadow:inset 0 0 0 7px #102322, 0 0 65px #ff9c5044; }
    .tube i { width:100%; background:#ff9c50; border-radius:20px; z-index:1; }
    .ice strong { position:relative; background:#b9edff linear-gradient(123deg,#b9edff 22%,#e4faff 22% 27%,
      #b9edff 27% 72%,#87cce9 72% 87%,#a6defa 87%); color:#112e46; border-radius:27px 12px 33px 16px;
      box-shadow:inset 0 9px #e4faff,inset 0 -14px #73bde4; }
    .ice strong::after { content:""; position:absolute; top:98%; left:6%; width:87%; height:54px;
      background:#73bde4; clip-path:polygon(0 0,6% 75%,9% 12%,17% 28%,20% 100%,23% 14%,
      45% 5%,48% 48%,51% 11%,80% 20%,83% 86%,86% 11%,92% 30%,94% 57%,100% 0); }
    .reply strong { color:#ffca83; border:6px double currentColor; border-radius:20px; background:#392d20; }
    .question strong { color:#c0d5cd; border:3px dashed currentColor; border-radius:20px; }
    .samples[data-live=true] .air strong { font-size:65px; }
    :scope[data-cr-reframe] .samples { width:550px; justify-self:center; }
    :scope[data-cr-reframe] .readings { flex-direction:column; gap:48px; }
    .prompt { font-size:31px; color:#d5e5dc; text-align:center; margin:30px 0 18px; }
    .answer { --cr-tween:transform .45s ease-out; }
    .question .answer { transform:translateY(-32px) scale(.82); }
    .worktop { display:grid; height:100%; grid-template-rows:1fr auto auto; }
    .worktop .jd-bench { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:18px 28px; }
    .worktop .jd-bus { display:none; }
    .worktop .jd-bindings { grid-column:2 / -1; justify-content:end; }
    .worktop .jd-controls { justify-content:center; }
    .worktop .jd-status { grid-column:1 / -1; margin:0; font-size:26px; }
  `,
  build({ h, frame, stepper }) {
    const fill = h("i"), setting = h("strong"), report = h("strong"), answer = h("strong", { class: "answer cr-motion" });
    const badge = h("div", { class: "jd-eyebrow" });
    const hostLabel = h("b");
    const host = h("div", {}, hostLabel, report);
    const result = h("div", {}, h("b", {}, "Host after the reply"), answer);
    const graphic = h("div", { class: "samples" }, badge,
      h("div", { class: "readings" },
        h("div", { class: "sample air" }, h("div", { class: "tube", role: "img", "aria-label": "Air temperature around A" }, fill),
          h("b", {}, "Air around A"), setting), host, result));
    const prompt = h("div", { class: "prompt" });
    let step, value, sample, sensor, changed = false;
    function render() {
      const live = value != null || !!sensor;
      graphic.dataset.live = String(live);
      badge.textContent = live ? `LIVE / ${sensor?.name ?? "WAITING FOR SENSOR"}` : "ILLUSTRATIVE EXAMPLE / SYNTHETIC";
      fill.style.height = `${live ? (value ?? 0) * 2 : 76}%`;
      setting.textContent = !live ? "38 °C" : value == null ? "Unplugged" : `Set to ${value} °C`;
      hostLabel.textContent = !live ? "Host before the read" : sample == null ? "Host · no report yet"
        : changed ? "Host · held report" : "Host · last report";
      host.className = `sample ${!live || changed ? "ice" : sample == null ? "question" : "reply"}`;
      report.textContent = !live ? "20 °C" : sample == null ? "—" : `${sample.toFixed(1)} °C`;
      result.hidden = live;
      result.className = `sample ${step ? "reply" : "question"}`;
      answer.textContent = step ? "38 °C" : "?";
      if (step && !live) prompt.textContent = "A reply updates the host. Switching the lamp takes a separate brightness write.";
      else if (!live) prompt.textContent = "The air warmed from 20 to 38 °C. What will the next read return?";
      else if (!sensor) prompt.textContent = "Wait for a thermometer to announce itself.";
      else if (sensor.name !== modules.temperature.label) prompt.textContent = `The slider changes A. A read asks ${sensor.name}.`;
      else if (sample == null) prompt.textContent = "Press Read temperature to take the first sample.";
      else prompt.textContent = changed ? "The old report is frozen. Read again to refresh it." : "Move the slider. Which number stays put?";
    }
    const stages = stepper(1, { el: graphic, onStep(n) { step = n; render(); },
      describe: ["A fresh report updates the host. Switching the lamp takes a separate brightness write."] });
    let packetId = 0;
    const { el: bench, enter, leave } = benchPanel(h, "plug", b => {
      const bound = b.binding("ambient");
      const next = b.reading("temperature");
      const rebound = sensor?.id !== bound?.id || sensor?.index !== bound?.index;
      const packet = b.trace[0];
      const received = bound && packet && packet.id !== packetId && packet.type === "Report" &&
        packet.address === bound.id && packet.index === bound.index &&
        packet.code === (CMD_GET_REG | TemperatureReg.Temperature) && packet.raw.length === 20;
      packetId = packet?.id;
      if (!received && !rebound && next === value) return;
      if (rebound) {
        sample = undefined;
        changed = false;
      } else if (next !== value && sample != null && bound?.name === modules.temperature.label) changed = true;
      value = next;
      sensor = bound;
      if (received) {
        [sample] = jdunpack(packet.raw.subarray(16), TemperatureRegPack.Temperature);
        changed = false;
      }
      render();
    });
    return { ...stages, enter(dir) { stages.enter(dir); enter(); }, leave, group: "plug",
      notes: "What: The illustrative 20 and 38 °C readings are synthetic. Plug in A to replace them with the live bench.\nWhy: Moving the slider leaves the host’s last sample frozen until a report arrives. Simulated readings can vary slightly.\nWhen: Read once, move the slider, predict the held value, then read again. Plug the lamp and write its brightness separately.",
      el: frame({ number: 2, topic: "PLUG / VIRTUAL ELECTRONICS",
      title: "The air warms. The last reading stays frozen.", lead: "Plug in A, read once, then move the slider. The host keeps its old number until a new report arrives.",
      body: h("div", { class: "worktop" }, graphic, prompt, bench), graphic,
      sources: [["jacdac-ts", "https://github.com/jacdac/jacdac-ts"]] }) };
  },
});
