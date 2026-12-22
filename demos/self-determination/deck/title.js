window.CracktroDeck.slide({
  id:"title",
  scope:true,
  build({ h, s, sdtFoot }) {
    const ticket = (rotation, tab) => s("g", { transform:rotation },
      s("rect", { y:15, width:472, height:266, rx:20, fill:"#204b3c", opacity:".18" }),
      s("rect", { width:472, height:266, rx:20, fill:"#fffbef", stroke:"#204b3c", "stroke-width":4 }),
      s("text", { x:35, y:74, fill:"#272d29", "font-size":38, "font-family":"Georgia", "font-weight":700 }, "Shift handover"),
      s("path", { d:"M35 111h125", stroke:"#8e9b90", "stroke-width":5, "stroke-linecap":"round" }),
      s("path", { d:"M0 162h472", stroke:"#8e9b90", "stroke-width":3, "stroke-dasharray":"7 9" }),
      s("rect", { x:35,y:194,width:tab.length, height:32, rx:6, fill:tab.color }),
      s("circle", { cx:402, cy:76, r:38, fill:"#204b3c" }),
      s("path", { d:"m381 75 13 13 26-28", fill:"none", stroke:"#fffbef", "stroke-width":7,
        "stroke-linecap":"round", "stroke-linejoin":"round" }));
    return {
      group:"intro",
      el:h("section", { class:"slide sdt" },
        h("div", { class:"sdt-cover" },
          h("header", {},
            h("p", { class:"sdt-kicker" }, "Paper2Cracktro / Motivation"),
            h("h1", {}, "Self-determination theory"),
            h("p", { class:"sdt-lead" }, "Same task. Different reasons.")),
          s("svg", { class:"sdt-cover-art", viewBox:"0 0 760 720", "aria-hidden":"true" },
            s("circle", { cx:375, cy:360, r:330, fill:"#e1e9d8" }),
            s("path", { d:"M46 360h658M375 26v668", stroke:"#8e9b90", "stroke-dasharray":"4 10" }),
            ticket("translate(108 109) rotate(-13 236 133)", { length:150, color:"#903d2d" }),
            ticket("translate(178 294) rotate(12 236 133)", { length:240, color:"#204b3c" }))),
        sdtFoot(h, "An interactive reading of Ryan & Deci · January 2000")),
      notes:"What: Two identical finished tickets conceal different reasons.\nWhy: The 2000 paper asks why people act, not just how much effort they expend.\nWhen: Ask what the checkmark can and cannot tell us.",
    };
  },
});
