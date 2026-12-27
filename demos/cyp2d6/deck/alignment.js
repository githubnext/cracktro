window.CracktroDeck.slide({
  id:"alignment",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.011, cutoff:760 },
    pinned:{ instrument:"glass", notes:[69, 81], gain:.009, cutoff:2400, cue:{ step:3 } },
  } },
  scope:true,
  css:`
    .al-body { align-self:center; display:grid; grid-template-columns:1fr 430px; gap:50px; align-items:center; }
    .al-body svg { width:100%; height:590px; overflow:visible; }
    .al-shift { --cr-tween:transform .5s cubic-bezier(.3,1.3,.5,1), opacity .4s; }
    .al-fade { --cr-tween:opacity .5s; }
    .al-fade.off { opacity:0; }
    .al-fade:not(.off) .al-shift { animation: al-shift .8s .2s cubic-bezier(.3,1.4,.5,1) both paused; }
    @keyframes al-shift { from { transform:translateX(-60px); opacity:0; } to { transform:none; opacity:1; } }
    .al-side { display:grid; gap:16px; }
    .al-side .lab { font:700 21px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
    .al-name { font:700 40px/1.1 ui-monospace,Menlo,monospace; --cr-tween:color .3s; }
    .al-why { font-size:26px; min-height:110px; }
    .al-rules { display:flex; gap:12px; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot, cypGlide }) {
    const W = 120, X0 = 110, Y = 150;
    const ref = ["A", "G", "G", "G", "A"];
    const pos = [1974, 1975, 1976, 1977, 1978];
    const tile = (x, y, b, color, ink = "var(--ink)") => s("g", {},
      s("rect", { x, y, width:W - 12, height:W - 12, rx:12, fill:color, stroke:"var(--sci-axis,#333)", "stroke-width":2 }),
      s("text", { x:x + (W - 12) / 2, y:y + 76, "text-anchor":"middle", "font-size":64, "font-weight":700, fill:ink, "font-family":"ui-monospace,Menlo,monospace" }, b));
    const refRow = s("g", {}, ...ref.map((b, i) => s("g", {},
      tile(X0 + i * W, Y, b, b === "G" ? "#e3eef7" : "#fff"),
      s("text", { x:X0 + i * W + 54, y:Y - 18, "text-anchor":"middle", "font-size":22, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, String(pos[i])))));
    const gaps = [X0 + W - 6, X0 + 4 * W - 6];
    const stem = s("path", { class:"al-fade", d:`M0 ${Y + 120}v-128`, stroke:"var(--verm)", "stroke-width":6 });
    const ins = s("g", { class:"al-ins" }, stem,
      s("g", { transform:`translate(-54 ${Y + 134})` }, tile(0, 0, "G", "#fde8da", "var(--verm-ink)")),
      s("text", { x:0, y:Y + 290, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:"var(--verm-ink)" }, "+G"));
    const result = s("g", { class:"al-fade off" },
      s("text", { x:X0, y:Y + 360, "font-size":22, fill:"var(--muted)", "font-family":"ui-monospace,Menlo,monospace" }, "RESULT · either way"),
      ...["A", "G", "G", "G", "G", "A"].map((b, i) => tile(X0 + i * W, Y + 380, b, b === "G" ? "#e3eef7" : "#fff")));
    const ghost = s("g", { class:"al-fade off" },
      s("rect", { x:gaps[0] - 54, y:Y + 134, width:W - 12, height:W - 12, rx:12, fill:"none", stroke:"var(--orange-ink)", "stroke-width":3, "stroke-dasharray":"9 7" }),
      s("text", { x:gaps[0], y:Y + 290, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:"var(--orange-ink)" }, "5′ name"),
      s("path", { d:`M${gaps[0] + 20} ${Y + 188}H${gaps[1] - 70}`, stroke:"var(--muted)", "stroke-width":3, "stroke-dasharray":"4 8", "marker-end":"url(#al-arrow)" }));
    const pinned = s("g", { class:"al-fade off" },
      s("rect", { x:gaps[1] + 64, y:Y + 158, width:236, height:62, rx:31, fill:"#e3eef7", stroke:"var(--blue-ink)", "stroke-width":3 }),
      s("text", { x:gaps[1] + 182, y:Y + 199, "text-anchor":"middle", "font-size":26, "font-weight":700, fill:"var(--blue-ink)" }, "PharmVar: 3′"));
    const svg = s("svg", { viewBox:"0 0 1100 590", role:"img",
      "aria-label":"The reference sequence A G G G A at positions 1974 to 1978. One extra G can be written as inserted before the first G or after the last G; the result, A G G G G A, is the same either way." },
      s("defs", {}, s("marker", { id:"al-arrow", viewBox:"0 0 10 10", refX:8, refY:5, markerWidth:7, markerHeight:7, orient:"auto" }, s("path", { d:"M0 0L10 5L0 10z", fill:"var(--muted)" }))),
      refRow, ghost, ins, pinned, result);
    const name = h("p", { class:"al-name" }), why = h("p", { class:"al-why" });
    const btns = ["5′ rule", "3′ rule"].map(t => h("button", { type:"button", class:"cyp-btn", "aria-pressed":"false" }, t));
    const rule = r => {
      cypGlide(ins, r == null ? `translate(${X0 + 2.5 * W - 6}px, 0px)` : `translate(${gaps[r]}px, 0px)`, 900, "cubic-bezier(.45,0,.2,1)");
      btns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === r)));
      result.classList.toggle("off", r == null);
      stem.classList.toggle("off", r == null);
      if (r == null) { name.textContent = "*20: one extra G"; name.style.color = "var(--ink)"; why.textContent = "Where did it go? The GGG run makes the exact site ambiguous."; }
      if (r === 0) { name.textContent = "g.1974_1975insG"; name.style.color = "var(--orange-ink)"; why.textContent = "5′ rule: write it at the left-most possible position."; }
      if (r === 1) { name.textContent = "g.1977_1978insG"; name.style.color = "var(--blue-ink)"; why.textContent = "3′ rule (HGVS): the right-most position. PharmVar always uses this one; dbSNP calls it a G duplication."; }
    };
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 3 · alignment and coordinates", "One extra G, two names. PharmVar picks 3′.",
        "Same frameshift, same sequence. Only the label moves, unless everyone uses one rule."),
      h("div", { class:"al-body" }, preview(svg, "visual"),
        h("div", { class:"al-side" }, h("p", { class:"lab" }, "Name the insertion"),
          h("div", { class:"al-rules", role:"group", "aria-label":"Alignment rule" }, ...btns), name, why)),
      cypFoot(h, "*20 = g.1977_1978insG · *9’s 3-bp deletion has the same ambiguity · Figure 3"));
    const nav = stepper(3, { el,
      onStep(i) {
        rule(i === 0 ? null : i === 1 ? 0 : 1);
        ghost.classList.toggle("off", i < 3);
        pinned.classList.toggle("off", i < 3);
        if (i === 3) why.textContent = "Two names, one sequence. PharmVar writes every indel at the right-most spot, so labs comparing names see one variant, not two.";
      },
      describe:[
        "The extra G drops into the gap before the first G: g.1974_1975insG under the 5′ rule. The result reads A G G G G A.",
        "The G slides right to the gap after the last G: g.1977_1978insG under the 3′ rule. The result is identical.",
        "The 5′ spot stays as a dashed ghost with an arrow to the 3′ spot, and a PharmVar 3′ badge pins the right-most name: two names, one sequence.",
      ] });
    btns.forEach((b, j) => b.addEventListener("click", () => rule(j)));
    return { group:"naming", el, ...nav,
      notes:"What: *20 has one extra G in a run of three. It can be written before the first G (5′ rule, g.1974_1975) or after the last (3′ rule, g.1977_1978); the sequence is the same.\nWhy: PharmVar lists every indel by the HGVS 3′ rule, while older reports used either. The same problem affects *9's 3-bp deletion.\nWhen: Toggle the rules and ask whether two labs would see one variant or two.",
    };
  },
});
