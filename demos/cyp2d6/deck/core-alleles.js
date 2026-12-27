window.CracktroDeck.slide({
  id:"core-alleles",
  scope:true,
  css:`
    .ca-map { display:grid; place-items:center; min-height:0; }
    .ca-map svg { display:block; width:100%; height:100%; }
    .ca-label { font:700 24px ui-monospace,Menlo,monospace; letter-spacing:.05em; fill:var(--muted); }
    .ca-allele { font:700 52px ui-monospace,Menlo,monospace; fill:var(--ink); }
    .ca-variant { font:700 32px ui-monospace,Menlo,monospace; fill:var(--ink); }
    .ca-detail { font-size:30px; fill:var(--muted); }
    .ca-backbone { stroke:var(--rule); stroke-width:7; stroke-dasharray:11 11; }
    .ca-window { fill:var(--blue); opacity:.12; clip-path:inset(0 100% 0 0); --cr-tween:clip-path .72s ease; }
    .ca-exon { fill:var(--blue); }
    .ca-guide { stroke:var(--orange-ink); stroke-width:4; stroke-dasharray:7 7; }
    .ca-mark { fill:var(--orange-ink); }
    .ca-after { opacity:0; transform:translateY(20px); --cr-tween:opacity .36s ease, transform .55s ease; }
    .ca-map:not([data-step="0"]) .ca-window { clip-path:inset(0); }
    .ca-map:not([data-step="0"]) .ca-splice,
    .ca-map[data-step="2"] .ca-compare { opacity:1; transform:none; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot }) {
    const text = (cls, x, y, value, anchor = "start") =>
      s("text", { class:cls, x, y, "text-anchor":anchor }, value);
    const exons = [[272, 94], [464, 90], [652, 124], [991, 113], [1172, 100], [1378, 161]];
    const site = (x, y) => s("path", { class:"ca-mark", d:`M${x} ${y - 18}l18 18-18 18-18-18z` });
    const spliceX = 893;
    const codingX = 1222;
    const entry = "*32's original definition was based on exons only. Blue blocks show the original scope; the gaps were outside it. E410K is in a coding region.";
    const steps = [
      "Full-length evidence widened the view beyond the exons. In a gap on the schematic, it revealed that *32 also carries the splice variant g.2989G>A.",
      "*41 shares the splice variant but does not include E410K in its core definition. The splice variant alone cannot distinguish the pair; the added functional effect of E410K was unknown in the review.",
    ];
    const svg = s("svg", { viewBox:"0 0 1712 640", role:"img", "aria-label":entry },
      text("ca-label", 272, 91, "ORIGINAL VIEW: EXONS ONLY"),
      s("g", { class:"ca-after ca-splice" },
        text("ca-label", 272, 156, "FULL-LENGTH VIEW"),
        s("path", { d:"M272 182H1539", stroke:"var(--blue-ink)", "stroke-width":3 }),
        text("ca-variant", spliceX, 233, "Splice variant", "middle")),
      text("ca-variant", codingX, 233, "E410K", "middle"),
      s("rect", { class:"ca-window", x:258, y:253, width:1295, height:128, rx:16 }),
      text("ca-allele", 74, 335, "*32"),
      s("path", { class:"ca-backbone", d:"M272 316H1539" }),
      ...exons.map(([x, width]) => s("rect", { class:"ca-exon", x, y:282, width, height:68, rx:6 })),
      s("circle", { cx:codingX, cy:316, r:16, fill:"white", stroke:"var(--ink)", "stroke-width":4 }),
      s("g", { class:"ca-after ca-splice" }, site(spliceX, 316),
        text("ca-detail", spliceX, 424, "g.2989G>A", "middle")),
      s("g", { class:"ca-after ca-compare" },
        text("ca-allele", 74, 532, "*41"),
        s("path", { class:"ca-guide", d:`M${spliceX} 443V494` }),
        s("path", { d:"M272 514H1539", stroke:"var(--rule)", "stroke-width":4 }),
        site(spliceX, 514),
        s("circle", { cx:codingX, cy:514, r:16, fill:"var(--paper)", stroke:"var(--muted)", "stroke-width":4 }),
        s("path", { d:`M${codingX - 8} 514h16`, stroke:"var(--muted)", "stroke-width":4 }),
        text("ca-detail", spliceX, 575, "Shared", "middle"),
        text("ca-detail", codingX, 575, "Not in *41 core", "middle")));
    const map = h("div", { class:"ca-map", "data-step":"0" }, preview(svg, "visual"));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figure 4 · core alleles", "Full-length evidence revealed what *32 shares with *41"),
      map,
      cypFoot(h, "Figure 4B–C · schematic, not to scale"));
    return { group:"calling", el,
      ...stepper(steps.length, { el, onStep(i) {
        map.dataset.step = i;
        svg.setAttribute("aria-label", [entry, ...steps.slice(0, i)].join(" "));
      }, describe:steps }),
      notes:"What: Full-length evidence revealed g.2989G>A on *32, a splice variant it shares with *41.\nWhy: The original *32 definition used only exons. E410K distinguishes the two core definitions, but its added functional effect was unknown in the review.\nWhen: Widen the view first, then align *41 below *32 to show what is shared and what differs.",
    };
  },
});
