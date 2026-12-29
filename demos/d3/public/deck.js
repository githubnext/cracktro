const d3Deck = window.CracktroDeck;

const css = `
  .slide.d3-workbench {
    --paper:#f4f0e7; --ink:#142936; --muted:#425968; --surface:#fffdf7;
    --pine:#145845; --mint:#c7e8d3; --rust:#9c3a24; --peach:#f4d2bf;
    --rule:#a5b1b0; --ui-accent:#145845;
    background:var(--paper); color:var(--ink);
    box-sizing:border-box; padding:65px 104px 115px;
    display:grid; grid-template-rows:40px auto minmax(0,1fr) 62px;
    align-content:stretch; row-gap:22px;
    font:500 32px/1.2 var(--sans);
  }
  .d3-workbench * { box-sizing:border-box; }
  .d3-workbench :is(h1,h2,h3,p,figure,ol,ul) { margin:0; }
  .d3-workbench :is(h1,h2,h3) { color:var(--ink); }
  .d3-mast {
    display:flex; align-items:center; justify-content:space-between;
    border-bottom:2px solid var(--rule); padding-bottom:10px;
    font:650 23px/1 var(--mono); text-transform:uppercase; letter-spacing:.09em;
  }
  .d3-mast span:first-child { color:var(--pine); white-space:nowrap; }
  .d3-heading { display:grid; gap:13px; }
  .d3-heading :is(h1,h2) { font:750 76px/.99 var(--sans); letter-spacing:-.035em; text-wrap:balance; }
  .d3-heading p { color:var(--muted); font-size:32px; line-height:1.17; text-wrap:pretty; }
  .d3-visual { min-height:0; min-width:0; width:100%; display:grid; align-items:center; }
  .d3-visual > svg { width:100%; height:100%; max-height:520px; }
  .d3-foot {
    min-height:0; display:flex; gap:16px; align-items:center; border-top:2px solid var(--rule);
    font:650 31px/1.12 var(--sans); color:var(--ink);
  }
  .d3-foot:not(:empty)::before { content:""; width:18px; height:18px; flex:none; background:var(--pine); rotate:45deg; }
  .d3-lanes { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:42px; }
  .d3-lane { min-width:0; padding:18px 24px; background:var(--surface); border:2px solid var(--rule); }
  .d3-lane :is(h3,strong) { font-weight:730; }
  .d3-row { min-width:0; min-height:79px; padding:9px 20px; list-style:none; background:var(--surface); color:var(--ink); }
  .d3-mark { color:var(--pine); }
  .d3-check { color:var(--pine); font-weight:800; }
  .d3-status { color:var(--muted); font:650 25px/1.18 var(--mono); }
  .d3-tween { --cr-tween: transform .5s ease; }
  .d3-slide-in { animation:d3-slide-in .48s cubic-bezier(.2,.68,.2,1) both paused; }
  @keyframes d3-slide-in { from { transform:translateX(-34px) scale(.94); } to { transform:none; } }
  .d3-workbench[data-cr-reframe] .d3-heading :is(h1,h2) { font-size:76px; }
`;

function kit({ h, preview }) {
  function workbench({ id, kicker, title, lead, visual, previewVisual = visual, foot }) {
    const headline = h(id === "paper-title" || id === "title" ? "h1" : "h2", {}, title);
    preview(previewVisual, "visual");
    return h("section", { class: `slide d3-workbench d3-${id}` },
      h("header", { class: "d3-mast" }, h("span", {}, "D3 / DOCUMENT LAB"), h("span", {}, kicker)),
      h("div", { class: "d3-heading" }, preview(headline, "title"), lead && h("p", {}, lead)),
      h("div", { class: "d3-visual" }, visual),
      h("footer", { class: "d3-foot" }, foot));
  }
  return { workbench };
}

const soundtrack = {
  seed: 13, bpm: 108, key: "G", scale: "dorian",
  motifs: {
    question: { degrees: [8, null, 10, 12, null, 9, 8, null] },
    match: { degrees: [8, null, 10, 12, 13, null, 12, 8] },
    bench: { degrees: [1, null, 5, null, 3, null, 5, null] },
  },
  layers: {
    lead: { instrument: "chip", motif: ["question", "match"], beats: .5, everyBars: 2, gain: .025 },
    bass: { instrument: "bass", motif: "bench", beats: .5, transpose: -12, gain: .025 },
    beat: { instrument: "kick", everyBars: .5, gain: .017 },
  },
  bands: { mechanism: { relay: { instrument: "mechanical", sync: "deck", everyBars: .25, gain: .008 } } },
};

d3Deck.create({
  width: 1920, height: 1080, scheme: "light", css, kit, autoStep: false, frameAnimations: true,
  sound: d3Deck.synth({ muted: false, soundtrack }),
  captions: window.CracktroCaptions,
  solo: { paper: "The paper", title: "The checkmark", identity: "What moves?", mechanism: "How the join works", benchmark: "The 2011 tests", "spatial-reveal": "Cracktro3D", finale: "Match what should persist" },
  last: "finale",
  spatial: { panelsPerSpread: 4, panels: { compose: { breakBefore: true } } },
  skins: { bench: {
    title: "Document lab", scheme: "light",
    band: { light: true, base: [244,240,231], pal: ["#f4f0e7","#f4f0e7","#f4f0e7","#f4f0e7"],
      grid: [20,41,54,0,0], accent: ["#145845","#9c3a24","#142936","#425968"] },
    tokens: { "--ui-accent": "#145845" },
    loader: { "--ld-bg": "#f4f0e7", "--ld-fg": "#142936", "--ld-accent": "#145845" },
  } },
  type: {
    sans: '"Mona Sans", system-ui, sans-serif',
    mono: '"Monaspace Neon", ui-monospace, monospace',
    faces: [
      { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", display: "swap" },
      { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "swap" },
    ],
  },
});
