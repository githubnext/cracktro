window.CracktroDeck.slide({
  id:"evidence",
  scope:true,
  build({ h, stepper, sdtHead, sdtFoot, sdtReveal }) {
    const meta = { font:"700 22px/1.2 ui-monospace,monospace", letterSpacing:".05em", textTransform:"uppercase" };
    const detail = (finding, limit) => h("div", { "aria-hidden":"true", style:{
      display:"grid", gap:"10px", opacity:"0", transition:"opacity .24s ease",
    } },
      h("p", { style:{ font:"700 31px/1.22 system-ui,sans-serif" } }, finding),
      h("p", { style:{ color:"var(--muted)", fontSize:"26px", lineHeight:"1.27" } }, limit));
    const lab = detail(
      "People took on the purpose of the task more in the supportive setup than in controlling settings.",
      "The comparison doesn’t show which support worked on its own or whether the effect lasted.");
    const diary = detail(
      "People tended to report better well-being on days when their own needs were better met.",
      "A link in daily reports. The studies didn’t test a way to improve well-being.");

    const amendment = h("div", { class:"sdt-evidence-amendment", "aria-hidden":"true", style:{
      display:"grid", gap:"12px", padding:"15px 26px 19px", background:"var(--warm)", color:"var(--rust)",
      borderTop:"2px dashed var(--rust)", transform:"translateY(-101%)", transition:"transform .56s ease",
    } },
      h("p", { style:meta }, "What researchers varied"),
      h("div", { style:{ display:"flex", justifyContent:"space-between", gap:"12px" } },
        ...["Give a reason", "Support choice", "Support connection"].map(text =>
          h("p", { style:{ borderLeft:"3px solid var(--rust)", paddingLeft:"10px",
            font:"700 27px/1.1 system-ui,sans-serif" } }, text))));
    const clipboard = h("div", { style:{
      position:"relative", background:"#304d3f", borderRadius:"12px", padding:"31px 24px 23px",
      boxShadow:"0 8px 0 #204b3c24",
    } },
      h("div", { "aria-hidden":"true", style:{
        position:"absolute", zIndex:"2", top:"-6px", left:"calc(50% - 88px)", width:"176px", height:"37px",
        borderRadius:"8px 8px 4px 4px", background:"#aa9670", borderBottom:"6px solid #6f6048",
        boxShadow:"0 3px 4px #272d2955",
      } }),
      h("div", { style:{ background:"var(--card)", padding:"23px 26px 20px" } },
        h("p", { style:{ ...meta, color:"var(--green)" } }, "Uninteresting task · example instruction"),
        h("p", { style:{ marginTop:"11px", font:"700 44px/1.13 Georgia,serif" } },
          "See a light? Press the space bar.")),
      h("div", { style:{ overflow:"hidden", background:"#263f35" } }, amendment));

    const mark = (isNeed, moving = false) => h("span", { "aria-hidden":"true", style:{
      display:"block", boxSizing:"border-box", width:"18px", height:"18px", flex:"none",
      ...(isNeed
        ? { borderRadius:"50%", border:"3px solid var(--rust)" }
        : { background:"var(--green)", clipPath:"polygon(50% 0,100% 50%,50% 100%,0 50%)" }),
      ...(moving ? { position:"relative", zIndex:"1", transition:"transform .52s ease" } : {}),
    } });
    const days = ["Mon", "Tue", "Wed", "Thu"].map(day => {
      const need = mark(true, true), wellbeing = mark(false, true);
      const outline = h("span", { class:"sdt-evidence-pair", style:{
        position:"absolute", width:"80px", height:"38px", boxSizing:"border-box",
        border:"2px solid var(--green)", borderRadius:"22px", background:"var(--soft)",
        opacity:"0", transition:"opacity .42s ease",
      } });
      return {
        el:h("div", { style:{
          display:"grid", gridTemplateRows:"auto 1fr", textAlign:"center",
          borderRight:"1px solid #aeb8a9", paddingTop:"8px",
        } },
          h("p", { style:meta }, day),
          h("div", { style:{ position:"relative", display:"flex", alignItems:"center", justifyContent:"center", gap:"15px" } },
            outline, need, wellbeing)),
        paint(paired) {
          need.style.transform = paired ? "none" : "translateX(-17px)";
          wellbeing.style.transform = paired ? "none" : "translateX(17px)";
          outline.style.opacity = paired ? "1" : "0";
        },
      };
    });
    const key = (isNeed, text) => h("span", { style:{ display:"flex", alignItems:"center", gap:"10px" } },
      mark(isNeed), text);
    const calendar = h("div", { style:{
      background:"#eef0e1", borderTop:"12px solid var(--green)", padding:"15px 18px 17px",
      boxShadow:"6px 6px 0 #b5c3ad, 12px 12px 0 #d9debf",
    } },
      h("div", { style:{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:"10px", marginBottom:"12px" } },
        h("p", { style:{ font:"700 33px/1.1 Georgia,serif", color:"var(--green)" } }, "One person’s diary"),
        h("p", { style:{ ...meta, fontSize:"19px", color:"var(--muted)" } }, "Schematic · no data")),
      h("div", { "aria-hidden":"true", style:{
        display:"grid", gridTemplateColumns:"repeat(4,1fr)", minHeight:"93px",
        borderBlock:"1px solid #aeb8a9", borderLeft:"1px solid #aeb8a9", background:"var(--card)",
      } }, ...days.map(day => day.el)),
      h("p", { style:{ display:"flex", gap:"22px", paddingTop:"12px", fontSize:"24px" } },
        key(true, "Needs met"), key(false, "Well-being")));

    const panel = (label, art, outcome, style) => h("article", { style:{
      display:"grid", alignContent:"start", minWidth:"0", gap:"20px", ...style,
    } }, h("h3", { class:"sdt-label" }, label), art, outcome);
    const show = (detail, visible) => {
      sdtReveal(detail, visible);
      detail.style.opacity = visible ? "1" : "0";
    };
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Reported in the review / Two designs", "Change the setup. Compare the days.",
        "Changing instructions can test an effect. Comparing diary entries can show a link."),
      h("div", { style:{
        alignSelf:"center", display:"grid", gridTemplateColumns:"minmax(0,1.35fr) minmax(0,1fr)", gap:"90px",
      } },
        panel("Lab / Changed the instructions", clipboard, lab),
        panel("Daily life / Paired reports by day", calendar, diary, { paddingTop:"42px", paddingRight:"12px" })),
      sdtFoot(h, "Ryan & Deci (2000), pp. 74–76 · Review of existing studies, not new data"));
    return {
      group:"context", el,
      ...stepper(2, {
        el,
        onStep(i) {
          sdtReveal(amendment, i >= 1);
          amendment.style.transform = i >= 1 ? "none" : "translateY(-101%)";
          show(lab, i >= 1);
          days.forEach(day => day.paint(i >= 2));
          show(diary, i >= 2);
        },
        describe:[
          "The supportive setup gave a reason and supported autonomy and relatedness. It helped people take on the purpose of the uninteresting task more than controlling settings did. This comparison does not isolate a single support or show that the effect lasted.",
          "The schematic diary groups the two reports for each day, not across days. People tended to report better well-being on days when their own needs were better met. This did not test an intervention.",
        ] }),
      notes:"What: The lab varied the setting for a deliberately uninteresting task. The diary pairs two reports made by the same person on each day. The marks stand for entries, not values or a trend.\nWhy: Ryan and Deci summarize a lab comparison in which a rationale with autonomy and relatedness supports helped people take on the purpose of the task. The controlling settings led to less internalization. The daily-life studies linked reports but did not change anyone’s conditions.\nWhen: Ask which design changed something for participants and which recorded what people already experienced.",
    };
  },
});
