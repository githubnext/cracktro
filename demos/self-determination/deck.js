(() => {
  const { create, skins } = window.CracktroDeck;
  const css = `
    .slide.sdt {
      --paper:#f6f0e2; --card:#fffbef; --ink:#272d29; --green:#204b3c; --soft:#e1e9d8;
      --rust:#903d2d; --warm:#f6dfd1; --muted:#505b52; --rule:#8e9b90;
      box-sizing:border-box; padding:70px 110px 98px;
      background:var(--paper); color:var(--ink); font:400 32px/1.35 system-ui,sans-serif;
      display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:27px;
    }
    .sdt :is(h1,h2,h3,p) { margin:0; color:inherit; }
    .sdt :is(h1,h2,h3) { font-family:Georgia,serif; font-style:normal; text-transform:none; letter-spacing:-.035em; }
    .sdt h1 { font-size:115px; line-height:.97; }
    .sdt h2 { font-size:77px; line-height:1.04; }
    .sdt .sdt-kicker,.sdt .sdt-label,.sdt .sdt-foot {
      font:700 22px/1.3 ui-monospace,monospace; letter-spacing:.07em; text-transform:uppercase;
    }
    .slide.sdt .sdt-kicker,.slide.sdt .sdt-label { color:var(--green); }
    .sdt header { display:grid; gap:12px; align-content:start; }
    .sdt .sdt-lead { color:var(--muted); font-size:34px; }
    .sdt .sdt-foot { padding-top:12px; border-top:2px solid var(--rule); color:var(--muted); }
    .sdt .sdt-cover { display:grid; grid-template-columns:.94fr 1.06fr; align-items:center; gap:65px; grid-row:1/3; }
    .sdt-cover h1 { max-width:9ch; }
    .sdt-cover .sdt-lead { font:400 48px/1.14 Georgia,serif; }
    .sdt .sdt-cover-art { width:100%; height:100%; min-height:0; }
    .sdt .sdt-art { display:block; width:100%; height:100%; min-height:0; }
    .sdt .sdt-ticket {
      min-width:0; border:2px solid var(--green); border-radius:22px; background:var(--card);
      box-shadow:0 12px 0 #204b3c24;
    }
    .sdt .sdt-ticket-top { display:flex; align-items:center; justify-content:space-between; gap:20px; padding:30px 38px; }
    .sdt-ticket-top h3 { font-size:49px; }
    .sdt .sdt-check { width:90px; height:90px; flex:none; }
    .sdt .sdt-compare { align-self:center; display:grid; grid-template-columns:1fr 1fr; gap:34px; }
    .sdt .sdt-drawer { border-top:2px dashed var(--rule); padding:28px 38px; min-height:225px; box-sizing:border-box; }
    .sdt .sdt-drawer[data-tone="warm"] { background:var(--warm); }
    .sdt .sdt-drawer[data-tone="cool"] { background:var(--soft); }
    .sdt .sdt-drawer blockquote { margin:10px 0; font:600 44px/1.14 Georgia,serif; }
    .sdt .sdt-drawer[aria-hidden="true"] { visibility:hidden; }
    .sdt .sdt-drawer[aria-hidden="false"] { animation:sdt-unfold .56s ease-out both; }
    .sdt .sdt-map { align-self:center; display:grid; gap:18px; }
    .sdt .sdt-groups { display:grid; grid-template-columns:1fr 4fr 1fr; gap:10px; text-align:center; }
    .sdt .sdt-groups span { padding:9px 5px; background:var(--soft); border-top:3px solid var(--green); }
    .sdt .sdt-groups span:first-child { background:var(--card); border-color:var(--rule); }
    .sdt .sdt-groups span:nth-child(2) { background:var(--warm); border-color:var(--rust); }
    .sdt .sdt-categories { display:grid; grid-template-columns:repeat(6,1fr); gap:10px; position:relative; }
    .sdt .sdt-category { text-align:center; padding:18px 4px; background:var(--card); min-width:0; }
    .sdt-category p { font-size:24px; color:var(--muted); margin-top:10px; }
    .sdt .sdt-cursor {
      position:absolute; box-sizing:border-box; left:0; top:0; bottom:0; width:calc((100% - 50px) / 6);
      border:4px solid var(--green); pointer-events:none; transition:transform .56s ease; z-index:1;
    }
    .sdt .sdt-readout { background:var(--card); border-left:6px solid var(--green); padding:22px 30px; min-height:125px; }
    .sdt .sdt-readout strong { display:block; font:700 45px/1.12 Georgia,serif; }
    .sdt .sdt-type { animation:sdt-type .48s steps(30,end) both; }
    .sdt .sdt-setting { align-self:center; display:grid; grid-template-columns:1fr .90fr; gap:42px; align-items:start; }
    .sdt .sdt-choice { position:relative; display:grid; gap:16px; }
    .sdt .sdt-choice button {
      cursor:pointer; font:700 35px/1.2 system-ui,sans-serif; border:2px solid var(--green);
      border-radius:10px; background:var(--card); color:var(--green); padding:18px 28px 18px 100px; text-align:left;
    }
    .sdt .sdt-choice button:focus-visible { outline:4px solid var(--rust); outline-offset:4px; }
    .sdt .sdt-choice button[aria-pressed="true"] { background:var(--soft); }
    .sdt .sdt-needle {
      position:absolute; width:44px; height:44px; top:17px; left:27px; background:var(--green);
      clip-path:polygon(0 0,100% 50%,0 100%); pointer-events:none; transition:transform .52s ease;
    }
    .sdt .sdt-plate { border:2px solid var(--green); padding:28px 38px; background:var(--card); }
    .sdt-plate h3 { font-size:43px; margin:9px 0; }
    .sdt .sdt-support-output { margin-top:26px; border-top:2px dashed var(--rule); padding-top:22px; min-height:184px; }
    .sdt .sdt-papers { align-self:center; display:grid; grid-template-columns:1fr 1fr; gap:40px; }
    .sdt .sdt-study { min-height:460px; padding:27px 35px; display:grid; align-content:start; gap:20px; }
    .sdt-study h3 { font-size:49px; }
    .sdt .sdt-method { width:100%; height:96px; display:block; }
    .sdt .sdt-study .sdt-reveal { display:grid; gap:14px; }
    .sdt .sdt-study-limit { border-top:2px dashed var(--rule); padding-top:15px; color:var(--muted); }
    .sdt .sdt-reveal[aria-hidden="true"] { visibility:hidden; }
    .sdt .sdt-reveal[aria-hidden="false"] { animation:sdt-unfold .56s ease-out both; }
    .sdt .sdt-transfer { align-self:center; display:grid; grid-template-columns:.90fr 1.1fr; gap:48px; align-items:center; }
    .sdt-transfer blockquote { margin:10px 0 24px; font:600 47px/1.14 Georgia,serif; }
    .sdt .sdt-transfer-art { height:480px; width:100%; }
    .sdt .sdt-crate { transition:transform .65s ease; }
    .sdt[data-step="2"] .sdt-crate { transform:translate(250px,-93px); }
    .sdt .sdt-route { stroke-dasharray:1; stroke-dashoffset:1; transition:stroke-dashoffset .65s ease; }
    .sdt[data-step="2"] .sdt-route { stroke-dashoffset:0; }
    @keyframes sdt-unfold { from { clip-path:inset(0 0 100%); transform:translateY(-28px); } to { clip-path:inset(0); transform:translateY(0); } }
    @keyframes sdt-type { from { clip-path:inset(0 100% 0 0); } to { clip-path:inset(0); } }
    .sdt.cr-still *, .motion-off .sdt * { animation:none !important; transition:none !important; }
    @media (prefers-reduced-motion:reduce) { .sdt * { animation:none !important; transition:none !important; } }
  `;

  const head = (h, kicker, heading, lead) => h("header", {},
    h("p", { class:"sdt-kicker" }, kicker), h("h2", {}, heading), h("p", { class:"sdt-lead" }, lead));
  const foot = (h, text) => h("p", { class:"sdt-foot" }, text);
  const check = s => s("svg", { class:"sdt-check", viewBox:"0 0 90 90", "aria-hidden":"true" },
    s("circle", { cx:45, cy:45, r:44, fill:"#204b3c" }),
    s("path", { d:"m24 44 14 14 28-29", fill:"none", stroke:"#fffbef", "stroke-width":7,
      "stroke-linecap":"round", "stroke-linejoin":"round" }));
  const reveal = (el, visible) => el.setAttribute("aria-hidden", String(!visible));
  const theme = {
    base:[246,240,226], pal:["#f6f0e2"], grid:[0,0,0,0,0],
    accent:["#204b3c","#903d2d","#e1e9d8","#272d29"], ang:0, cell:48, prog:[0],
  };
  create({
    width:1920, height:1080, scheme:"light", css, autoStep:false,
    skins:{ academic:skins.academic }, skin:"academic",
    themes:{ intro:theme, reasons:theme, context:theme, finale:theme },
    solo:{ intro:"Opening", reasons:"Reasons", context:"Context", finale:"Transfer" },
    last:"finale", captions:window.CracktroCaptions,
    kit:() => ({ sdtHead:head, sdtFoot:foot, sdtCheck:check, sdtReveal:reveal }),
  });
})();
