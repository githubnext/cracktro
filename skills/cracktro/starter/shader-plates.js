// Shared by the Features band and the standalone shader gallery.
function shaderPlate(h, number, medium, title, accent, text, description, legend) {
  const host = h("div", { class: "plot", role: "img", "aria-label": description },
    h("p", { class: "fallback" }, description));
  const reading = h("div", { class: "reading" });
  const el = h("section", { class: `slide features plate plate-${number}` },
    h("div", { class: "folio" }, h("b", {}, "Field notes"), medium, h("span", {}, `0${number} / 03`)),
    h("div", { class: "copy" }, h("h1", {}, title, h("em", {}, accent)), h("p", {}, text), reading),
    host, h("div", { class: "legend" }, legend));
  return { el, host, reading };
}

const shaderPlateCSS = `
  .plate { --paper:#081723; --ink:#f4f6f0; --sub:#bfd2de; --rule:#365063; --mint:#54efd2; --gold:#ffca80;
    background:var(--paper); color:var(--ink); font:36px/1.42 system-ui,sans-serif; overflow:hidden; }
  body.light .plate { --paper:#f3f8f7; --ink:#0b2232; --sub:#344f62; --rule:#9ab4bf;
    --mint:#006256; --gold:#8c4300; }
  .plate .folio,.plate .legend,.plate .reading,.plate .endpoints {
    font:550 25px/1.4 ui-monospace,monospace; text-transform:uppercase; letter-spacing:2px; }
  .plate .folio { display:flex; align-items:center; gap:36px; position:absolute; inset:64px 104px auto;
    color:var(--sub); border-bottom:2px solid var(--rule); padding-bottom:26px; }
  .plate .folio b { color:var(--mint); padding-right:34px; border-right:2px solid var(--rule); }
  .plate .folio span { margin-left:auto; }
  .plate .copy { position:absolute; left:104px; top:50%; transform:translateY(-47%); width:680px; }
  .plate h1 { margin:0; font:690 105px/1.05 system-ui,sans-serif; letter-spacing:-5px; }
  .plate em { display:block; color:var(--mint); font:italic 112px/1.1 Georgia,serif; }
  .plate .copy p { margin:48px 0; max-width:615px; color:var(--sub); }
  .plate .reading { color:var(--gold); display:flex; align-items:center; gap:24px; letter-spacing:1px; }
  .plate .reading:not(:empty)::before { content:""; height:3px; width:48px; background:currentColor; }
  .plate .plot { position:absolute; right:104px; top:194px; width:936px; height:702px;
    display:grid; place-items:center; border:2px solid var(--rule); }
  .plate .fallback { margin:0; width:78%; font-size:38px; }
  .plate [data-rendered] .fallback { display:none; }
  .plate .legend { position:absolute; bottom:90px; right:104px; color:var(--sub); }
  .plate-1 .plot { top:300px; height:490px; }
  .plate .endpoints { position:absolute; inset:-64px 0 auto; display:flex; justify-content:space-between; }
  .plate .meter { position:relative; height:15px; width:500px; background:var(--rule); margin-top:22px; }
  .plate .meter::after { content:""; position:absolute; inset:0; background:var(--gold);
    transform:scaleX(var(--throughput,.8)); transform-origin:left; }
  .plate-2 .plot { width:740px; height:740px; right:190px; top:174px; }
  .plate-3 .plot { width:1100px; right:36px; border:0; }
`;
Object.assign(globalThis, { shaderPlate, shaderPlateCSS });
