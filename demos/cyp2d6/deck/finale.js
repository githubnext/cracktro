window.CracktroDeck.slide({
  id:"finale",
  experience:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.01, cutoff:640 },
    recall:{ instrument:"glass", motif:"recall", everyBars:3, gain:.008, cutoff:1700 },
  } },
  scope:true,
  css:`
    .fn-desk { display:grid; grid-template-columns:520px minmax(0,1fr); align-items:center;
      gap:180px; min-height:0; position:relative; }
    .fn-desk > svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .fn-wire { fill:none; stroke:var(--blue-ink); stroke-width:5; stroke-dasharray:1 1; stroke-dashoffset:1;
    }
    .fn-desk[data-open] .fn-wire { stroke-dashoffset:0; animation:fn-trace .6s ease-out backwards; }
    @keyframes fn-trace { from { stroke-dashoffset:1; } }
    .fn-slip { position:relative; padding:34px 40px 38px; min-height:385px; display:grid;
      align-content:start; gap:17px; border:3px solid var(--ink); border-radius:14px; background:var(--paper);
      box-shadow:14px 14px 0 var(--gene); }
    .fn-label, .fn-ticket-title, .fn-tag { font:750 22px/1.2 ui-monospace,Menlo,monospace; text-transform:uppercase; letter-spacing:.06em; }
    .fn-label { color:var(--muted); }
    .fn-genotype { font:750 82px/1 ui-monospace,Menlo,monospace; letter-spacing:-.06em; }
    .cyp .fn-verdict { align-self:start; justify-self:start; font-size:29px; }
    .fn-pull { position:absolute; right:-143px; top:calc(50% - 125px); width:192px; height:250px;
      background:var(--paper); z-index:1; }
    .fn-ticket { isolation:isolate; display:grid; align-content:start; align-items:start; gap:12px; }
    .fn-ticket-title { color:var(--blue-ink); }
    .fn-stack { display:grid; grid-template-rows:138px 138px 195px; border-block:3px solid var(--blue-ink);
      border-inline-end:3px dashed var(--rule); box-shadow:12px 12px 0 var(--gene); }
    .fn-row { position:relative; display:grid; grid-template-columns:185px 1fr; gap:25px; padding:15px 24px;
      align-items:center; border-block-end:2px dashed var(--rule); background:var(--tint); }
    .fn-row:last-child { border-block-end:0; }
    .fn-tag { display:grid; gap:4px; color:var(--blue-ink); }
    .fn-tag span { font-size:31px; letter-spacing:0; }
    .fn-insert { display:grid; gap:4px; opacity:0; visibility:hidden; transform:translateX(-22px); }
    .fn-insert.on { visibility:visible; opacity:1; transform:none; transition:transform .55s ease-out, opacity .28s; }
    .fn-insert b { font-size:35px; line-height:1.13; }
    .fn-insert p { font-size:27px; color:var(--muted); line-height:1.2; }
    .fn-values { display:flex; gap:20px; align-items:center; margin-top:5px; }
    .fn-values span { display:grid; font-size:23px; color:var(--muted); }
    .fn-values strong { font:750 38px/1.1 ui-monospace,Menlo,monospace; color:var(--ink); }
    .fn-values .fn-updated strong { color:var(--blue-ink); }
    .fn-values i { font-style:normal; color:var(--blue-ink); }
    .fn-prompt { font-size:34px; min-height:100px; padding-top:12px; max-width:350px; }
    .fn-desk[data-audited] .fn-prompt { font-weight:700; color:var(--blue-ink); }
  `,
  build({ h, s, stepper, cypHead, cypFoot }) {
    const row = (n, tag, question, consequence) => {
      const details = h("div", { class:"fn-insert", "aria-hidden":"true" }, h("b", {}, question), consequence);
      const el = h("div", { class:"fn-row" },
        h("div", { class:"fn-tag" }, n, h("span", {}, tag)), details);
      return { el, details };
    };
    const rows = [
      row("01", "Tested", "Which variants did the panel test?",
        h("p", {}, "g.100C>T alone leaves *4, *36 and *49 in play.")),
      row("02", "Counted", "Did the panel measure copy number?",
        h("p", {}, "If not, a missing or extra copy could go undetected.")),
      row("03", "Assumed", "Which activity values were used?",
        h("div", {},
          h("p", {}, "Consensus lowered *10 activity from 0.5 to 0.25."),
          h("div", { class:"fn-values", "aria-label":"Unitless activity scores" },
            h("span", {}, h("strong", {}, "1.5"), "Older total (unitless)"),
            h("i", { "aria-hidden":"true" }, "→"),
            h("span", { class:"fn-updated" }, h("strong", {}, "1.25"), "Revised total · lower limit of normal")))),
    ];
    const prompt = h("p", { class:"fn-prompt" });
    const desk = h("div", { class:"fn-desk" },
      s("svg", { viewBox:"0 0 1712 620", preserveAspectRatio:"none", "aria-hidden":"true" },
        s("path", { class:"fn-wire", d:"M648 310h53", pathLength:1 })),
      h("div", { class:"fn-slip" },
        h("p", { class:"fn-label" }, "Fictional CYP2D6 report"),
        h("p", { class:"fn-genotype", "aria-label":"CYP2D6 star 1 slash star 10" }, "*1/*10"),
        h("p", { class:"pheno pheno-nm fn-verdict" }, "Normal metabolizer"),
        prompt,
        s("svg", { class:"fn-pull", viewBox:"0 0 192 250", "aria-hidden":"true" },
          s("path", { d:"M96 60v64m-61-20 61 20 61-20m-61 20-38 52m38-52 38 52",
            fill:"none", stroke:"var(--blue-ink)", "stroke-width":26 }))),
      h("div", { class:"fn-ticket" }, h("p", { class:"fn-ticket-title" }, "The label’s three footnotes"),
        h("div", { class:"fn-stack" }, ...rows.map(({ el }) => el))));
    const el = h("section", { class:"slide cyp" },
      cypHead(h, "Reading the report", "Every * has a footnote."),
      desk,
      cypFoot(h, "Nofziger et al. (2020) · Figures 2, 1 and 5A · CPIC–DPWG genotype-to-phenotype consensus"));
    return {
      group:"finale", el,
      ...stepper(3, { el, onStep(i) {
        desk.toggleAttribute("data-open", i > 0);
        desk.toggleAttribute("data-audited", i === 3);
        prompt.textContent = i === 3 ? "Check what was tested, measured and assumed before trusting the label." : "What would you need to know before trusting this?";
        rows.forEach(({ details }, n) => {
          details.classList.toggle("on", n < i);
          details.setAttribute("aria-hidden", String(n >= i));
        });
      }, describe:[
        "First, check what the panel tested. g.100C>T alone does not distinguish *10 from alternatives such as *4, *36 and *49.",
        "Second, check what the panel counted. If it did not measure copy number, a missing or extra copy could go undetected.",
        "Third, check what the report assumed. The revised *10 activity value changes the unitless total from 1.5 to 1.25, exactly the lower limit of normal. The label stayed the same; the evidence behind it matters.",
      ] }),
      notes:"What: Audit the fictional CYP2D6 report in three passes: variants tested, copy number measured and activity values assumed.\nWhy: The translation still reads normal at 1.25, but the label alone can't tell you what the panel ruled out or which scoring rules it used.\nWhen: Leave all three questions visible and ask which the audience can answer from a report they have seen.",
    };
  },
});
