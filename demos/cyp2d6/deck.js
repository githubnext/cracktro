(() => {
  const { create, skins } = window.CracktroDeck;
  const css = `
    .slide.cyp {
      --ink:var(--sci-ink,#1a1a1a); --muted:var(--sci-muted,#5b5b5b); --rule:var(--sci-rule,#c9c9c9);
      --blue:var(--sci-blue,#0072b2); --blue-ink:var(--sci-blue-ink,#005a8c);
      --verm:var(--sci-vermillion,#d55e00); --verm-ink:var(--sci-vermillion-ink,#a34700);
      --orange:var(--sci-orange,#e69f00); --orange-ink:var(--sci-orange-ink,#8a5f00);
      --green:var(--sci-green,#009e73); --green-ink:var(--sci-green-ink,#006b4e);
      --purple:var(--sci-purple,#cc79a7); --purple-ink:var(--sci-purple-ink,#9a4a78);
      --sky:var(--sci-sky,#56b4e9); --paper:#ffffff; --tint:#f3f6f9; --gene:#e8edf2;
      --pm:var(--verm); --im:var(--orange); --nm:var(--blue); --um:var(--purple);
      box-sizing:border-box; padding:64px 104px 84px; background:var(--paper); color:var(--ink);
      font:400 31px/1.34 Helvetica,Arial,sans-serif;
      display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:24px;
    }
    .cyp :is(h1,h2,h3,h4,p) { margin:0; color:inherit; }
    .cyp h2 { font:700 68px/1.05 Helvetica,Arial,sans-serif; letter-spacing:-.025em; text-transform:none; }
    .cyp header { display:grid; gap:10px; align-content:start; }
    .slide.cyp .cyp-kicker { color:var(--blue-ink); font:700 21px/1.3 ui-monospace,Menlo,monospace; letter-spacing:.08em; text-transform:uppercase; }
    .cyp .cyp-lead { color:var(--muted); font-size:32px; max-width:1500px; }
    .cyp .cyp-foot { padding:12px 300px 0 0; border-top:2px solid var(--rule); color:var(--muted); font:600 21px/1.3 ui-monospace,Menlo,monospace; letter-spacing:.03em; }
    .cyp .mono, .cyp code { font-family:ui-monospace,Menlo,monospace; }
    .cyp .star { font-style:italic; font-weight:700; }
    .cyp button.cyp-btn {
      cursor:pointer; padding:9px 18px; border:2px solid var(--blue); border-radius:8px; background:#fff;
      color:var(--blue-ink); font:700 24px/1.15 Helvetica,Arial,sans-serif;
    }
    .cyp button.cyp-btn[aria-pressed="true"] { background:var(--blue); color:#fff; }
    .cyp button.cyp-btn:focus-visible, .cyp select:focus-visible { outline:4px solid var(--verm); outline-offset:3px; }
    .cyp .pheno { display:inline-block; padding:4px 14px; border-radius:6px; color:#fff; font:700 24px/1.2 Helvetica,Arial,sans-serif; letter-spacing:.02em; }
    .cyp .pheno-pm { background:var(--verm-ink); } .cyp .pheno-im { background:var(--orange-ink); }
    .cyp .pheno-nm { background:var(--blue-ink); } .cyp .pheno-um { background:var(--purple-ink); }
    .cyp.cr-still *, .motion-off .cyp * { animation:none !important; transition:none !important; }
    @media (prefers-reduced-motion:reduce) { .cyp * { animation:none !important; transition:none !important; } }
  `;
  const head = (h, kicker, heading, lead) => h("header", {},
    h("p", { class:"cyp-kicker" }, kicker), h("h2", {}, heading), lead ? h("p", { class:"cyp-lead" }, lead) : null);
  const foot = (h, text) => h("p", { class:"cyp-foot", "data-bibliography-refs":"nofziger-2020" },
    /Nofziger/.test(text) ? text : `Nofziger et al., 2020 · ${text}`);
  const star = (h, text) => h("span", { class:"star" }, text);
  const glide = (el, transform, ms = 800, easing = "cubic-bezier(.3,1.2,.5,1)") => {
    const from = el.style.transform;
    el.style.transform = transform;
    if (!from || from === transform || el.closest(".cr-still, .motion-off") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform:from }, { transform }], { duration:ms, easing });
  };
  const theme = {
    base:[255,255,255], pal:["#ffffff"], grid:[0,0,0,0,0],
    accent:["#0072b2","#d55e00","#e69f00","#1a1a1a"], ang:0, cell:48, prog:[0],
  };
  // Brief, "Every Star Has a Footnote": a quiet reading room. Transparent D–A partials
  // and soft glass; one open A–B–E question that never lands on D. Title states it; two
  // labs answer in two related voices; the score band holds harmony with no melody; extra
  // copies add partials; a default call hangs on a suspended chord; core alleles fall to
  // near silence; the alignment converges with its pin; phasing splits independent voices;
  // the finale recalls the question lower and slower, still open. No cue marks a result,
  // risk or phenotype. The science skin stays silent; ?score=1 offers this mix, then M.
  const scored = new URLSearchParams(location.search).get("score") === "1";
  const sound = scored ? window.CracktroDeck.synth({ soundtrack:{
    seed:2020, bpm:60, key:"D", scale:"major",
    motifs:{
      footnote:{ degrees:[12, null, 13, 9] },
      echo:{ degrees:[null, null, 12, null, 13, null, 9] },
      cis:{ degrees:[9, null, null, 13] },
      recall:{ degrees:[5, null, null, 6, null, null, null, 2] },
    },
    layers:{ room:{ instrument:"air", gain:.005, cutoff:560 } },
    bands:{ score:{ bed:{ instrument:"pad", notes:[50, 57], gain:.013, cutoff:640 } } },
    slides:{
      title:{
        bed:{ instrument:"pad", notes:[50, 57], gain:.011, cutoff:760 },
        question:{ instrument:"glass", motif:"footnote", everyBars:4, gain:.009, cutoff:2200 } },
      hook:{
        bed:{ instrument:"pad", notes:[50, 57], gain:.012, cutoff:760 },
        labA:{ instrument:"glass", motif:"footnote", everyBars:4, pan:-.45, gain:.009, cutoff:2200 },
        labB:{ instrument:"glass", motif:"echo", everyBars:4, transpose:-12, pan:.45, gain:.008, cutoff:2200 } },
      "copy-number":{
        partials:{ instrument:"pad", notes:[62, 69], gain:.006, cutoff:1400 },
        copies:{ instrument:"glass", notes:[74, 81], gain:.007, cutoff:2400, cue:{ step:2 } } },
      "default-call":{
        bed:{ instrument:"pad", notes:[50, 55, 57], gain:.011, cutoff:620 },
        maybe:{ instrument:"glass", motif:"footnote", everyBars:4, probability:.4, transpose:-5, gain:.009, cutoff:1500 } },
      alignment:{
        bed:{ instrument:"pad", notes:[50, 57], gain:.011, cutoff:760 },
        pinned:{ instrument:"glass", notes:[69, 81], gain:.009, cutoff:2400, cue:{ step:3 } } },
      phasing:{
        bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:760 },
        copyA:{ instrument:"glass", motif:"footnote", everyBars:3, probability:.7, pan:-.5, gain:.009, cutoff:2200 },
        copyB:{ instrument:"glass", motif:"cis", everyBars:5, probability:.7, transpose:-12, pan:.5, gain:.009, cutoff:2200 } },
      finale:{
        bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:640 },
        recall:{ instrument:"glass", motif:"recall", everyBars:6, gain:.008, cutoff:1700 } },
      bibliography:false,
    },
  } }) : undefined;
  const science = scored ? { ...skins.science, sound:{ volume:.8, ui:0 } } : skins.science;
  create({
    width:1920, height:1080, scheme:"light", css, autoStep:false, sound,
    skins:{ science }, skin:"science",
    themes:{ intro:theme, hook:theme, score:theme, calling:theme, naming:theme, finale:theme },
    solo:{ intro:"Opening", hook:"Hook", score:"Score", calling:"Calling", naming:"Naming", finale:"Takeaway" },
    last:"finale", captions:window.CracktroCaptions,
    kit:() => ({ cypHead:head, cypFoot:foot, cypStar:star, cypGlide:glide }),
  });
  if (scored) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cyp-music cracktro-stage-only";
    button.style.cssText = "position:fixed;right:16px;top:16px;z-index:20;padding:8px 14px;border:2px solid #005a8c;"
      + "border-radius:8px;background:#fff;color:#005a8c;font:700 15px/1.2 Helvetica,Arial,sans-serif;cursor:pointer";
    const paint = () => {
      const state = window.CracktroDeck.deck()?.soundState();
      button.hidden = state?.available === false;
      button.setAttribute("aria-pressed", String(!!state?.on));
      button.textContent = state?.on ? "Score on · M" : "Score off · M";
    };
    button.addEventListener("click", () => { window.CracktroDeck.deck()?.sound(); paint(); });
    addEventListener("cracktro:sound", paint);
    document.body.append(button);
    paint();
  }
})();
