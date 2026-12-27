window.CracktroDeck.slide({
  id:"title",
  graph:{ soundtrack:{
    bed:{ instrument:"pad", notes:[50, 57], gain:.011, cutoff:760 },
    question:{ instrument:"glass", motif:"footnote", everyBars:2, gain:.009, cutoff:2200 },
  } },
  scope:true,
  css:`
    .cyp-cover { grid-row:1/3; display:grid; grid-template-rows:auto minmax(0,1fr); gap:28px; }
    .cyp-cover h1 { font:700 86px/.98 Helvetica,Arial,sans-serif; letter-spacing:-.045em; text-wrap:balance; }
    .cyp-cover h1 i { color:var(--blue-ink); font-style:normal; }
    .cyp-cover svg { width:100%; height:100%; }
    .cyp-cover .race-pill { transform:translateX(0); }
    .cyp-cover.arrived .race-pill { transform:translateX(var(--travel)); }
    .cyp-cover.released .race-pill { animation: race-run var(--run) linear both paused; }
    .cyp-cover .race-trail { transform:scaleX(0); transform-box:fill-box; transform-origin:left; }
    .cyp-cover.arrived .race-trail { transform:none; }
    .cyp-cover.released .race-trail { animation: race-trace var(--run) linear both paused; }
    @keyframes race-run { from { transform:translateX(0); } to { transform:translateX(var(--travel)); } }
    @keyframes race-trace { from { transform:scaleX(0); } to { transform:none; } }
  `,
  build({ h, s, stepper, preview, cypFoot }) {
    const lanes = [
      ["Ultrarapid", "Fastest", 875, 520],
      ["Normal", "Reference", 620, 880],
      ["Intermediate", "Slower", 350, 1400],
      ["Poor", "Little or no activity", 105, 520],
    ];
    const text = (x, y, value, attrs) => s("text", { x, y, fill:"var(--ink)", ...attrs }, value);
    const graphic = s("svg", { viewBox:"0 0 1700 590", role:"img",
      "aria-label":"Four copies of the same pill start together. The ultrarapid pill covers the most ground, normal is the reference, intermediate travels less, and the poor-metabolizer pill hits a barrier representing little or no CYP2D6 activity. The illustration does not represent every route of metabolism." },
      text(420, 42, "SAME START", { "font-size":25, "font-weight":700, fill:"var(--blue-ink)" }),
      text(1580, 42, "CYP2D6 ACTIVITY ONLY · QUALITATIVE", { "text-anchor":"end", "font-size":25, fill:"var(--muted)" }),
      s("path", { d:"M448 66V559", stroke:"var(--blue)", "stroke-width":4, "stroke-dasharray":"6 10" }),
      ...lanes.map(([label, outcome, travel, duration], i) => {
        const y = 130 + i * 133;
        const blocked = label === "Poor";
        return s("g", {},
          text(0, y - 4, `${label} metabolizer`, { "font-size":34, "font-weight":700 }),
          text(2, y + 34, outcome, { "font-size":26, fill:"var(--muted)" }),
          s("rect", { x:406, y:y - 33, width:1174, height:66, rx:33, fill:"var(--gene)" }),
          s("path", { d:`M470 ${y}H1540`, stroke:"var(--muted)", "stroke-width":3, "stroke-dasharray":"3 13" }),
          s("rect", { class:"race-trail", x:448, y:y - 7, width:travel, height:14, rx:7,
            fill:blocked ? "var(--verm-ink)" : "var(--blue-ink)", style:`--run:${duration}ms` }),
          blocked ? s("path", { d:`M597 ${y - 40}V${y + 40}m0 -72 22 -20m-22 42 22 -20m-22 42 22 -20m-22 42 22 -20`,
            stroke:"var(--verm-ink)", "stroke-width":7, fill:"none" }) : null,
          s("g", { transform:`translate(448 ${y})` },
            s("g", { class:"race-pill", style:`--travel:${travel}px; --run:${duration}ms` },
              s("rect", { x:-40, y:-22, width:80, height:44, rx:22, fill:"var(--paper)", stroke:"var(--ink)", "stroke-width":4 }),
              s("path", { d:"M0 -20H18a20 20 0 0 1 0 40H0Z", fill:"var(--blue-ink)" }))));
      }));
    const cover = h("div", { class:"cyp-cover" },
      h("header", {},
        h("p", { class:"cyp-kicker" }, "PharmVar GeneFocus"),
        preview(h("h1", {}, h("i", {}, "CYP2D6"), " can change how fast you metabolize the same drug."), "title")),
      preview(graphic, "visual"));
    const el = h("section", { class:"slide cyp" }, cover,
      cypFoot(h, "Clin Pharmacol Ther 107(1) · 2020", "Nofziger, Turner et al.", "An interactive reading of "));
    return {
      group:"intro", el,
      ...stepper(1, { el,
        onStep(i, total, { instant }) {
          cover.classList.toggle("released", i === total && !instant);
          cover.classList.toggle("arrived", i === total);
        },
        describe:["Four identical pills launch together. The ultrarapid pill leads, the normal pill is the reference, and the intermediate pill trails. A barrier represents little or no CYP2D6 activity in the poor lane."],
      }),
      notes:"What: Identical pills start together on four qualitative CYP2D6 tracks; the poor-metabolizer pill stops at a barrier.\nWhy: The review describes activity ranging from absent to increased. PharmVar names the inherited variants behind those differences; the race does not measure clearance.\nWhen: Release the pills together to separate differences in the enzyme from differences in the drug.",
    };
  },
});
