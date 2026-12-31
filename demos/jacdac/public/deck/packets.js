/* global CracktroDeck */
import { benchPanel } from "../panels.mjs";
import { catalogExample, hex } from "../bench.mjs";
import { CMD_GET_REG, TemperatureReg, jdpack, jdunpack } from "../third-party/jacdac.mjs";

CracktroDeck.slide({
  id: "packets",
  scope: true,
  css: `
    .jd-split { grid-template-columns: 620px minmax(0,1fr); }
    .jd-lens { display:flex; flex-direction:column; justify-content:space-evenly; gap:15px; padding:6px 22px 6px 0; }
    .jd-lens .jd-eyebrow { color:#ffda99; }
    .jd-lens .direction { display:flex; align-items:center; justify-content:space-between; font-size:30px; }
    .jd-lens code { font:22px ui-monospace,monospace; color:#c0d5cd; }
    .jd-octets { display:grid; grid-template-columns:repeat(4,1fr); gap:9px; }
    .jd-octets b, .jd-empty { text-align:center; border-radius:10px; }
    .jd-empty { border:2px dashed #93b4a8; padding:20px; color:#c0d5cd; font-size:25px; }
    .jd-octets b { font:700 64px/1.6 ui-monospace,monospace; background:#aef28b; color:#102322; }
    .jd-value { font-size:86px; line-height:1; color:#aef28b; letter-spacing:-.04em; }
    .jd-lens .decode { font-size:26px; }
    .jd-bench input[type="range"] { width:180px; }
    .jd-anatomy span { padding:8px; min-height:42px; }
    .jd-inspect { padding:8px 12px; }
    .jd-fields { gap:4px 10px; }
  `,
  build({ h, frame }) {
    const { service } = catalogExample("temperature");
    const register = service.packets.find(p => p.identifier === TemperatureReg.Temperature);
    const code = CMD_GET_REG | register.identifier;
    const example = jdpack(register.packFormat, [22.5]);
    const source = h("div", { class: "jd-eyebrow" });
    const octets = Array.from(example, () => h("b", {}));
    const decode = h("code", { class: "decode" });
    const value = h("strong", { class: "jd-value" });
    const direction = (text, count) => h("div", { class: "direction" },
      h("strong", {}, text), h("code", {}, `0x${hex(code, 4)} · ${count} B`));
    const report = h("div", { class: "jd-octets", role: "img" }, ...octets);
    const graphic = h("div", { class: "jd-lens" }, source,
      direction("Read → thermometer", 0), h("div", { class: "jd-empty" }, "No payload"),
      direction("Report → host", example.length), report,
      decode, value, h("code", {}, "Signed, little-endian · 10 fractional bits"));
    let displayed;
    function show(packet) {
      const payload = packet ? packet.raw.subarray(16) : example;
      if (displayed === (packet ?? example)) return;
      displayed = packet ?? example;
      source.textContent = packet ? `LAST TEMP REPORT / ${packet.endpoint}` : "EXAMPLE / TEMPERATURE REGISTER";
      octets.forEach((el, i) => { el.textContent = hex(payload[i]); });
      report.setAttribute("aria-label", `Report bytes: ${octets.map(el => el.textContent).join(" ")}`);
      const [degrees] = jdunpack(payload, register.packFormat);
      const integer = new DataView(payload.buffer, payload.byteOffset, payload.length).getInt32(0, true);
      const rounded = degrees.toFixed(1);
      decode.textContent = `${integer} ÷ ${2 ** register.fields[0].shift} ${degrees === Number(rounded) ? "=" : "≈"}`;
      value.textContent = `${rounded} °C`;
    }
    show();
    const { el: bench, enter, leave } = benchPanel(h, "packets", b => {
      show(b.trace.find(p => p.type === "Report" && p.service === service.name &&
        p.code === code && p.raw.length === 16 + example.length));
    });
    return { enter, leave, group: "trace",
      notes: "What: A temperature read has no payload; its report carries four bytes.\nWhy: The register definition turns bytes into a signed temperature, not a string of digits.\nWhen: Plug a thermometer, read it, and compare the latest temperature with a selected trace entry.",
      el: frame({ number: 5, topic: "TRACE / PACKET ANATOMY",
      title: "Four bytes answer the temperature read.", lead: "The read names the register. The report uses the same code and adds the value.",
      body: h("div", { class: "jd-split" }, graphic, bench), graphic,
      sources: [["Jacdac protocol", "https://jacdac.github.io/jacdac-docs/reference/protocol/"], ["Temperature register", "https://github.com/microsoft/jacdac/blob/main/services/temperature.md"]] }) };
  },
});
