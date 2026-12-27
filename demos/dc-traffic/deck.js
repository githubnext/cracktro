(() => {
  const css = `
    .slide.dc {
      --paper:#f8f7f2; --ink:#14232f; --muted:#4a5966; --teal:#00695f; --amber:#a3410a; --rule:#c2ccd2;
      display:grid; box-sizing:border-box; padding:56px 128px 104px;
      grid-template:32px 80px 48px 640px 44px / minmax(0,1fr); gap:19px;
      color:var(--ink); background:var(--paper); font:400 32px/1.3 system-ui,sans-serif;
      font-variant-numeric:tabular-nums;
    }
    .slide.dc p { margin:0; }
    .slide.dc h1, .slide.dc h2 {
      margin:0; font:760 70px/80px system-ui,sans-serif; color:inherit; letter-spacing:-.045em; text-transform:none;
    }
    .dc-tag, .dc-mono { font-family:ui-monospace,monospace; }
    .dc-tag { font-size:25px; font-weight:750; color:var(--teal); letter-spacing:.1em; text-transform:uppercase; }
    .dc-tag::before { content:""; display:inline-block; width:14px; height:24px; background:var(--amber); margin-right:18px; vertical-align:-3px; }
    .dc-lead { color:var(--muted); font-size:34px; }
    .dc-stage { min-width:0; min-height:0; }
    .dc-foot { border-top:2px solid var(--rule); padding-top:9px; color:var(--muted); font-size:26px; }
    .slide.dc:not(.cover) { grid-template-columns:minmax(0,1fr) auto; }
    .dc:not(.cover) > :is(.dc-tag,h2,.dc-lead,.dc-stage) { grid-column:1/-1; }
    .dc:not(.cover) > .cr-bib-footer { position:static; grid-area:5/2; max-width:none; align-self:start; }
    .dc a { color:var(--teal); text-underline-offset:.16em; }
    .dc button {
      color:var(--teal); background:var(--paper); border:3px solid var(--teal); border-radius:12px;
      padding:10px 22px; min-height:60px; cursor:pointer; font:680 29px/1.2 system-ui,sans-serif;
    }
    .dc button:enabled:hover { text-decoration:underline; text-underline-offset:.14em; }
    .dc button:is([aria-pressed=true],[aria-selected=true],.primary) { color:var(--paper); background:var(--teal); }
    .dc button:disabled { cursor:default; color:var(--muted); border-color:var(--rule); background:var(--paper); }
    .dc button[data-cr-explain] {
      display:inline-flex; align-items:center; gap:var(--math-gap,10px); width:auto; height:auto; opacity:1; margin-left:auto;
    }
    .dc :is(input,select) { accent-color:var(--teal); font:inherit; }
    .dc :focus-visible { outline:5px solid var(--amber); outline-offset:5px; }
    .dc-move { --cr-tween:transform .42s cubic-bezier(.2,.7,.25,1); }
    .dc.active .dc-enter { animation:dc-entry .46s ease-out both paused; }
    @keyframes dc-entry { from { opacity:.25; transform:translateX(-24px); } to { opacity:1; transform:none; } }
    html.motion-off .dc .dc-enter, .dc.cr-still .dc-enter { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .dc.active .dc-enter { animation:none; }
    }
  `;
  const theme = {
    base:[248,247,242], pal:["#f8f7f2","#f1f2ee","#edf3f1","#f8f7f2"],
    grid:[20,35,47,.025,.075], accent:["#00695f","#a3410a","#14232f"], cell:48, ang:0, prog:[.03],
  };
  const soundtrack = {
    seed:2010, bpm:92, key:"A", scale:"dorian",
    motifs:{
      pulse:{ degrees:[1,null,5,null,8,null,5,null] },
      spill:{ degrees:[8,10,12,null,10,8,null,null] },
      audit:{ degrees:[5,null,4,null,3,null,1,null] },
      anchor:{ degrees:[1,null,null,null,5,null,null,null] },
    },
    layers:{
      clock:{ instrument:"pluck", motif:["pulse","pulse","spill","audit"], everyBars:2, gain:.052, cutoff:1200 },
      register:{ instrument:"bass", motif:"anchor", everyBars:2, transpose:-12, gain:.024 },
    },
    bands:{
      template:{ tick:{ instrument:"mechanical", everyBars:1, gain:.011 } },
      dashboard:{ echo:{ instrument:"bloom", motif:["spill","audit"], everyBars:2, gain:.021, cutoff:800 } },
    },
  };
  window.CracktroDeck.create({
    width:1920, height:1080, frameAnimations:true, autoStep:false, scheme:"light",
    css, sound:window.CracktroDeck.synth({ muted:false, soundtrack }),
    themes:{ intro:theme, template:theme, dashboard:theme, finale:theme },
    solo:{ intro:"Same load", template:"Audit the template", dashboard:"Audit the dashboard", finale:"Trace the wait" },
    captions:window.CracktroCaptions,
    type:{ sans:"system-ui, sans-serif", display:"system-ui, sans-serif", mono:"ui-monospace, monospace" },
    kit:({ h, s, svgLabel, preview }) => ({
      ink:"var(--ink)", muted:"var(--muted)", teal:"var(--teal)", amber:"var(--amber)", rule:"var(--rule)",
      button:(label, onclick) => h("button", { type:"button", onclick }, label),
      showMath:config => {
        const button = window.CracktroDeck.explain(config);
        button.append(h("span", {}, "Show the math"));
        return button;
      },
      chart:(width, height, attrs, ...marks) =>
        s("svg", { viewBox:`0 0 ${width} ${height}`, role:"img", "data-cr-chart":"", ...attrs }, ...marks),
      arrowHead:window.CracktroDeck.aw.arrow,
      linear:window.CracktroPlot.linear,
      labels:(weight, size, anchor="start") => {
        const draw = svgLabel({ "font-weight":weight });
        return (x,y,value,fontSize=size,fill="var(--ink)",align=anchor) =>
          draw(x,y,value,{ "font-size":fontSize,fill,"text-anchor":align });
      },
      classLabels:(defaultClass="") => {
        const draw = svgLabel();
        return (x,y,value,cls=defaultClass,anchor="start") => draw(x,y,value,{ class:cls,"text-anchor":anchor });
      },
      frame:(tag,title,lead,content,footer) => h("section",{ class:"slide dc" },
        h("p",{ class:"dc-tag" },tag), preview(h("h2",{},title), "title"), h("p",{ class:"dc-lead" },lead),
        h("div",{ class:"dc-stage" },content), h("div",{ class:"dc-foot" },footer)),
    }),
  });
})();
