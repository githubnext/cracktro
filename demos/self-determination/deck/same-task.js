window.CracktroDeck.slide({
  id:"same-task",
  scope:true,
  build({ h, s, preview, stepper, sdtHead, sdtFoot, sdtReveal }) {
    const type = "700 25px/1.2 ui-monospace,monospace";
    const check = (size, color = "#204b3c") => s("svg", {
      viewBox:"0 0 56 56", width:size, height:size, "aria-hidden":"true", style:{ flex:"none" },
    },
      s("rect", { x:3, y:3, width:50, height:50, rx:2, fill:"none", stroke:color, "stroke-width":3 }),
      s("path", { d:"m12 28 11 11 21-23", fill:"none", stroke:color, "stroke-width":5,
        "stroke-linecap":"round", "stroke-linejoin":"round" }));
    const entry = name => h("li", { class:"sdt-handover-entry", style:{
      display:"flex", alignItems:"center", gap:"23px", borderTop:"2px solid #aeb8a9",
    } },
      check(64), h("div", { style:{ display:"grid", gap:"5px" } },
        h("p", { style:{ font:type, textTransform:"uppercase" } }, name),
        h("p", { style:{ font:"700 44px/1.12 Georgia,serif" } }, "Handover complete")));

    const heading = {
      display:"flex", alignItems:"center", font:"700 34px/1.1 Georgia,serif",
    };
    const panel = { display:"grid", gridTemplateRows:"92px repeat(2,minmax(0,1fr))", minWidth:"0" };
    const log = h("section", { class:"sdt-handover-log", style:{
      ...panel, position:"relative", zIndex:"1", padding:"0 36px",
      background:"#f9f4e5", color:"var(--green)", boxShadow:"10px 0 18px #131c1859",
      borderRight:"6px solid #c8bea5",
    } },
      h("h3", { style:heading }, "Supervisor’s log"),
      h("ul", { role:"list", style:{
        gridRow:"2 / 4", display:"grid", gridTemplateRows:"repeat(2,minmax(0,1fr))",
        listStyle:"none", margin:"0", padding:"0",
      } }, entry("Jules"), entry("Sam")));

    const pullout = ({ label, message, quote, accent, paper, width, isNote = false }) => {
      const sheet = h("article", { class:"sdt-handover-paper", "aria-hidden":"true", style:{
        position:"relative", padding:"19px 25px", color:"#272d29", background:paper,
        borderLeft:isNote ? "none" : `10px solid ${accent}`, boxShadow:"0 9px 16px #13221d80",
      } },
        h("h4", { style:{
          margin:"0", font:type, letterSpacing:".05em", textTransform:"uppercase",
          ...(isNote
            ? { color:accent, borderBottom:`2px solid ${accent}`, paddingBottom:"8px" }
            : { color:"#fff8ea", background:accent, width:"fit-content", padding:"6px 12px" }),
        } }, label),
        h("p", { style:{
          display:"flex", alignItems:"center", gap:"13px", margin:"10px 0 6px",
          font:"700 40px/1.1 Georgia,serif",
        } }, isNote ? check(42, accent) : null, message),
        h("p", { style:{ font:"400 32px/1.15 Georgia,serif" } }, quote),
        isNote ? h("span", { "aria-hidden":"true", style:{
          position:"absolute", top:"0", right:"0", width:"25px", height:"25px",
          background:"linear-gradient(45deg, #c0cdb7 50%, #263f35 50%)",
        } }) : null);
      const carrier = h("div", { class:"sdt-handover-carrier", style:{
        position:"absolute", left:"54px", top:"50%", width,
        "--cr-tween":"transform .62s cubic-bezier(.2,.7,.25,1)",
      } }, sheet,
        h("span", { "aria-hidden":"true", style:{
          position:"absolute", left:"100%", top:"calc(50% - 25px)", width:"48px", height:"50px",
          background:"linear-gradient(90deg, #a59573, #e1d5b9 40%)", borderRadius:"0 6px 6px 0",
          display:"grid", placeItems:"center",
        } },
          h("span", { style:{ width:"14px", height:"8px", borderBlock:"2px solid #675b44" } })));
      const slot = h("div", { class:"sdt-handover-slot", style:{
        position:"relative", overflow:"hidden", borderTop:"1px solid #6c8376",
      } },
        h("span", { "aria-hidden":"true", style:{
          position:"absolute", inset:"50% 30px auto 0", borderTop:"1px dashed #91a597",
        } }), carrier);
      return { slot, paint(open) {
        sdtReveal(sheet, open);
        // The clipped slot is the seam: the tab stays out while the paper slips behind the log.
        carrier.style.transform = open ? "translate(0,-50%)" : "translate(calc(-100% - 54px),-50%)";
      } };
    };
    const warning = pullout({
      label:"Warning notice", message:"No handover → written warning",
      quote:"“I wanted to avoid the warning.” — Jules",
      accent:"#8a3525", paper:"#f9e9cf", width:"785px",
    });
    const note = pullout({
      label:"Next-shift note", message:"Stock count mismatch flagged",
      quote:"“I want them to catch the error.” — Sam",
      accent:"#185449", paper:"#f6f7e9", width:"875px", isNote:true,
    });

    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "The handover / Fictional example", "A checkmark can hide the reason",
        "Two coworkers complete the same required shift checklist."),
      preview(h("div", { class:"sdt-handover-board", style:{
        alignSelf:"center", display:"grid", gridTemplateColumns:"650px minmax(0,1fr)",
        height:"min(100%, 524px)", background:"#263f35",
        border:"8px solid #263f35", boxShadow:"0 12px 0 #204b3c25",
      } }, log,
        h("section", { style:panel },
          h("h3", { style:{ ...heading, paddingLeft:"54px", color:"#f9f4e5" } }, "Outside the supervisor’s view"),
          warning.slot, note.slot)), "visual"),
      sdtFoot(h, "The supervisor sees what they did, not why."));
    const slip = step => ({ instrument:"texture", gain:.038, cutoff:1600, pan:.25, cue:{ step } });
    return {
      group:"reasons", el,
      graph:{ soundtrack:{ top:slip(1), bottom:slip(2) } },
      ...stepper(2, { el, onStep(i) { warning.paint(i >= 1); note.paint(i >= 2); },
        describe:["Jules completed the handover to avoid a written warning.",
          "Sam completed it to help the next shift catch a stock-count error."] }),
      notes:"What: In this illustrative case, the supervisor sees two completed entries in one log. The pullouts show reasons the supervisor cannot infer from those entries.\nWhy: Avoiding a penalty is a controlled reason; wanting to help the next shift is a personally endorsed reason. Those describe reasons, not people. Neither is enjoyment of the task. This invented case is not research data.\nWhen: After both papers are out, ask what changed in the supervisor’s log. Nothing did.",
    };
  },
});
