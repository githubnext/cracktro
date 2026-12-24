window.CracktroDeck.slide({
  id:"finale",
  graph:{ soundtrack:false },
  scope:true,
  css:`
    .pantry-scene { display:grid; grid-template-columns:420px minmax(0,1fr); gap:54px; align-items:center; min-height:0; }
    .pantry-copy { display:grid; gap:32px; align-content:center; min-height:400px; }
    .pantry-copy .pantry-context { font-size:35px; line-height:1.28; }
    .pantry-copy .pantry-prompt {
      min-height:165px; box-sizing:border-box; padding-left:24px; border-left:6px solid var(--rust);
      color:var(--rust); font:700 49px/1.1 Georgia,serif; letter-spacing:-.025em;
    }
    :scope[data-step="2"] .pantry-prompt { color:var(--green); border-color:var(--green); }
    .pantry-art { display:block; width:100%; height:100%; min-height:0; }
    .pantry-bay {
      --case:#aa9477; --back:#e5d7bf; --left:#c9b797; --right:#b6a183; --floor:#f1dfbf; --edge:#756650;
    }
    :scope:not([data-step="0"]) .pantry-target {
      --case:#436350; --back:#d8e2c7; --left:#afc09e; --right:#95aa8a; --floor:#e7efd6; --edge:#203f32;
    }
    :scope:not([data-step="0"]) .pantry-other { opacity:.64; }
    :scope[data-step="0"] .pantry-example,
    :scope:not([data-step="0"]) .pantry-uncertain,
    :scope:not([data-step="2"]) .pantry-landed { visibility:hidden; }
    .pantry-new-can {
      offset-anchor:0 0; offset-rotate:0deg; transform-box:view-box;
      offset-distance:0%; --cr-tween:offset-distance .9s cubic-bezier(.45,0,.25,1);
    }
    .pantry-tilt { transform:rotate(-13deg); --cr-tween:transform .9s ease; }
    .pantry-route { stroke-dasharray:1; stroke-dashoffset:1; }
    .pantry-contact { opacity:0; --cr-tween:opacity .15s ease; }
    :scope[data-step="2"] .pantry-new-can { offset-distance:100%; }
    :scope[data-step="2"] .pantry-tilt { transform:rotate(0deg); }
    :scope[data-step="2"] .pantry-route { stroke-dashoffset:0; animation: pantry-draw-route .9s cubic-bezier(.45,0,.25,1) both paused; }
    :scope[data-step="2"] .pantry-contact { opacity:.22; transition-delay:.75s; }
    @keyframes pantry-draw-route { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
  `,
  build({ h, s, uid, url, stepper, sdtHead, sdtFoot }) {
    const prompts = ["What would you change?", "Where would you put the new can now?", "Keep the rule; show where supplies go."];
    const descriptions = [
      "A red can tilts between two identical, unlabeled shelves. The volunteer wants to help the next shift but cannot tell where this can goes.",
      "The right shelf is now marked CANNED GOODS and holds one example can. The red can still waits between the shelves.",
      "The red can follows the route onto the CANNED GOODS shelf and sits right beside the example. The sorting rule is unchanged. This is a hypothetical illustration, not a measured result.",
    ];
    const prompt = h("p", { class:"pantry-prompt" });
    const desc = s("desc", { id:uid("description") });
    const path = (d, attrs) => s("path", { d, ...attrs });
    const bay = (x, which) => s("g", { class:`pantry-bay pantry-${which}`, transform:`translate(${x} 0)` },
      s("rect", { x:3, y:103, width:496, height:440, rx:19, fill:"#33291d", opacity:".12" }),
      s("rect", { y:92, width:496, height:440, rx:19, fill:"var(--case)", stroke:"var(--edge)", "stroke-width":3 }),
      s("rect", { x:17, y:109, width:462, height:353, rx:6, fill:"var(--back)" }),
      path("M17 109h462l-44 37H61Z", { fill:"var(--edge)", opacity:".25" }),
      path("M17 109l44 37v274l-44 42Z", { fill:"var(--left)" }),
      path("M479 109l-44 37v274l44 42Z", { fill:"var(--right)" }),
      path("M17 462l44-42h374l44 42Z", { fill:"var(--floor)" }),
      path("M17 462h462", { stroke:"var(--edge)", "stroke-width":4 }),
      s("rect", { x:48, y:473, width:400, height:47, rx:5, fill:"var(--edge)", opacity:".48" }),
      s("circle", { cx:22, cy:496, r:4, fill:"var(--edge)" }),
      s("circle", { cx:474, cy:496, r:4, fill:"var(--edge)" }));
    const can = (label, emblem) => s("g", {},
      path("M-77-232H77V-14C77 4-77 4-77-14Z",
        { fill:url("tin"), stroke:"#494c42", "stroke-width":2 }),
      path("M-76-200Q0-175 76-200V-46Q0-21-76-46Z", { fill:label }),
      path("M-74-185Q0-161 74-185M-74-59Q0-35 74-59", { fill:"none", stroke:"#fff3d4", "stroke-width":3, opacity:".72" }),
      s("ellipse", { cy:-118, rx:44, ry:41, fill:"#fff3d4" }),
      emblem,
      path("M-76-200Q0-175 76-200V-46Q0-21-76-46Z", { fill:url("shade") }),
      path("M-75-34Q0-10 75-34M-75-22Q0 1 75-22M-75-214Q0-191 75-214",
        { fill:"none", stroke:"#565e53", "stroke-width":2.5, opacity:".62" }),
      path("M-74-30Q0-7 74-30M-74-18Q0 5 74-18",
        { fill:"none", stroke:"#f9f8e6", "stroke-width":2, opacity:".8" }),
      s("ellipse", { cy:-232, rx:77, ry:22, fill:url("tin"), stroke:"#494c42", "stroke-width":2 }),
      s("ellipse", { cy:-233, rx:66, ry:15, fill:"#b4b8aa", stroke:"#747f71", "stroke-width":2 }),
      s("ellipse", { cy:-233, rx:56, ry:11, fill:"none", stroke:"#dde0d2", "stroke-width":2 }),
      s("ellipse", { cx:-12, cy:-232, rx:15, ry:5, fill:"#a0aa9c", stroke:"#646f61", "stroke-width":2 }),
      path("M1-233h22", { stroke:"#71796d", "stroke-width":3, "stroke-linecap":"round" }));
    const redCan = can("#a33f2a", s("g", {},
      path("M0-132C-17-148-36-129-28-110C-21-88 21-88 28-110C36-129 17-148 0-132Z", { fill:"#bd4a2d" }),
      path("m0-130-15-9 13 1 3-10 3 10 13-1Z", { fill:"#30583c" }),
      path("M-20-119q0-6 7-10", { fill:"none", stroke:"#f4a278", "stroke-width":4, "stroke-linecap":"round" })));
    const exampleCan = can("#3d604d", s("g", { fill:"#8d492e" },
      path("M-29-120C-38-137-17-147-8-135C2-124-5-111-18-110Q-25-110-29-120Z"),
      path("M3-109C-4-120 12-135 23-131C38-128 36-109 24-103C15-98 8-101 3-109Z")));
    const route = "M580 392C653 329 773 332 776 446";
    const art = s("svg", { class:"pantry-art", viewBox:"0 0 1160 560", role:"img",
      "aria-labelledby":uid("art-title"), "aria-describedby":desc.id },
      s("title", { id:uid("art-title") }, "Two pantry shelves and a can to sort"), desc,
      s("defs", {},
        s("linearGradient", { id:uid("tin") },
          s("stop", { offset:"0%", "stop-color":"#798275" }),
          s("stop", { offset:"19%", "stop-color":"#ecebd8" }),
          s("stop", { offset:"45%", "stop-color":"#cdd0c2" }),
          s("stop", { offset:"76%", "stop-color":"#aab0a2" }),
          s("stop", { offset:"100%", "stop-color":"#6c796d" })),
        s("linearGradient", { id:uid("shade") },
          s("stop", { offset:"0%", "stop-color":"#272d29", "stop-opacity":".32" }),
          s("stop", { offset:"24%", "stop-color":"#fff7dd", "stop-opacity":".12" }),
          s("stop", { offset:"57%", "stop-color":"#272d29", "stop-opacity":"0" }),
          s("stop", { offset:"100%", "stop-color":"#272d29", "stop-opacity":".44" }))),
      bay(48, "other"), bay(616, "target"),
      s("g", { class:"pantry-uncertain", fill:"none", stroke:"#655748", "stroke-width":4, "stroke-linecap":"round", "stroke-linejoin":"round" },
        path("M558 408q-50-8-112 25M602 408q50-8 112 25", { "stroke-dasharray":"5 7" }),
        path("m459 414-13 19 24 2m231-21 13 19-24 2")),
      s("g", { class:"pantry-example" },
        s("rect", { x:664, y:472, width:400, height:49, rx:5, fill:"#fff8df" }),
        s("text", { x:864, y:510, "text-anchor":"middle", fill:"#203f32",
          "font-family":"ui-monospace, monospace", "font-weight":800, "font-size":38, "letter-spacing":2 }, "CANNED GOODS"),
        s("ellipse", { cx:956, cy:443, rx:85, ry:12, fill:"#203f32", opacity:".22" }),
        s("g", { transform:"translate(952 446)" }, exampleCan)),
      s("ellipse", { class:"pantry-contact", cx:780, cy:443, rx:85, ry:12, fill:"#203f32" }),
      s("circle", { class:"pantry-landed", cx:580, cy:392, r:8, fill:"#fffbef", stroke:"#903d2d", "stroke-width":4 }),
      path(route, { class:"pantry-route", pathLength:1, fill:"none", stroke:"#903d2d",
        "stroke-width":5, "stroke-linecap":"butt" }),
      s("g", { class:"pantry-new-can", style:`offset-path:path("${route}")` },
        s("g", { class:"pantry-tilt" }, redCan)));
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "Your turn / The pantry", "Fix the missing step, not the motive", "Pantry rule: sort the supplies."),
      h("div", { class:"pantry-scene" },
        h("div", { class:"pantry-copy" },
          h("p", { class:"pantry-context" }, "A volunteer wants the next shift to find supplies. The shelves start out unmarked."),
          prompt),
        art),
      sdtFoot(h, "Fictional example · No outcome measured"));
    return {
      group:"finale", el,
      ...stepper(2, { el,
        onStep(i) {
          prompt.textContent = prompts[i];
          desc.textContent = descriptions[i];
        },
        describe:i => `${descriptions[i]} ${prompts[i]}`,
      }),
      notes:"What: In this illustrative pantry scene, the volunteer already wants to help. Pause before advancing: what would you change without dropping the sorting rule?\nWhy: Seeing where one can goes makes the task clearer; a new incentive would not tell them where to put it.\nWhen: Reveal the label and one example, pause for a placement prediction, then set the new can beside it. This shows a possible support, not a measured or guaranteed outcome.",
    };
  },
});
