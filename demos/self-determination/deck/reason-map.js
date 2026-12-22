window.CracktroDeck.slide({
  id:"reason-map",
  scope:true,
  css:`
    .sdt-reason-trace { stroke-dashoffset:1; }
    .sdt-reason-trace.is-drawn { stroke-dashoffset:0; animation:sdt-trace-reason .48s ease both; }
    @keyframes sdt-trace-reason { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
  `,
  build({ h, s, stepper, sdtHead, sdtFoot }) {
    const cases = [
      ["Non-regulation", "No clear intent", "I go through the motions because I don’t see what the log will accomplish."],
      ["External", "Outside demand", "I fill it in to avoid a warning. A demand, reward, or penalty supplies the reason."],
      ["Introjected", "Inner pressure", "I’d feel like a bad teammate if I skipped it. Guilt comes from within but can still feel controlling."],
      ["Identified", "Outcome matters", "The next shift can act on the log. That matters to me, even if writing it isn’t fun."],
      ["Integrated", "Fits wider values", "A reliable handover is part of how I work. It fits my wider values but still serves a separate outcome."],
      ["Intrinsic", "Task is enjoyable", "Identified: the result matters. Intrinsic: the task itself is enjoyable."],
    ];
    const valued = 3;
    const enjoyed = 5;
    const label = (text, style = {}) => h("p", { class:"sdt-label", style }, text);
    const log = h("article", { style:{
      position:"absolute", top:"22px", left:0, width:"485px", boxSizing:"border-box",
      padding:"20px 24px 20px 52px", border:"2px solid var(--green)", background:"var(--card)",
      boxShadow:"7px 8px 0 var(--soft)",
    } },
      s("svg", { viewBox:"0 0 28 150", "aria-hidden":"true",
        style:{ position:"absolute", width:"28px", height:"150px", top:"15px", left:"10px" } },
        s("path", { d:"M27 0V150", stroke:"var(--rule)", "stroke-dasharray":"3 5" }),
        [24,75,126].map(cy => s("circle", { cx:10, cy, r:5, fill:"var(--paper)", stroke:"var(--rule)" }))),
      label("Shift handover log"),
      label("Room B / 17:45", { color:"var(--muted)", marginTop:"4px" }),
      h("h3", { style:{ fontSize:"39px", marginTop:"10px" } }, "Projector flickers"),
      h("p", { style:{
        fontSize:"27px", borderTop:"1px solid var(--rule)", marginTop:"7px", paddingTop:"7px",
      } }, "Spare cable in top drawer."));
    const reason = (left, color, background, title, quote) => h("div", { style:{
      position:"absolute", top:"88px", left:`${left}px`, width:"500px", height:"137px",
      boxSizing:"border-box", padding:"15px 25px", borderTop:`4px solid ${color}`, background,
    } },
      label(title, { color }),
      h("blockquote", { style:{
        margin:"7px 0 0", font:"700 39px/1.03 Georgia,serif", textWrap:"balance",
      } }, `“${quote}”`));
    const trace = (d, stroke) => s("path", {
      class:"sdt-reason-trace", d, stroke, pathLength:1, "stroke-width":5, "stroke-dasharray":"1 1",
    });
    const resultTrace = trace("M875 225V251Q875 267 891 267H976Q992 267 992 283V315", "var(--rust)");
    const taskTrace = trace("M1450 225V251Q1450 267 1466 267H1542Q1558 267 1558 283V315", "var(--green)");
    const paths = s("svg", { viewBox:"0 0 1700 315", "aria-hidden":"true", fill:"none",
      "stroke-linecap":"round", "stroke-linejoin":"round",
      style:{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none" } },
      s("path", { d:"M485 120H540Q557 120 557 103V46Q557 29 574 29H1433Q1450 29 1450 46V88M875 29V88",
        stroke:"var(--rule)", "stroke-width":4 }),
      s("circle", { cx:875, cy:29, r:6, fill:"var(--muted)" }),
      s("circle", { cx:485, cy:120, r:6, fill:"var(--green)" }),
      resultTrace, taskTrace);
    const cells = cases.map(([name, source]) => h("div", { "data-reason":name, style:{
      textAlign:"center", padding:"13px 6px 12px", borderTop:"2px solid var(--rule)",
    } },
      h("strong", {}, name), h("p", { style:{ fontSize:"25px", color:"var(--muted)" } }, source)));
    const group = (name, start, end) => h("div", { role:"group", "aria-label":name, style:{ display:"grid" } },
      h("div", { style:{ display:"grid", gridTemplateColumns:`repeat(${end-start},minmax(0,1fr))` } },
        cells.slice(start, end)),
      label(name, { textAlign:"center", background:"var(--soft)", padding:"6px 0", margin:"0 3px" }));
    const detailName = h("strong");
    const detailText = h("p");
    const head = sdtHead(h, "One log / Different reasons", "You can value the handover without enjoying it",
      "Two people make the same log clear. What matters to each?");
    head.querySelector("h2").style.fontSize = "70px";
    const el = h("section", { class:"slide sdt" },
      head,
      h("div", { style:{ alignSelf:"center" } },
        h("div", { style:{ position:"relative", height:"315px" } }, log,
          reason(625, "var(--rust)", "var(--warm)", "The result matters", "It helps the next shift"),
          reason(1200, "var(--green)", "var(--soft)", "The task is enjoyable", "I enjoy untangling the notes"),
          paths),
        h("div", { style:{ display:"grid", gridTemplateColumns:"1fr 4fr 1fr" } },
          group("Amotivation", 0, 1), group("Extrinsic · a separate outcome", 1, 5), group("Intrinsic", 5, 6)),
        h("div", { style:{
          display:"grid", gridTemplateColumns:"315px 1fr", alignItems:"center", gap:"18px",
          boxSizing:"border-box", minHeight:"100px", marginTop:"18px", background:"var(--card)",
          padding:"12px 22px", borderLeft:"5px solid var(--rule)", fontSize:"29px",
        } }, detailName, detailText)),
      sdtFoot(h, "Not a ruler or a ladder · Original interpretation of Ryan & Deci (2000), Fig. 1, p. 72"));
    return {
      group:"reasons", el,
      ...stepper(cases.length-1, { el,
        describe(step) {
          if (step === valued) return "“It helps the next shift” traces to Identified: the result matters even if the task isn’t fun.";
          if (step === enjoyed) return "Both paths are visible: helping the next shift traces to Identified; enjoying untangling the notes traces to Intrinsic.";
          return `${cases[step][0]}: ${cases[step][2]}`;
        },
        onStep(i) {
          resultTrace.classList.toggle("is-drawn", i >= valued);
          taskTrace.classList.toggle("is-drawn", i >= enjoyed);
          cells.forEach((cell, j) => {
            const paired = j === valued && i >= valued || j === enjoyed && i >= enjoyed;
            const accent = j === valued ? "var(--rust)" : "var(--green)";
            cell.style.background = paired ? (j === valued ? "var(--warm)" : "var(--soft)") : i === j ? "var(--card)" : "none";
            cell.style.color = paired ? accent : "";
            cell.style.boxShadow = paired || i === j ? `inset 0 4px 0 ${accent}` : "";
          });
          detailName.textContent = i === enjoyed ? "Compare the reasons" : cases[i][0];
          detailText.textContent = cases[i][2];
        },
      }),
      notes:"What: Two people can make the same fictional Room B log clear for different reasons. Trace the value of helping the next shift to Identified, then enjoyment of untangling the notes to Intrinsic. Keep both paths visible.\nWhy: Pressure needn’t come from somebody else. Even when a purpose fits your broader values, valuing the outcome isn’t the same as enjoying the task.\nWhen: These are examples of reasons, not labels for people. The map is an original interpretation of Fig. 1, p. 72; the order is conceptual, not a ruler or a ladder.",
    };
  },
});
