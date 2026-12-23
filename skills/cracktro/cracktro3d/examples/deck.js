/* global CracktroDeck */
function study(h, number, topic, title, accent, caption, description, spec, { fullScreen, mount, ...options } = {}) {
  const host = h("div", { class: "study-view", role: "img", "aria-label": description },
    h("p", { class: "study-fallback" }, description));
  const readout = h("div", { class: "study-reading", role: "status" });
  const el = h("section", { class: "slide study" }, host,
    h("div", { class: "study-kicker" }, h("b", {}, `0${number}`), topic),
    h("div", { class: "study-copy" }, h("h1", {}, title, h("em", {}, accent)), h("p", {}, caption), readout),
    h("div", { class: "study-foot" }, `Cracktro3D   /   Spatial studies   /   0${number} of 04`));
  const view = mount ? mount(el, host) : CracktroDeck.scene3D(el, spec, fullScreen ? options : { ...options, host });
  return { el, view, readout };
}

// Soundings: one A holds while the same F# changes position, depth and phase.
const soundtrack = {
  key: "D", bpm: 108,
  motifs: {
    orbit: { degrees: [12, null, 15, 16, 13, null, 12, 9] },
    drift: { degrees: [12, 13, null, 16, 15, null, 12, 8] },
  },
  layers: {
    arc: { instrument: "chip", motif: ["orbit", "drift"], beats: .5, gain: .04, cutoff: 1300 },
  },
  bands: { dark: { axis: { instrument: "pad", notes: [57], gain: .026, cutoff: 520 } } },
  slides: {
    replicas: {
      reflection: { instrument: "drone", notes: [66], bind: {
        gain: { source: "--reveal-1", range: [0, .023] },
        pan: { source: "--reveal-2", range: [-.55, .55] },
      } },
    },
    backlog: {
      rim: { instrument: "drone", notes: [66], bind: {
        gain: { source: "--waiting", input: [15, 55], range: [.023, 0], smooth: .24 },
      } },
      floor: { instrument: "pad", notes: [54], cutoff: 480, bind: {
        gain: { source: "--waiting", input: [15, 55], range: [0, .03], smooth: .24 },
      } },
    },
    interference: {
      trough: { instrument: "pad", notes: [54], cutoff: 480, bind: {
        gain: { source: "--swell", input: [-1, 1], range: [0, .03] },
      } },
      crest: { instrument: "drone", notes: [66], bind: {
        gain: { source: "--swell", input: [-1, 1], range: [.023, 0] },
      } },
    },
  },
};

CracktroDeck.create({ scheme: "dark",
  sound: CracktroDeck.synth({ muted: false, soundtrack }),
  css: `
  .study { overflow:hidden; background:radial-gradient(ellipse 53% 65% at 70% 47%,#12354b,#081624 76%,#07131e);
    color:#f3f8ff; font:36px/1.38 system-ui,sans-serif; }
  .study-view { position:absolute; inset:0 0 0 34%; }
  .study-view:has(.cracktro-voxel) { bottom:138px; overflow:hidden; }
  .study-view:has([data-rendered]) .study-fallback, .study [data-rendered] .study-fallback, .study[data-rendered] .study-fallback { display:none; }
  .study-fallback { margin:32% auto; width:65%; border-left:4px solid #64efd9; padding-left:40px; }
  .study-copy { position:absolute; top:50%; transform:translateY(-50%); left:106px; width:616px; }
  .study-copy h1 { margin:0; font:680 96px/1.06 system-ui,sans-serif; letter-spacing:-5px; }
  .study-copy em { display:block; color:#69f5db; font:italic 100px/1.08 Georgia,serif; }
  .study-copy p { margin:46px 0 52px; max-width:550px; color:#d2e2ed; }
  .study-kicker,.study-foot,.study-reading { font:500 23px/1.4 ui-monospace,monospace; letter-spacing:2px; text-transform:uppercase; }
  .study-kicker,.study-foot { position:absolute; left:106px; right:106px; display:flex; align-items:center; }
  .study-kicker { top:72px; gap:24px; color:#bcd2e3; }
  .study-kicker b { color:#69f5db; border-right:2px solid #45647a; padding-right:24px; }
  .study-foot { bottom:68px; border-top:2px solid #284155; padding-top:24px; justify-content:space-between; color:#a8bed2; white-space:pre; }
  .study-reading { display:flex; align-items:center; gap:20px; color:#ffca72; letter-spacing:1px; }
  .study-reading::before { content:""; width:40px; height:3px; background:currentColor; }
` });
