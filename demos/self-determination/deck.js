(() => {
  const { create, skins, synth } = window.CracktroDeck;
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
    .sdt h2 { font-size:77px; line-height:1.04; }
    .sdt .sdt-kicker,.sdt .sdt-label,.sdt .sdt-foot {
      font:700 22px/1.3 ui-monospace,monospace; letter-spacing:.07em; text-transform:uppercase;
    }
    .slide.sdt .sdt-kicker,.slide.sdt .sdt-label { color:var(--green); }
    .sdt header { display:grid; gap:12px; align-content:start; }
    .sdt .sdt-lead { color:var(--muted); font-size:34px; }
    .sdt .sdt-foot { padding-top:12px; border-top:2px solid var(--rule); color:var(--muted); }
    .sdt .sdt-cover { display:grid; grid-template-columns:.94fr 1.06fr; align-items:center; gap:65px; grid-row:1/3; }
    .sdt .sdt-cover-art { width:100%; height:100%; min-height:0; }
    .sdt.cr-still *, .motion-off .sdt * { animation:none !important; transition:none !important; }
    @media (prefers-reduced-motion:reduce) { .sdt * { animation:none !important; transition:none !important; } }
  `;

  const head = (h, kicker, heading, lead) => h("header", {},
    h("p", { class:"sdt-kicker" }, kicker), h("h2", {}, heading), h("p", { class:"sdt-lead" }, lead));
  const foot = (h, text) => h("p", { class:"sdt-foot" }, text);
  const reveal = (el, visible) => el.setAttribute("aria-hidden", String(!visible));
  const theme = {
    base:[246,240,226], pal:["#f6f0e2"], grid:[0,0,0,0,0],
    accent:["#204b3c","#903d2d","#e1e9d8","#272d29"], ang:0, cell:48, prog:[0],
  };
  function carbonCopy() {
    const slip = step => ({ instrument:"texture", gain:.038, cutoff:1600, pan:.25, cue:{ step } });
    const margin = (source, note, pan) => ({
      instrument:"pad", notes:[note], pan, cutoff:740,
      bind:{ gain:{ source, range:[.0015,.016], smooth:.2 } },
    });
    return synth({ soundtrack:{
      seed:1745, bpm:72, key:"G",
      motifs:{ double:{ degrees:[null,5,1,null,null,5,1] } },
      slides:{
        title:{
          tickets:{ instrument:"pluck", motif:"double", beats:.5, everyBars:16, gain:.035, cutoff:900 },
        },
        "same-task":{ top:slip(1), bottom:slip(2) },
        support:{
          pin:{ instrument:"drone", notes:[55], gain:.014 },
          fork:margin("--formats", 62, .32),
          marks:margin("--checks", 59, .32),
          exchange:margin("--voices", 64, -.32),
        },
      },
    } });
  }
  const scored = new URLSearchParams(location.search).get("score") === "1";
  create({
    width:1920, height:1080, scheme:"light", css, autoStep:false,
    sound:scored ? carbonCopy() : undefined, scoreButton:true,
    skins:{ academic:scored ? { ...skins.academic, sound:{ ui:0 } } : skins.academic }, skin:"academic",
    themes:{ intro:theme, reasons:theme, context:theme, finale:theme },
    solo:{ intro:"Opening", reasons:"Reasons", context:"Context", finale:"Transfer" },
    last:"finale", captions:window.CracktroCaptions,
    kit:() => ({ sdtHead:head, sdtFoot:foot, sdtReveal:reveal }),
  });
})();
