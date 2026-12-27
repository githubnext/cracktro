(() => {
  const css = `
    .slide.tempo {
      --paper:#faf8f0; --ink:#102f36; --muted:#486069; --teal:#006d65; --amber:#a34700; --rule:#b8c8c4;
      display:grid; box-sizing:border-box; padding:56px 128px 104px;
      grid-template:32px 80px 48px 640px 44px / minmax(0,1fr); gap:19px;
      color:var(--ink); background:var(--paper); font:400 32px/1.3 system-ui,sans-serif;
      font-variant-numeric:tabular-nums;
    }
    .slide.tempo p { margin:0; }
    .slide.tempo h1, .slide.tempo h2 {
      margin:0; font:760 70px/80px system-ui,sans-serif; color:inherit; letter-spacing:-.045em; text-transform:none;
    }
    .tempo-tag, .tempo-mono { font-family:ui-monospace,monospace; }
    .tempo-tag { font-size:25px; font-weight:750; color:var(--teal); letter-spacing:.1em; text-transform:uppercase; }
    .tempo-tag::before { content:""; display:inline-block; width:14px; height:24px; background:var(--amber); margin-right:18px; vertical-align:-3px; }
    .tempo-lead { color:var(--muted); font-size:34px; }
    .tempo-stage { min-width:0; min-height:0; }
    .tempo-foot { border-top:2px solid var(--rule); padding-top:9px; color:var(--muted); font-size:26px; }
    .slide.tempo:not(.cover) { grid-template-columns:minmax(0,1fr) auto; }
    .tempo:not(.cover) > :is(.tempo-tag,h2,.tempo-lead,.tempo-stage) { grid-column:1/-1; }
    .tempo:not(.cover) > .cr-bib-footer { position:static; grid-area:5/2; max-width:none; align-self:start; }
    .tempo a { color:var(--teal); text-underline-offset:.16em; }
    .tempo button {
      color:var(--teal); background:var(--paper); border:3px solid var(--teal); border-radius:12px;
      padding:10px 22px; min-height:60px; cursor:pointer; font:680 29px/1.2 system-ui,sans-serif;
    }
    .tempo button:enabled:hover { text-decoration:underline; text-underline-offset:.14em; }
    .tempo button:is([aria-pressed=true],[aria-selected=true],.primary) { color:var(--paper); background:var(--teal); }
    .tempo button:disabled { cursor:default; color:var(--muted); border-color:var(--rule); background:var(--paper); }
    .tempo button[data-cr-explain] {
      display:inline-flex; align-items:center; gap:var(--math-gap,10px); width:auto; height:auto; opacity:1; margin-left:auto;
    }
    .tempo :is(input,select) { accent-color:var(--teal); font:inherit; }
    .tempo :focus-visible { outline:5px solid var(--amber); outline-offset:5px; }
    .tempo-move { --cr-tween:transform .42s cubic-bezier(.2,.7,.25,1); }
    .tempo.active .tempo-enter { animation:tempo-entry .46s ease-out both paused; }
    @keyframes tempo-entry { from { opacity:.25; transform:translateX(-24px); } to { opacity:1; transform:none; } }
    html.motion-off .tempo .tempo-enter, .tempo.cr-still .tempo-enter { animation:none; }
    @media (prefers-reduced-motion:reduce) {
      .tempo.active .tempo-enter { animation:none; }
    }
  `;
  const theme = {
    base:[250,248,240], pal:["#faf8f0","#f3f3eb","#eff5ef","#faf8f0"],
    grid:[16,47,54,.025,.075], accent:["#006d65","#a34700","#102f36"], cell:48, ang:0, prog:[.03],
  };
  const soundtrack = {
    seed:2015, bpm:96, key:"D", scale:"dorian",
    motifs:{
      count:{ degrees:[8,null,12,10,null,9,null,null] },
      fork:{ degrees:[8,null,12,13,null,12,10,null] },
      return:{ degrees:[8,null,12,10,null,9,8,null] },
      anchor:{ degrees:[1,null,null,null,5,null,null,null] },
    },
    layers:{
      clock:{ instrument:"pluck", motif:["count","fork","count","return"], everyBars:2, gain:.058, cutoff:1300 },
      register:{ instrument:"bass", motif:"anchor", everyBars:2, transpose:-12, gain:.026 },
    },
    bands:{
      trace:{ tick:{ instrument:"mechanical", everyBars:1, gain:.012 } },
      score:{ echo:{ instrument:"bloom", motif:["fork","return"], everyBars:2, gain:.023, cutoff:840 } },
    },
  };
  window.CracktroDeck.create({
    width:1920, height:1080, frameAnimations:true, autoStep:false, scheme:"light",
    css, sound:window.CracktroDeck.synth({ muted:false, soundtrack }),
    themes:{ intro:theme, trace:theme, score:theme, audit:theme, finale:theme },
    solo:{ intro:"The click", trace:"Trace the clock", score:"Score the paths", audit:"Audit the evidence", finale:"Test a new clock" },
    captions:window.CracktroCaptions,
    // Wide trace diagrams need half a spread each to stay legible.
    spatial:{ bands:{ trace:{ panelsPerSpread:2 } } },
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
      clickMark:(x, y, r, stroke = 6) => s("path", {
        d:`M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}Z`,
        fill:stroke ? "none" : "var(--amber)", stroke:"var(--amber)", "stroke-width":stroke,
      }),
      labels:(weight, size, anchor="start") => {
        const draw = svgLabel({ "font-weight":weight });
        return (x,y,value,fontSize=size,fill="var(--ink)",align=anchor) =>
          draw(x,y,value,{ "font-size":fontSize,fill,"text-anchor":align });
      },
      classLabels:(defaultClass="") => {
        const draw = svgLabel();
        return (x,y,value,cls=defaultClass,anchor="start") => draw(x,y,value,{ class:cls,"text-anchor":anchor });
      },
      frame:(tag,title,lead,content,footer) => h("section",{ class:"slide tempo" },
        h("p",{ class:"tempo-tag" },tag), preview(h("h2",{},title), "title"), h("p",{ class:"tempo-lead" },lead),
        h("div",{ class:"tempo-stage" },content), h("div",{ class:"tempo-foot" },footer)),
    }),
  });
})();
