window.CracktroDeck.slide({
  id:"hook",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.012, cutoff:760 },
    labA:{ instrument:"glass", motif:"footnote", everyBars:2, pan:-.45, gain:.009, cutoff:2200 },
    labB:{ instrument:"glass", motif:"echo", everyBars:2, transpose:-12, pan:.45, gain:.008, cutoff:2200 },
  } },
  scope:true,
  css:`
    .hook-stage { align-self:center; display:grid; grid-template-columns:1fr 1fr; gap:70px; position:relative; }
    .hook-report {
      position:relative; padding:34px 40px 40px; border:2px solid var(--rule); border-radius:10px; background:#fff;
      box-shadow:0 14px 30px #00000018; min-height:400px; box-sizing:border-box;
    }
    .hook-report .lab { font:700 22px/1.2 ui-monospace,Menlo,monospace; letter-spacing:.08em; color:var(--muted); text-transform:uppercase; }
    .hook-report dl { margin:22px 0 0; display:grid; grid-template-columns:260px 1fr; row-gap:14px; font-size:34px; }
    .hook-report dt { color:var(--muted); font-size:26px; align-self:center; }
    .hook-report dd { margin:0; font-weight:700; }
    .hook-report dd.geno { font:700 54px/1 ui-monospace,Menlo,monospace; }
    .hook-stamp {
      position:absolute; right:34px; bottom:30px; padding:12px 24px; border:6px solid currentColor; border-radius:10px;
      font:800 38px/1.05 Helvetica,Arial,sans-serif; letter-spacing:.02em; text-transform:uppercase; background:#fffffff0; white-space:nowrap;
      opacity:0; transform:scale(2.4) rotate(-14deg); transition:opacity .25s ease-in, transform .45s cubic-bezier(.2,1.6,.4,1);
    }
    .hook-stamp.on { opacity:1; transform:scale(1) rotate(-7deg); animation:hook-stamp .5s cubic-bezier(.2,1.6,.4,1) both; --rot:-7deg; }
    .hook-a .hook-stamp { color:var(--blue-ink); }
    .hook-b .hook-stamp { color:var(--orange-ink); transform:scale(2.4) rotate(12deg); }
    .hook-b .hook-stamp.on { transform:scale(1) rotate(5deg); --rot:5deg; }
    .hook-strike { position:absolute; left:0; right:0; top:50%; height:8px; background:var(--verm); transform:scaleX(0); transform-origin:left; transition:transform .5s .2s ease-out; }
    .hook-strike.on { transform:scaleX(1); }
    .hook-rule { grid-column:1/3; display:grid; gap:10px; opacity:0; transform:translateY(40px); transition:opacity .4s, transform .5s cubic-bezier(.2,.8,.2,1); }
    .hook-rule.on { opacity:1; transform:none; }
    .hook-rule svg { width:100%; height:150px; overflow:visible; }
    .hook-pin { transition:transform .7s .35s cubic-bezier(.3,1.4,.5,1); transform:translateY(-70px); }
    .hook-rule.on .hook-pin { transform:none; animation:hook-drop .8s .3s cubic-bezier(.3,1.4,.5,1) both; }
    .hook-strike.on { animation:hook-strike .5s .25s ease-out both; }
    @keyframes hook-stamp { from { opacity:0; transform:scale(2.4) rotate(calc(var(--rot) * 2)); } to { opacity:1; transform:scale(1) rotate(var(--rot)); } }
    @keyframes hook-drop { from { transform:translateY(-70px); } to { transform:none; } }
    @keyframes hook-strike { from { transform:scaleX(0); } to { transform:scaleX(1); } }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const report = (cls, lab, verdict) => {
      const strike = h("span", { class:"hook-strike", "aria-hidden":"true" });
      const stamp = h("p", { class:"hook-stamp" }, verdict, cls === "hook-a" ? strike : null);
      const el = h("article", { class:`hook-report ${cls}` },
        h("p", { class:"lab" }, lab),
        h("dl", {},
          h("dt", {}, "CYP2D6 diplotype"), h("dd", { class:"geno" }, "*1/*5"),
          h("dt", {}, "Activity score"), h("dd", {}, "1 + 0 = 1")),
        stamp);
      return { el, stamp, strike };
    };
    const a = report("hook-a", "Lab A · report", "Normal metabolizer");
    const b = report("hook-b", "Lab B · report", "Intermediate metabolizer");
    const X = v => 120 + v * 540;
    const zones = [
      [0, 0.02, "var(--verm)", ""], [0.02, 1.25, "var(--orange)", "IM  0 < AS < 1.25"],
      [1.25, 2.25, "var(--blue)", "NM  1.25 ≤ AS ≤ 2.25"], [2.25, 3, "var(--purple)", "UM  > 2.25"],
    ];
    const rule = h("div", { class:"hook-rule" },
      s("svg", { viewBox:"0 0 1760 150", role:"img",
        "aria-label":"Consensus activity score ruler from 0 to 3. Zero is poor metabolizer, above 0 and below 1.25 is intermediate, 1.25 to 2.25 is normal, above 2.25 is ultrarapid. A pin marks activity score 1 inside the intermediate zone." },
        ...zones.map(([lo, hi, c, label]) => s("g", {},
          s("rect", { x:X(lo), y:58, width:Math.max(10, X(hi) - X(lo)), height:34, fill:c }),
          s("text", { x:X(lo) + (lo ? 8 : 0), y:126, "font-size":24, "font-family":"ui-monospace,Menlo,monospace", fill:"var(--ink)" }, label))),
        s("text", { x:X(0) - 6, y:126, "text-anchor":"end", "font-size":24, "font-family":"ui-monospace,Menlo,monospace", fill:"var(--verm-ink)" }, "PM = 0"),
        ...[0, 1, 2, 3].map(v => s("text", { x:X(v), y:46, "text-anchor":"middle", "font-size":24, fill:"var(--muted)" }, String(v))),
        s("g", { class:"hook-pin" },
          s("path", { d:`M${X(1)} 98 l-16 -50 h32 z`, fill:"var(--ink)" }),
          s("text", { x:X(1) + 26, y:40, "font-size":28, "font-weight":700, fill:"var(--ink)" }, "AS 1 → intermediate"))),
      h("p", { class:"cyp-kicker" }, "CPIC–DPWG consensus translation of activity score"));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Same patient, two labs", "Same *1/*5, two verdicts. The consensus says IM.",
        "Both labs found one working CYP2D6 copy and one deleted copy."),
      h("div", { class:"hook-stage" }, a.el, b.el, rule),
      cypFoot(h, "Before the consensus, AS = 1 was called NM by some users and IM by others"));
    return {
      group:"hook", el,
      ...stepper(2, { el,
        onStep(i) {
          a.stamp.classList.toggle("on", i >= 1); b.stamp.classList.toggle("on", i >= 1);
          rule.classList.toggle("on", i >= 2); a.strike.classList.toggle("on", i >= 2);
        },
        describe:["Lab A stamps the report normal metabolizer; Lab B stamps the same genotype intermediate metabolizer.",
          "The consensus ruler places activity score 1 in the intermediate zone, and Lab A's normal stamp is struck through."] }),
      notes:"What: Two reports carry the same CYP2D6 *1/*5 diplotype and activity score 1, but different phenotype labels.\nWhy: The review says AS = 1 genotypes were categorized as either NM or IM by different end users, causing confusion. The CPIC–DPWG consensus now calls AS 1 intermediate.\nWhen: Pause before the stamps: ask the room which label they would print.",
    };
  },
});
