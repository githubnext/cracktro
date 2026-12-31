/* global CracktroDeck */
const css = `
.jd-slide { background:#102322; color:#f4f4e4; padding:68px 90px 70px; display:grid;
  grid-template-rows:auto minmax(0,1fr) auto; gap:30px; font:28px/1.32 system-ui,sans-serif; }
.jd-slide h1,.jd-slide h2 { margin:8px 0; font-size:76px; line-height:1.04; letter-spacing:-.047em; }
.jd-slide h1 { font-size:92px; }
.jd-slide h3 { margin:0 0 15px; font-size:30px; }
.jd-slide p { margin:8px 0; }
.jd-lead { color:#c0d5cd; max-width:1370px; font-size:31px; }
.jd-eyebrow,.jd-footer,.jd-bus,.jd-bits,.jd-bindings { font:600 19px/1.25 ui-monospace,monospace; letter-spacing:.08em; }
.jd-eyebrow { color:#aef28b; }
.jd-footer { color:#c0d5cd; display:flex; align-items:center; gap:38px; border-top:1px solid #45655c; padding-top:16px; }
.jd-footer strong { color:#aef28b; margin-left:auto; }
.jd-slide a { color:#ffda99; text-underline-offset:.18em; }
.jd-slide button,.jd-slide select { font:600 23px/1.2 system-ui,sans-serif; color:#f4f4e4;
  background:#243f38; border:1px solid #71968a; border-radius:9px; padding:10px 15px; }
.jd-slide button:is(:disabled,[aria-disabled="true"]),.jd-slide input:disabled { opacity:.72; }
.jd-slide button[aria-pressed="true"] { background:#b8ee9a; color:#12241a; border-color:#b8ee9a; }
.jd-slide button.jd-primary { border-color:#ffda99; color:#ffda99; }
.jd-slide :is(button,input,select,a,[tabindex]):focus-visible { outline:4px solid #ffda99; outline-offset:3px; }
.jd-slide input[type="range"] { accent-color:#aef28b; width:235px; vertical-align:middle; }
.jd-slide [hidden] { display:none !important; }
.jd-body { min-height:0; }
.jd-split { display:grid; grid-template-columns: minmax(390px, .75fr) minmax(0, 1.65fr); gap:28px; height:100%; }
.jd-compare-card { padding:18px 22px; display:flex; flex-direction:column; gap:10px; }
.jd-compare-card p { margin:0; font-size:22px; }
.jd-compare { border-collapse:collapse; width:100%; font-size:21px; line-height:1.24; table-layout:fixed; }
.jd-compare caption { text-align:left; color:#c0d5cd; font-size:18px; padding-bottom:6px; }
.jd-compare th,.jd-compare td { border-bottom:1px solid #57796c; padding:7px 8px; text-align:left; vertical-align:top; }
.jd-compare thead th { color:#ffda99; font-size:23px; }
.jd-compare thead th:first-of-type { color:#aef28b; }
.jd-compare tbody th { color:#aef28b; width:15%; font-size:20px; }
.jd-compare tbody td:first-of-type { background:#1f4237; }
.jd-card,.jd-bench,.jd-3d { background:#18352e; border:1px solid #57796c; border-radius:18px; padding:28px; min-width:0; }
.jd-card p,.jd-card li { color:#d5e5dc; }
.jd-card label,.jd-controls label { display:flex; align-items:center; justify-content:space-between; gap:15px; }
.jd-card label { padding:10px 0; font-size:25px; }
.jd-bench { display:flex; flex-direction:column; gap:9px; font-size:22px; box-sizing:border-box; height:100%; min-height:0; }
.jd-bus { display:flex; justify-content:space-around; align-items:center; gap:9px; isolation:isolate; position:relative;
  min-height:84px; padding:8px 6px 22px; }
.jd-bus::before { content:""; position:absolute; z-index:-1; left:4%; right:4%; height:5px; background:#c89956; bottom:14px; }
.jd-slot { position:relative; flex:1; text-align:center; border:2px dashed #93b4a8; border-radius:8px;
  background:#102322; color:#d5e5dc; padding:10px 4px; font-size:clamp(13px,1vw,19px); letter-spacing:0; }
.jd-slot::after { content:""; width:4px; height:20px; position:absolute; top:100%; left:50%; background:#93b4a8; }
.jd-slot[data-connected="true"] { border-style:solid; border-color:#aef28b; background:#284b39; color:#d8ffc5; }
.jd-slot[data-connected="true"]::after { background:#aef28b; }
.jd-slot[data-lit="true"] { background:#f8cb7e; color:#241d12; border-color:#ffda99; }
.jd-slot[data-bound="true"] { box-shadow:inset 0 -4px 0 #ffda99; }
.jd-slot.jd-host { color:#ffda99; border-color:#ffda99; }
.jd-slot.jd-host::after { background:#ffda99; }
.jd-bindings,.jd-controls,.jd-bits,.jd-tracehead { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.jd-bindings span,.jd-bits span { background:#102322; border-radius:5px; padding:8px 10px; letter-spacing:0; }
.jd-slide .jd-status { margin-top:auto; min-height:1.35em; color:#ffda99; font-size:22px; }
.jd-slide .jd-devices { overflow-wrap:anywhere; color:#c0d5cd; font:19px/1.4 ui-monospace,monospace; }
.jd-trace { display:grid; grid-template-columns: .95fr 1.05fr; gap:20px; flex:1; min-height:0; }
.jd-trace > * { min-height:0; overflow:auto; }
.jd-tracehead { margin-bottom:8px; }
.jd-counts { color:#c0d5cd; font:18px ui-monospace,monospace; }
.jd-slide .jd-packet { display:block; font-size:19px; text-align:left; width:100%; margin-bottom:5px; padding:7px 10px; }
.jd-inspect { background:#102322; border-radius:8px; padding:12px 18px; }
.jd-inspect h3 { font-size:23px; margin-bottom:6px; }
.jd-fields { display:grid; grid-template-columns:1fr 1fr; gap:7px 12px; }
.jd-fields > div { display:grid; gap:2px; align-content:start; }
.jd-fields :is(b,code) { font:18px/1.24 ui-monospace,monospace; overflow-wrap:anywhere; }
.jd-fields b { color:#aef28b; }
.jd-3d { position:relative; height:100%; padding:0; overflow:hidden; }
.jd-3d > p { position:absolute; z-index:1; bottom:14px; left:24px; color:#d5e5dc; font-size:23px; }
.jd-diagram { display:grid; grid-template-rows:minmax(0,1fr); height:100%; padding:6px; }
.jd-diagram > * { min-height:0; }
.jd-memory { display:flex; flex-direction:column; gap:18px; }
.jd-memory-summary { font-size:21px; }
.jd-cells { display:grid; grid-template-columns:repeat(16, 1fr); gap:6px; }
.jd-cell { height:33px; border:1px solid #71968a; border-radius:3px; background:#102322; }
.jd-cell.buffer { background:#aef28b; }.jd-cell.stack { background:#73bfe2; }
.jd-cell.crc { background:#f8cb7e; }.jd-cell.flags { background:#f7a8a4; }
.jd-cells[data-phase="3"] .buffer,.jd-cells[data-phase="4"] .buffer { background:#f8cb7e; }
.jd-packet-layout { display:flex; gap:4px; font:18px/1.26 ui-monospace,monospace; }
.jd-packet-layout span { background:#453923; color:#ffda99; padding:8px; border-radius:4px; }
.jd-anatomy span { min-height:54px; display:grid; align-items:center; padding:12px; }
.jd-anatomy span:nth-child(2) { background:#1b3d58; color:#d5ecff; }
.jd-anatomy span:nth-child(3) { background:#284b39; color:#d8ffc5; }
.jd-twin-split { grid-template-columns: 1fr 1.12fr; gap:54px; }
.jd-twin-task p { font-size:25px; margin:22px 0 0; color:#d5e5dc; }
.jd-mirror { display:grid; grid-template-columns:1fr 1fr; text-align:center; }
.jd-probe { display:grid; justify-items:center; gap:6px; position:relative; color:#aef28b; padding-bottom:36px; }
.jd-probe b { font-size:36px; }
.jd-probe span { font:24px ui-monospace,monospace; }
.jd-physical { color:#ffda99; }
.jd-stem { position:relative; height:166px; width:50px; border:6px solid; border-radius:28px 28px 0 0; margin:4px 0 60px; }
.jd-stem::before { content:""; position:absolute; left:50%; bottom:-56px; transform:translateX(-50%); width:106px; height:106px; border:6px solid; border-radius:50%; background:#102322; }
.jd-stem::after { content:"°"; position:absolute; font:96px/1 system-ui; left:50%; transform:translateX(-50%); bottom:-60px; }
.jd-virtual .jd-stem,.jd-virtual .jd-stem::before { border-style:dashed; }
.jd-probe::after { content:""; position:absolute; bottom:0; width:50%; height:26px; border-bottom:4px solid; }
.jd-virtual::after { left:50%; border-left:4px dashed; }
.jd-physical::after { right:50%; border-right:4px solid; }
.jd-mirror strong { grid-column:span 2; margin:auto; padding:10px 34px; background:#e9f3dd; color:#102322; font:700 30px ui-monospace,monospace; border-radius:10px; }
.jd-mirror[data-source="virtual"] .jd-physical,.jd-mirror[data-source="physical"] .jd-virtual { opacity:.55; }
.jd-lab { height:100%; display:grid; grid-template-rows:minmax(0,1fr) auto; gap:14px; }
.jd-lab > .jd-controls { justify-content:center; gap:24px; font-size:23px; color:#c0d5cd; }
.jd-lab .jd-bench { gap:6px; padding:14px 24px; }
.jd-slide[data-cr-reframe] .jd-experiment[hidden] { display:grid !important; }
.jd-slide[data-cr-reframe] .jd-lab .jd-bench { display:none; }
.jd-slide[data-cr-reframe] :is(.jd-3d > p,.jd-binding-map .address,.jd-lens > .direction,.jd-lens > code,.ram-example small,.ram-reserve,.ram-reuse) { display:none; }
.jd-slide[data-cr-reframe] .ram-example { grid-template-columns:390px 170px 220px; width:780px; }
.jd-slide[data-cr-reframe] .budget-model[hidden] { display:grid !important; }
.jd-slide[data-cr-reframe] :is(.budget-summary,.budget-key,.budget-cost span,.budget-pair b) { display:none; }
.jd-slide[data-cr-reframe] .jd-load-graphic [data-cr-chart-mark] { animation:none; }
.jd-experiment { display:grid; justify-items:center; align-content:center; gap:18px; }
.jd-experiment p { font-size:32px; }
.jd-experiment .jd-primary { font-size:29px; padding:14px 24px; }
.jd-patchboard { display:grid; width:100%; grid-template-columns:1fr 1.15fr 1fr; align-items:center; text-align:center; }
.jd-jack { position:relative; display:grid; justify-items:center; gap:12px; color:#c0d5cd; }
.jd-jack b { display:grid; place-items:center; width:164px; height:164px; border-radius:50%; border:16px double currentColor; font:700 82px ui-monospace,monospace; background:#102322; }
.jd-jack code { font-size:25px; }
.jd-jack[data-removed="true"] code { text-decoration:line-through; color:#f7a8a4; }
.jd-jack[data-removed="true"] b { color:#f7a8a4; transform:rotate(-22deg); }
.jd-jack[data-removed="true"]::after { width:calc(50% - 145px); color:#f7a8a4; }
.jd-jack b { --cr-tween:transform .45s ease-out; }
.jd-jack::after { content:""; position:absolute; top:80px; width:calc(50% - 82px); right:0; border-top:8px dashed; }
.jd-jack:last-child::after { left:0; }
.jd-switch { display:grid; gap:5px; justify-items:center; align-content:center; height:260px; border:5px solid #ffda99; border-radius:130px; background:#453923; color:#ffda99; }
.jd-switch strong { font:700 84px/1.05 ui-monospace,monospace; letter-spacing:-.05em; }
.jd-switch small { font:22px ui-monospace,monospace; letter-spacing:.15em; }
.jd-patchboard[data-bound="a"] .jd-jack:first-child,.jd-patchboard[data-bound="b"] .jd-jack:last-child { color:#aef28b; }
.jd-patchboard[data-bound="a"] .jd-jack:first-child::after,.jd-patchboard[data-bound="b"] .jd-jack:last-child::after { border-top-style:solid; }
.jd-patchboard[data-bound="a"] .jd-jack:first-child b,.jd-patchboard[data-bound="b"] .jd-jack:last-child b { background:#aef28b; color:#102322; outline:5px solid #aef28b; }
`;

const kit = ({ h, preview }) => ({
  frame({ number, topic, title, lead, body, graphic = body, sources = [] }) {
    const heading = preview(h(number === 1 ? "h1" : "h2", {}, title), "title");
    preview(graphic, "visual");
    return h("section", { class: "slide jd-slide" },
      h("header", {}, h("div", { class: "jd-eyebrow" }, `${String(number).padStart(2, "0")} / 10   •   ${topic}`),
        heading, h("p", { class: "jd-lead" }, lead)),
      h("div", { class: "jd-body" }, body),
      h("footer", { class: "jd-footer" }, ...sources.map(([label, url]) => h("a", { href: url }, label)),
        h("strong", {}, "JACDAC / FIELD NOTES")));
  },
});

CracktroDeck.create({
  width: 1920, height: 1080, scheme: "dark", autoStep: false, frameAnimations: true, css, kit,
  captions: window.CracktroCaptions,
  solo: { plug: "01 / Plug", trace: "02 / Trace", fit: "03 / Fit" },
  spatial: { panelsPerSpread: 4, panels: { discover: { breakBefore: true }, ram: { breakBefore: true } } },
});
