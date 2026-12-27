window.CracktroDeck.slide({
  id:"copy-number",
  graph:{ soundtrack:{
    partials:{ instrument:"pad", notes:[62, 69], gain:.006, cutoff:1400 },
    copies:{ instrument:"glass", notes:[74, 81], gain:.007, cutoff:2400, cue:{ step:2 } },
  } },
  scope:true,
  css:`
    .cn-body { display:grid; place-items:center; min-height:0; }
    .cn-body svg { display:block; width:100%; height:100%; }
    .cn-label { font:700 26px ui-monospace,Menlo,monospace; letter-spacing:.05em; fill:var(--muted); }
    .cn-unit { fill:var(--blue); }
    .cn-unit-text { font:700 34px ui-monospace,Menlo,monospace; fill:white; }
    .cn-genotype { font:700 42px ui-monospace,Menlo,monospace; fill:var(--ink); }
    .cn-call { font-size:41px; font-weight:700; fill:var(--ink); }
    .cn-score { font-size:29px; fill:var(--muted); }
    .cn-reveal { opacity:0; transform:translateY(25px); --cr-tween:opacity .36s ease, transform .56s ease; }
    .cn-zero { opacity:0; transform:translateY(20px); --cr-tween:opacity .36s ease, transform .56s ease; }
    .cn-body[data-step="0"] .cn-units { opacity:0; transform:translateY(28px); }
    .cn-units { --cr-tween:opacity .36s ease, transform .56s ease; }
    .cn-body[data-step="0"] .cn-zero,
    .cn-body:not([data-step="0"]) .cn-one,
    .cn-body:is([data-step="2"], [data-step="3"]) .cn-two,
    .cn-body[data-step="3"] .cn-three { opacity:1; transform:none; }
  `,
  build({ h, s, stepper, preview, cypHead, cypFoot }) {
    const text = (cls, x, y, value) => s("text", { class:cls, x, y, "text-anchor":"middle" }, value);
    const cases = [
      { sample:"A", copies:1, change:"*5 deletion", genotype:"*1/*5", phenotype:"Intermediate" },
      { sample:"B", copies:2, change:"", genotype:"*1/*1", phenotype:"Normal" },
      { sample:"C", copies:3, change:"Duplication", genotype:"*1×2/*1", phenotype:"Ultrarapid" },
    ];
    const units = (copies, x) => {
      const positions = copies === 1 ? [[-104, 0]] : copies === 2 ? [[-104, 0], [104, 0]]
        : [[-104, 0], [104, 0], [104, 1]];
      return s("g", { class:"cn-units" },
        ...[-104, 104].map(dx => s("path", { d:`M${x + dx - 91} 382h182`,
          stroke:"var(--rule)", "stroke-width":4, "stroke-linecap":"round" })),
        ...positions.map(([dx, level]) => {
          const cx = x + dx, y = 297 - level * 88;
          return s("g", {},
            s("rect", { class:"cn-unit", x:cx - 91, y, width:182, height:68, rx:8 }),
            text("cn-unit-text", cx, y + 46, "*1"));
        }),
        copies === 1 ? s("rect", { x:x + 13, y:297, width:182, height:68, rx:8,
          fill:"none", stroke:"var(--orange-ink)", "stroke-width":3, "stroke-dasharray":"9 7" }) : null);
    };
    const entry = "Three samples, A, B and C, all initially read *1/*1 on the SNV test.";
    const steps = [
      "Count the working *1 tiles: A has one (*5 deletion), B has two, and C has three (duplication). The dashed slot in A is not a copy.",
      "The copy count resolves the genotypes: A is *1/*5, B is *1/*1, and C is *1×2/*1.",
      "Each working *1 copy adds one activity-score point here. A is intermediate (AS 1), B is normal (AS 2), and C is ultrarapid (AS 3).",
    ];
    const svg = s("svg", { viewBox:"0 0 1712 650", role:"img", "aria-label":entry },
      ...cases.map(({ sample, copies, change, genotype, phenotype }, i) => {
        const x = 320 + i * 536;
        return s("g", {},
          text("cn-label", x, 75, `SAMPLE ${sample}`),
          text("cn-genotype cn-zero", x, 286, "*1/*1"),
          units(copies, x),
          s("g", { class:"cn-reveal cn-one" },
            text("cn-label", x, 173, change),
            text("cn-label", x, 423, copies === 1 ? "1 COPY" : `${copies} COPIES`)),
          text("cn-genotype cn-reveal cn-two", x, 489, genotype),
          s("g", { class:"cn-reveal cn-three" },
            text("cn-call", x, 561, phenotype),
            text("cn-score", x, 607, `AS ${copies}`)));
      }));
    const body = h("div", { class:"cn-body", "data-step":"0" }, preview(svg, "visual"));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Figures 1 and 5A · structural variants", "One SNV result, three phenotypes",
        "In these examples, the copy count changes the call."),
      body,
      cypFoot(h, "Schematic · each solid tile is one working *1 copy"));
    return { group:"score", el,
      ...stepper(steps.length, { el, onStep(i) {
        body.dataset.step = i;
        svg.setAttribute("aria-label", [entry, ...steps.slice(0, i)].join(" "));
      }, describe:steps }),
      notes:"What: Count the solid *1 tiles: one, two, three. The identical SNV result can resolve to three different phenotypes.\nWhy: A sequence result alone does not describe copy number; the working *1 copies in these examples each add one activity-score point.\nWhen: Show the count, then the combined genotype and finally what it means for the phenotype.",
    };
  },
});
