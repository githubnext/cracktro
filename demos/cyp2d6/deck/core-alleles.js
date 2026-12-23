window.CracktroDeck.slide({
  id:"core-alleles",
  scope:true,
  css:`
    .ca-flow { display:grid; place-items:center; min-height:0; }
    .ca-flow svg { display:block; width:100%; height:100%; overflow:visible; }
    .ca-kicker { font:700 23px ui-monospace,Menlo,monospace; letter-spacing:2px; fill:var(--muted); }
    .ca-variant { font:700 50px ui-monospace,Menlo,monospace; fill:var(--blue-ink); }
    .ca-title { font-size:42px; font-weight:700; fill:var(--ink); }
    .ca-detail { font-size:30px; fill:var(--muted); }
    .ca-star { font-size:70px; font-style:italic; font-weight:700; fill:var(--ink); }
    .ca-limit { fill:var(--verm-ink); }
    .ca-wire { fill:none; stroke:var(--blue); stroke-width:12; stroke-linecap:round; }
    .ca-stem { opacity:.36; }
    .ca-history-wire { stroke:var(--rule); stroke-width:4; }
    .ca-draw { stroke-dasharray:1; stroke-dashoffset:1; transition:stroke-dashoffset 620ms ease; }
    .ca-flow[data-history] .ca-history .ca-draw,
    .ca-flow[data-fork] .ca-fork .ca-draw { stroke-dashoffset:0; }
    .ca-history, .ca-fork { visibility:hidden; }
    .ca-flow[data-history] .ca-history, .ca-flow[data-fork] .ca-fork { visibility:visible; }
    .ca-flow[data-history] .ca-history .ca-outcome,
    .ca-flow[data-fork] .ca-fork .ca-outcome { animation:ca-land 620ms ease both; }
    @keyframes ca-land {
      0%, 33% { opacity:0; transform:translateX(-20px); }
      to { opacity:1; transform:none; }
    }
    .ca-flow[data-fork] .ca-single { visibility:hidden; }
    .ca-flow:not([data-fork]) .ca-single .ca-wire { animation:ca-return 620ms ease both; }
    @keyframes ca-return { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .ca-single .ca-wire { stroke-dasharray:1; }
    .ca-node { fill:var(--paper); stroke:var(--blue); stroke-width:8; }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const label = (cls, x, y, text) => s("text", { class:cls, x, y }, text);
    const wire = (cls, d) => s("path", { class:`ca-wire ${cls}`, d, pathLength:1 });
    const node = (cx, cy) => s("circle", { class:"ca-node", cx, cy, r:14 });
    const entry = "The splice variant g.2989G>A is shared by *41 and *32. That signal alone cannot tell them apart.";
    const steps = [
      "*32's original definition came from exons only. A full-length sequence showed that *32 also carries the splice variant.",
      "The shared trace forks at E410K: it is absent from the *41 core definition and present in *32. Its additional effect on function is unknown.",
    ];
    const svg = s("svg", { viewBox:"0 0 1680 606", role:"img" },
      label("ca-kicker", 0, 159, "SHARED SPLICE VARIANT"),
      label("ca-variant", 0, 224, "g.2989G>A"),
      wire("ca-stem", "M0 278H609"),
      s("g", { class:"ca-single" },
        wire("", "M609 278H754"),
        node(754, 278),
        label("ca-kicker", 800, 230, "FROM THE SHARED SIGNAL ALONE"),
        label("ca-title", 800, 292, "Cannot tell *41 from *32")),
      s("g", { class:"ca-history" },
        wire("ca-draw ca-history-wire", "M609 278C609 374 558 438 478 438H0"),
        s("g", { class:"ca-outcome" },
          label("ca-kicker", 0, 485, "WHY *32’S DEFINITION CHANGED"),
          label("ca-detail", 0, 530, "The original definition used exons only."),
          label("ca-detail", 0, 570, "Full-length evidence added the splice variant."))),
      s("g", { class:"ca-fork" },
        wire("ca-draw", "M609 278C754 278 775 126 952 126"),
        wire("ca-draw", "M609 278C754 278 775 430 952 430"),
        s("g", { class:"ca-outcome" },
          node(952, 126),
          node(952, 430),
          label("ca-kicker", 999, 57, "DOES THE CORE INCLUDE E410K?"),
          label("ca-star", 999, 149, "*41"),
          label("ca-title", 1163, 145, "E410K not in core"),
          label("ca-detail", 1163, 194, "Decreased function"),
          label("ca-star", 999, 453, "*32"),
          label("ca-title", 1163, 449, "E410K in core"),
          label("ca-detail ca-limit", 1163, 498, "Added effect on function unknown"),
          label("ca-detail", 0, 350, "On this signal alone, *41 can be a miscall."))),
      node(609, 278));
    const flow = h("div", { class:"ca-flow" }, svg);
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 4 · core alleles", "A shared splice variant can hide *32",
        "A core definition lists variants that can affect function and appear in every suballele."),
      flow,
      cypFoot(h, "Figure 4B–C · Core allele definitions"));
    return { group:"calling", el,
      ...stepper(steps.length, { el, onStep(i) {
        flow.toggleAttribute("data-history", i >= 1);
        flow.toggleAttribute("data-fork", i >= 2);
        svg.setAttribute("aria-label", [entry, ...steps.slice(0, i)].join(" "));
      }, describe:steps }),
      notes:"What: The splice variant g.2989G>A is in both core definitions; E410K (g.3854G>A) distinguishes *32 from *41.\nWhy: A full-length sequence uncovered the shared splice variant on *32. The additional effect of E410K on function remains unknown in the review.\nWhen: Hold on the single trace after the default-call example, then reveal how the definitions diverge before the naming example.",
    };
  },
});
