/* global CracktroDeck */
import { memoryPanel } from "../panels.mjs";

CracktroDeck.slide({
  id: "ram",
  scope: true,
  css: `
    .ram-lesson { display:grid; grid-template-rows:256px 1fr; gap:24px; height:100%; }
    .ram-example { display:grid; grid-template-columns:390px 170px 220px 310px 1fr; align-items:center; }
    .ram-example small { display:block; font:600 21px ui-monospace,monospace; letter-spacing:.06em; color:#c0d5cd; }
    .ram-reads { display:grid; gap:24px; font-size:34px; }
    .ram-reads b { display:flex; align-items:center; gap:18px; }
    .ram-reads i { font:600 24px ui-monospace,monospace; color:#aef28b; }
    .ram-join { height:70px; border:5px solid #aef28b; border-left:0; border-radius:0 24px 24px 0;
      margin-right:66px; position:relative; top:24px; }
    .ram-join::after { content:""; position:absolute; top:calc(50% - 2.5px); left:100%; width:72px; border-top:5px solid #aef28b; }
    .ram-bit { display:grid; justify-items:center; background:#aef28b; color:#102322; border-radius:26px;
      font-weight:700; font-size:30px; padding:10px 0 22px; }
    .ram-bit strong { font:800 142px/1 system-ui,sans-serif; }
    .ram-reserve { text-align:center; color:#aef28b; font-size:26px; }
    .ram-reserve::after { content:""; display:block; height:36px; margin:6px 16px 0;
      background:currentColor; clip-path:polygon(0 43%,91% 43%,91% 0,100% 50%,91% 100%,91% 57%,0 57%); }
    .ram-reuse { font-size:32px; }
    .ram-reuse strong { font-size:49px; letter-spacing:-.04em; display:block; }
    .ram-reuse b { color:#ffda99; }
    .ram-slots { height:45px; margin:16px 0; background:repeating-linear-gradient(to right,#ffda99 0 calc(100% / 24 - 4px),transparent calc(100% / 24 - 4px) calc(100% / 24)); }
    .jd-memory { display:grid; grid-template-columns:720px 1fr; grid-template-rows:auto auto 1fr auto;
      align-items:center; gap:14px 32px; padding:20px 26px; }
    .jd-memory .jd-controls,.jd-memory .ram-clock { grid-column:1/-1; }
    .jd-memory .jd-status { text-align:right; margin:0; font-size:24px; }
    .ram-allocation { display:grid; align-items:center; grid-template-columns:340px 1fr; gap:20px; }
    .ram-allocation .jd-cells { gap:4px; }
    .ram-allocation .jd-cell { height:20px; }
    .ram-allocation .jd-memory-summary { white-space:pre-line; font-size:20px; line-height:1.35; margin:0; }
    .ram-live { display:grid; gap:12px; }
    .ram-live .jd-bits span[data-on="true"] { color:#102322; background:#aef28b; }
    .ram-live .jd-packet-layout span { min-width:max-content; }
    .ram-clock { color:#c0d5cd; font-size:22px; }
  `,
  build({ h, frame }) {
    const memory = memoryPanel(h);
    const example = h("div", { class: "ram-example" },
      h("div", { class: "ram-reads" }, h("small", {}, "EXAMPLE / BEFORE REPLY"),
        ...["01", "02"].map(n => h("b", {}, h("i", {}, n), "Read temperature"))),
      h("div", { class: "ram-join", role: "img", "aria-label": "Both reads set the same pending flag" }),
      h("div", { class: "ram-bit" }, h("strong", {}, "1"), "pending bit"),
      h("div", { class: "ram-reserve" }, "Reserve the wire"),
      h("div", { class: "ram-reuse" }, h("strong", {}, "One shared 24 B buffer"),
        h("div", { class: "ram-slots" }), "RX · receive", h("b", {}, "  →  TX · build reply")));
    return { group: "fit",
      notes: `What: Two temperature requests set one flag until the response is built.
Why: A 64-byte chip can reuse its receive buffer instead of storing queued packets.
When: Queue temperature twice, then step through reservation, construction and software transmission.`,
      el: frame({ number: 7, topic: "FIT / 64–96 BYTE PADAUK MCUS",
      title: "Two reads. One pending bit.", lead: "The chip remembers which reply it owes, not how many times you asked.",
      body: h("div", { class: "ram-lesson" }, example, memory.el), graphic: example,
      sources: [["PADAUK firmware (historical)", "https://github.com/microsoft/jacdac-padauk"], ["PLDI 2024 · §5.3.2", "https://doi.org/10.1145/3656405"]] }) };
  },
});
