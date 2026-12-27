window.CracktroDeck.slide({
  id:"default-call",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 55, 57], gain:.011, cutoff:620 },
    maybe:{ instrument:"glass", motif:"footnote", everyBars:2, transpose:-5, gain:.009, cutoff:1500 },
  } },
  scope:true,
  css:`
    .dc-stage { display:grid; grid-template-rows:minmax(0,1fr) auto; gap:30px; min-height:0; }
    .dc-board { position:relative; isolation:isolate; display:grid; align-items:center;
      grid-template-columns:425px 1fr 415px; border-block:2px solid var(--rule); }
    .dc-board svg { position:absolute; inset:0; z-index:-1; width:100%; height:100%; }
    .dc-track, .dc-flow { fill:none; stroke-linecap:round; stroke-width:12; }
    .dc-track { stroke:var(--gene); }
    .dc-board[data-step="0"] .dc-track:not(:first-child),
    .dc-board:not([data-step="2"]) .dc-track:last-child { visibility:hidden; }
    .dc-flow { stroke:var(--blue-ink); stroke-width:7; stroke-dasharray:1 1; stroke-dashoffset:1;
      --cr-tween:opacity .4s; }
    .dc-board[data-step="0"] .dc-flow:first-of-type, .dc-board[data-step="1"] .dc-flow,
    .dc-board[data-step="2"] .dc-flow.dc-core { stroke-dashoffset:0; }
    .dc-board[data-step="1"] .dc-flow:not(:first-of-type):not(.dc-second),
    .dc-board[data-step="2"] .dc-second { animation: dc-draw .78s ease-in-out backwards paused; }
    .dc-board[data-step="1"] .dc-second { stroke-dashoffset:1; }
    .dc-board[data-step="2"] .dc-flow:not(.dc-core) { opacity:0; }
    @keyframes dc-draw { from { stroke-dashoffset:1; } }
    .dc-assay, .dc-names { display:grid; grid-template-rows:repeat(3,1fr); height:100%; align-items:center; }
    .dc-assay { grid-column:1; }
    .dc-names { grid-column:3; }
    .dc-input, .dc-route { padding:18px 24px; background:var(--paper); border:3px solid var(--rule); border-radius:14px; }
    .dc-input:nth-child(2) { grid-row:3; }
    .dc-input:first-child, .dc-board[data-step="2"] .dc-input:nth-child(2) { border-color:var(--blue-ink); }
    .dc-input strong { display:block; font-size:42px; }
    .dc-input small, .dc-route small { display:block; color:var(--muted); font-size:26px; }
    .dc-route { border-inline-start-width:10px; --cr-tween:transform .35s ease; }
    .dc-route strong { display:block; font:750 53px/1 ui-monospace,Menlo,monospace; }
    .dc-route[hidden] { display:none; }
    .dc-names .dc-core-label { grid-row:2; }
    .dc-more { grid-row:3; }
    .dc-board[data-step="0"] .dc-default, .dc-board[data-step="2"] .dc-core-label {
      border-color:var(--blue-ink); transform:translateX(12px);
    }
    .dc-board[data-step="2"] :is(.dc-default,.dc-more) { border-style:dashed; }
    .cyp .dc-result { display:flex; align-items:center; gap:28px; min-height:105px; padding:16px 27px;
      border-radius:12px; color:#fff; background:var(--blue-ink); }
    .dc-result strong { flex:none; font:750 58px/1 ui-monospace,Menlo,monospace; }
    .dc-result span { font-size:35px; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot }) {
    const paths = [
      "M397 100H1320",
      "M397 100H555C850 100 840 300 1135 300H1320",
      "M397 100H555C850 100 840 500 1135 500H1320",
      "M397 500H555C850 500 840 300 1135 300H1320",
    ];
    const wires = s("svg", { viewBox:"0 0 1712 600", preserveAspectRatio:"none", "aria-hidden":"true" },
      s("g", {}, ...paths.map(d => s("path", { class:"dc-track", d }))),
      ...paths.map((d, i) => s("path", { class:["dc-flow", "dc-flow dc-core", "dc-flow", "dc-flow dc-core dc-second"][i],
        d, pathLength:1 })));
    const input = (variant, status) => h("div", { class:"dc-input" },
      h("strong", {}, h("code", {}, variant)), status);
    const route = (cls, allele, status) => h("div", { class:`dc-route ${cls}` },
      h("strong", {}, allele), status);
    const test = h("small", {});
    const defaultStatus = h("small", {});
    const coreStatus = h("small", {});
    const moreStatus = h("small", {});
    const defaultRoute = route("dc-default", "*10", defaultStatus);
    const coreRoute = route("dc-core-label", "*4", coreStatus);
    const moreRoute = route("dc-more", "*36, *37…", moreStatus);
    const board = h("div", { class:"dc-board", "data-step":"0" }, wires,
      h("div", { class:"dc-assay" },
        input("g.100C>T", h("small", {}, "Detected")), input("g.1847G>A", test)),
      h("div", { class:"dc-names" }, defaultRoute, coreRoute, moreRoute));
    const call = h("strong", {});
    const consequence = h("span", {});
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 2 · fictional test panel", "One detected variant can fit several star alleles."),
      preview(h("div", { class:"dc-stage" }, board, h("p", { class:"dc-result" }, call, consequence)), "visual"),
      cypFoot(h, "Figure 2 & core allele definitions · example only, not a full genotype"));
    return {
      group:"calling", el,
      ...stepper(2, { el, onStep(i) {
        board.dataset.step = String(i);
        const revised = i === 2;
        coreRoute.hidden = moreRoute.hidden = i === 0;
        test.textContent = revised ? "Detected · *4 core splice variant" : "Not tested";
        defaultStatus.textContent = revised ? "Initial default · first hit only" : "Fits · panel default";
        coreStatus.textContent = revised ? "Fits both hits" : "Most *4 alleles share the first hit";
        moreStatus.textContent = revised ? "Fits the first hit only" : "Other matches include *47, *49, *100";
        call.textContent = revised ? "*4" : "*10";
        consequence.textContent = revised ? "Revised call · no function in this example" : "Provisional call · decreased function";
      }, describe:[
        "The first detected variant, g.100C>T, branches to several possible matches. The test has not distinguished them, even though its provisional report says *10.",
        "The second test detects g.1847G>A, the *4 core splice variant. The two paths meet at *4, changing the example call to *4, no function.",
      ] }),
      notes:"What: A fictional panel detects a variant and reports *10 by default. Follow the fork to see other matches, then show how the second hit changes this example call to *4.\nWhy: A default records the panel's assumption, not everything it ruled out. This is not a test design or a complete genotype.\nWhen: Pause at the fork before showing the second hit.",
    };
  },
});
