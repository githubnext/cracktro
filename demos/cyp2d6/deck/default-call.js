window.CracktroDeck.slide({
  id:"default-call",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 55, 57], gain:.011, cutoff:620 },
    maybe:{ instrument:"glass", motif:"footnote", everyBars:2, transpose:-5, gain:.009, cutoff:1500 },
  } },
  scope:true,
  css:`
    .dc-stage { min-height:0; display:grid; grid-template-columns:570px minmax(0,1fr); align-items:center; gap:108px; }
    .dc-panel { display:grid; gap:22px; }
    .dc-label { font:700 24px/1.2 ui-monospace,Menlo,monospace; color:var(--ink); letter-spacing:.06em; text-transform:uppercase; }
    .dc-probe { display:grid; grid-template-columns:auto 1fr; gap:18px; align-items:center;
      border-block-start:2px solid var(--rule); padding:22px 0 0; }
    .dc-probe i { width:28px; height:28px; border-radius:50%; border:4px solid var(--blue-ink); }
    .dc-probe i.hit { background:var(--blue-ink); box-shadow:0 0 0 8px var(--gene); }
    .dc-probe code { font-size:37px; font-weight:700; }
    .dc-probe small { display:block; font-size:26px; color:var(--muted); }
    .dc-shared { min-height:145px; padding:16px 0 0 50px; border-inline-start:5px solid var(--blue-ink);
      opacity:0; transform:translateX(-35px); transition:opacity .28s, transform .42s ease-out; }
    .dc-shared.on { opacity:1; transform:none; }
    .dc-shared b { display:block; font-size:31px; margin-bottom:9px; }
    .dc-stand { perspective:1400px; }
    .dc-card { display:grid; transform-style:preserve-3d; transition:transform .68s .20s cubic-bezier(.42,0,.25,1); }
    .dc-card.flipped { transform:rotateY(180deg); }
    .dc-face { grid-area:1/1; display:grid; align-content:center; gap:18px; min-height:510px; padding:38px 58px;
      border:4px solid var(--blue-ink); border-radius:22px; background:var(--paper); box-shadow:0 16px 0 var(--gene);
      backface-visibility:hidden; }
    .dc-face.back { transform:rotateY(180deg); border-color:var(--verm-ink); }
    .dc-allele { font:760 163px/.94 ui-monospace,Menlo,monospace; letter-spacing:-.08em; }
    .dc-function { font-weight:750; font-size:43px; }
    .dc-face svg { width:100%; height:96px; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const probe = (variant, status) => {
      const state = h("small", {}, status);
      const light = h("i", { "aria-hidden":"true" });
      return { light, state, el:h("div", { class:"dc-probe" }, light,
        h("div", {}, h("code", {}, variant), state)) };
    };
    const first = probe("g.100C>T", "Detected");
    first.light.classList.add("hit");
    const second = probe("g.1847G>A", "Not tested");
    const shared = h("p", { class:"dc-shared" },
      h("b", {}, "The first hit is shared."),
      "*36, *37, *47, *49, *100 and most *4 alleles also carry it.");
    const gate = blocked => s("svg", { viewBox:"0 0 760 96", "aria-hidden":"true" },
      s("path", { d:"M26 48H733", stroke:"var(--gene)", "stroke-width":62, "stroke-linecap":"round" }),
      s("path", { d:"M302 8h155l-52 29h-51Zm0 80h155l-52 -29h-51Z", fill:"var(--ink)" }),
      blocked ? s("rect", { x:367, y:8, width:25, height:80, fill:"var(--ink)" }) : null,
      s("path", { d:blocked ? "M24 48H348m-19 -15 19 15 -19 15" : "M24 48H730m-19 -15 19 15 -19 15",
        fill:"none", stroke:blocked ? "var(--verm-ink)" : "var(--blue-ink)", "stroke-width":8,
        "stroke-linecap":"round", "stroke-linejoin":"round" }));
    const face = (back, call, fn) => h("div", { class:`dc-face${back ? " back" : ""}` },
      h("p", { class:"dc-label" }, back ? "Revised call · this example" : "Default call · provisional"),
      h("p", { class:"dc-allele" }, call), gate(back), h("p", { class:"dc-function" }, fn));
    const front = face(false, "*10", "Decreased function");
    const back = face(true, "*4", "No function");
    const card = h("div", { class:"dc-card" }, front, back);
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 2 · default assignment", "A shared hit cannot distinguish *10 from other alleles."),
      h("div", { class:"dc-stage" },
        h("div", { class:"dc-panel" }, h("p", { class:"dc-label" }, "Fictional panel"), first.el, second.el, shared),
        h("div", { class:"dc-stand" }, card)),
      cypFoot(h, "Figure 2 & core allele definitions · an allele-call example, not a complete genotype"));
    return {
      group:"calling", el,
      ...stepper(2, { el, onStep(i, total, { instant }) {
        const flipped = i === total;
        if (instant) card.style.transition = "none";
        shared.classList.toggle("on", i > 0);
        shared.setAttribute("aria-hidden", String(i === 0));
        second.light.classList.toggle("hit", flipped);
        second.state.textContent = flipped ? "Detected · *4 core splice variant" : "Not tested";
        card.classList.toggle("flipped", flipped);
        front.setAttribute("aria-hidden", String(flipped));
        back.setAttribute("aria-hidden", String(!flipped));
        if (instant) {
          card.getBoundingClientRect();
          card.style.removeProperty("transition");
        }
      }, describe:[
        "The first hit is shared across alleles. The report still holds the provisional *10 call, with decreased function.",
        "The second probe detects the *4 core splice variant. The same report flips to *4 in this example, and the gate blocks the path to show no function.",
      ] }),
      notes:"What: One shared variant supports a provisional *10 call in a fictional panel. In this example a second hit changes the call to *4, from decreased to no function.\nWhy: Figure 2 and the review show why a shared variant alone does not distinguish *10 from other alleles. The example is not a test design or a complete genotype.\nWhen: Hold on *10 while the audience identifies what the first hit cannot distinguish.",
    };
  },
});
