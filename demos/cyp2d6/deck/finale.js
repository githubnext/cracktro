window.CracktroDeck.slide({
  id:"finale",
  scope:true,
  css:`
    .fn-stage { grid-row:1/3; display:grid; grid-template-rows:auto 1fr auto; gap:18px; position:relative; }
    .fn-report { display:flex; align-items:baseline; gap:46px; padding:28px 40px 34px; border:4px solid var(--ink); border-radius:16px; background:#fff; box-shadow:0 18px 40px #0000001c; justify-self:start; }
    .fn-report .lab { font:700 24px/1.2 ui-monospace,Menlo,monospace; color:var(--muted); letter-spacing:.08em; text-transform:uppercase; align-self:center; }
    .fn-geno { font:700 132px/1 ui-monospace,Menlo,monospace; letter-spacing:-.04em; }
    .fn-geno .ast { color:var(--verm); display:inline-block; animation:fn-pulse 1.6s ease-in-out infinite; }
    .fn-geno sup { font-size:44px; color:var(--verm-ink); vertical-align:top; position:relative; top:6px; margin-left:10px; opacity:0; transition:opacity .3s; }
    .fn-geno sup.on { opacity:1; animation:fn-flash .7s ease-out; }
    @keyframes fn-flash { from { transform:scale(2.4); color:var(--verm); } to { transform:none; } }
    .fn-pheno { font-size:44px; }
    .fn-notes { list-style:none; margin:0; padding:22px 0 0; border-top:3px solid var(--ink); display:grid; gap:14px; align-self:end; }
    .fn-notes li { display:grid; grid-template-columns:56px 1fr; gap:10px; font-size:33px; line-height:1.25; opacity:0; transform:translateY(24px); transition:opacity .4s .45s, transform .5s .45s cubic-bezier(.3,1.3,.5,1); }
    .fn-notes li.on { opacity:1; transform:none; }
    .fn-notes li b.n { color:var(--verm-ink); font:700 34px/1.2 ui-monospace,Menlo,monospace; }
    .cyp .fn-punch { position:absolute; left:0; top:250px; width:100%; text-align:left; font:700 150px/1 Helvetica,Arial,sans-serif; letter-spacing:-.035em; opacity:0; transform:scale(.8); transform-origin:left center; transition:opacity .45s, transform .6s cubic-bezier(.3,1.5,.5,1); }
    .cyp .fn-punch.on { opacity:1; transform:none; }
    .cyp .fn-punch span { color:var(--verm); }
    .fn-prompt { position:absolute; left:0; top:300px; width:100%; text-align:left; font-size:56px; color:var(--muted); transition:opacity .3s; }
    .fn-prompt.off { opacity:0; }
    @media (prefers-reduced-motion:reduce) { .fn-geno .ast { animation:none; } }
    @keyframes fn-pulse { 0%,100% { transform:scale(1) rotate(0); } 50% { transform:scale(1.18) rotate(30deg); } }
  `,
  build({ h, s, stepper, cypFoot }) {
    const sups = [1, 2, 3].map(n => h("sup", {}, String(n)));
    const ast = () => h("span", { class:"ast", "aria-hidden":"true" }, "*");
    const geno = h("p", { class:"fn-geno", "aria-label":"CYP2D6 star 1 slash star 10" }, ast(), "1/", ast(), "10", ...sups);
    const notes = [
      ["Tested only g.100C>T? Then ", h("i", {}, "*4"), ", ", h("i", {}, "*36"), ", ", h("i", {}, "*49"), " … were never ruled out."],
      ["No copy-number test? A ", h("i", {}, "*5"), " deletion or a duplicate copy stays invisible."],
      ["Scored with ", h("i", {}, "*10"), " = 0.25: AS 1.25, the very edge of normal. Old rules said 1.5."],
    ].map((parts, i) => h("li", {}, h("b", { class:"n" }, String(i + 1)), h("span", {}, ...parts)));
    const punch = h("h2", { class:"fn-punch" }, "Every ", h("span", {}, "*"), " has a footnote.");
    const prompt = h("p", { class:"fn-prompt" }, "What would you need to know before trusting this?");
    const list = h("ol", { class:"fn-notes", "aria-label":"Footnotes" }, ...notes);
    const el = h("section", { class:"slide cyp" },
      h("div", { class:"fn-stage" },
        h("div", { class:"fn-report" }, h("p", { class:"lab" }, "CYP2D6"), geno, h("span", { class:"pheno pheno-nm fn-pheno" }, "Normal metabolizer")),
        h("div", {}), list, prompt, punch),
      cypFoot(h, "Read the footnotes: tested variants · copy number · activity values"));
    return { group:"finale", el,
      ...stepper(3, { el,
        onStep(i) {
          notes.forEach((n, k) => n.classList.toggle("on", k < i));
          sups.forEach((n, k) => n.classList.toggle("on", k < i));
          prompt.classList.toggle("off", i > 0);
          punch.classList.toggle("on", i >= 3);
        },
        describe:[
          "Footnote 1 appears under the report: if only g.100C>T was tested, *4, *36 and *49 were never ruled out.",
          "Footnote 2: without a copy-number test, a *5 deletion or a duplicate copy stays invisible.",
          "Footnote 3: with *10 scored 0.25, the activity score is 1.25, the edge of normal. The punchline appears: every asterisk has a footnote.",
        ] }),
      notes:"What: A report reads CYP2D6 *1/*10, normal metabolizer. Each asterisk unspools into a footnote: which SNVs were tested, whether copy number was tested, and which activity values were used.\nWhy: The review shows that star-allele calls depend on default assignments, copy-number testing and the genotype-to-phenotype rules. PharmVar standardizes the names; reports still have to say what was checked.\nWhen: Leave the final line up: every star has a footnote. Ask the room to read one on their next report.",
    };
  },
});
