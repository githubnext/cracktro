window.CracktroDeck.slide({
  id:"support",
  scope:true,
  css:`
    .handover-comparison { align-self:center; display:grid; gap:17px; }
    .handover-board {
      position:relative; isolation:isolate; height:530px; overflow:hidden; border-radius:12px;
      background:
        repeating-linear-gradient(0deg,#fff8df10 0 1px,transparent 1px 32px),
        repeating-linear-gradient(90deg,#fff8df10 0 1px,transparent 1px 32px),
        radial-gradient(ellipse at 50% 40%,#385b4c,#1c382f 80%);
      color:#fffbef;
    }
    .handover-board::before {
      content:""; position:absolute; inset:19px; border:1px solid #fff8df50; border-radius:4px;
      pointer-events:none;
    }
    .handover-tag {
      text-align:center; padding-top:29px; color:#f1ddae;
      font:700 20px/1.2 ui-monospace,monospace; letter-spacing:.14em; text-transform:uppercase;
    }
    .handover-sheet {
      position:absolute; z-index:2; left:560px; top:82px; width:580px; box-sizing:border-box;
      padding:32px 38px 28px; color:var(--ink); background:var(--card);
      border:1px solid #d6c6a9; box-shadow:0 12px 24px #0f241d75,7px 7px 0 #cbbd9e;
    }
    .handover-sheet::before {
      content:""; position:absolute; top:-11px; left:calc(50% - 13px); width:26px; height:26px;
      border-radius:50%; background:#d9aa62; border:2px solid #8c4c28;
      box-shadow:2px 4px 4px #272d295e;
    }
    .handover-sheet h3 { margin-top:12px; font-size:54px; line-height:1.1; }
    .handover-sheet dl { margin:21px 0 0; }
    .handover-sheet dl > div {
      min-height:62px; display:grid; grid-template-columns:154px 1fr; gap:10px; align-items:center;
      border-top:1px solid #b6b9a7; box-sizing:border-box;
    }
    .handover-sheet dt {
      color:var(--green); font:700 18px/1.25 ui-monospace,monospace; letter-spacing:.05em; text-transform:uppercase;
    }
    .handover-sheet dd { margin:0; font-size:25px; line-height:1.18; }
    .handover-layer { position:absolute; inset:0; }
    .handover-traces { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .handover-layer:not([hidden]) .handover-ink { animation:handover-draw .55s ease-out both; }
    .handover-ink { stroke-dasharray:1; }
    .handover-note, .handover-format, .handover-review, .handover-voice { position:absolute; box-sizing:border-box; }
    .handover-label { font:700 20px/1.25 ui-monospace,monospace; letter-spacing:.07em; text-transform:uppercase; }
    .handover-note { left:97px; top:174px; width:385px; }
    .handover-note .handover-label { color:#f1ddae; }
    .handover-note strong { display:block; margin:9px 0 17px; font:700 51px/1.03 Georgia,serif; }
    .handover-note p:last-child { max-width:342px; font-size:27px; line-height:1.25; }
    .handover-format {
      left:1260px; width:343px; padding:22px 24px; color:var(--ink);
      box-shadow:5px 8px 0 #10282075;
    }
    .handover-format strong { display:block; font:700 36px/1.08 Georgia,serif; }
    .handover-format p { margin-top:6px; font-size:25px; }
    .handover-written {
      top:111px; background:var(--card); border-left:7px solid #d1a462; rotate:-2deg; --enter-y:41px;
    }
    .handover-spoken {
      top:296px; background:#f0d7b6; border-radius:21px 21px 21px 3px; rotate:2deg; --enter-y:-41px;
    }
    .handover-layer:not([hidden]) .handover-format { animation:handover-open .44s .14s cubic-bezier(.16,1,.3,1) both; }
    .handover-scratch {
      top:185px; left:110px; width:347px; padding:21px 26px 26px;
      background:#efdcb2; color:#543b27; rotate:-4deg; box-shadow:5px 8px 0 #10282075;
    }
    .handover-scratch .handover-label { color:#684829; }
    .handover-scratch s { display:block; margin-top:13px; font:700 38px/1.05 Georgia,serif; text-decoration-color:var(--rust); }
    .handover-review { top:196px; left:1205px; color:#edf4dc; }
    .handover-checks { margin:15px 0 0; padding:0; list-style:none; }
    .handover-checks li {
      min-height:62px; display:flex; align-items:center; gap:13px; font-size:26px; font-weight:650;
    }
    .handover-checks svg { flex:none; width:37px; height:37px; }
    .handover-layer:not([hidden]) .handover-checks li { animation:handover-mark .32s ease-out both; }
    .handover-layer:not([hidden]) .handover-checks li:nth-child(2) { animation-delay:.1s; }
    .handover-layer:not([hidden]) .handover-checks li:nth-child(3) { animation-delay:.2s; }
    .handover-voice { top:166px; width:390px; padding:22px 26px 28px; box-shadow:5px 8px 0 #10282075; }
    .handover-voice blockquote { margin:12px 0 0; font:700 34px/1.08 Georgia,serif; }
    .handover-outgoing { left:97px; color:#4f2e23; background:#f0d7b6; border-radius:18px 18px 3px 18px; }
    .handover-incoming { left:1213px; color:var(--green); background:#e2ebcd; border-radius:18px 18px 18px 3px; }
    .handover-voice::after {
      content:""; position:absolute; top:86px; width:17px; height:22px; background:inherit;
    }
    .handover-outgoing::after { left:100%; clip-path:polygon(0 0,100% 50%,0 100%); }
    .handover-incoming::after { right:100%; clip-path:polygon(100% 0,0 50%,100% 100%); }
    .handover-layer:not([hidden]) .handover-slip { animation:handover-send .52s ease-out both; }
    .handover-layer:not([hidden]) .handover-incoming { animation:handover-mark .35s .35s ease-out both; }
    .handover-controls { display:flex; align-items:center; justify-content:space-between; gap:20px; }
    .handover-controls p { font:700 31px/1.15 Georgia,serif; }
    .handover-buttons { display:flex; gap:10px; }
    .handover-buttons button {
      cursor:pointer; padding:10px 19px; border:2px solid var(--green); border-radius:5px;
      color:var(--green); background:transparent; font:700 24px/1.15 system-ui,sans-serif;
    }
    .handover-buttons button[aria-pressed="true"] { color:var(--card); background:var(--green); }
    .handover-buttons button:focus-visible { outline:4px solid var(--rust); outline-offset:4px; }
    @keyframes handover-draw { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes handover-open { from { opacity:0; translate:-28px var(--enter-y); } to { opacity:1; translate:0 0; } }
    @keyframes handover-mark { from { opacity:0; translate:-13px 0; } to { opacity:1; translate:0 0; } }
    @keyframes handover-send { from { opacity:0; translate:-55px 0; } to { opacity:1; translate:0 0; } }
  `,
  build({ h, s, stepper, sdtHead, sdtFoot }) {
    const supports = [
      ["Autonomy", "Choose how to give the handover", "Give the same details in a written note or a spoken update."],
      ["Competence", "Make a good handover visible", "The checked example says what was tried, where to find the spare and what to do next."],
      ["Relatedness", "Make the next shift a partner", "Mina asks Sam to take over. Sam thanks her and says what he’ll try next."],
    ];
    const buttons = supports.map(([need]) => h("button", { type:"button", "aria-pressed":"false" }, need));
    const out = h("p", { role:"status" });
    const label = text => h("p", { class:"handover-label" }, text);
    const trace = (d, stroke) => s("path", { class:"handover-ink", d, pathLength:1, stroke });
    const lines = (...paths) => s("svg", { class:"handover-traces", viewBox:"0 0 1700 530",
      "aria-hidden":"true", fill:"none", "stroke-width":4, "stroke-linecap":"round", "stroke-linejoin":"round",
    }, ...paths);
    const layer = (name, ...children) => h("div", { class:"handover-layer", "data-support":name, hidden:true }, ...children);
    const format = (kind, title, action) => h("div", { class:`handover-format handover-${kind}` },
      h("strong", {}, title), h("p", {}, action));
    const check = () => s("svg", { viewBox:"0 0 40 40", "aria-hidden":"true", fill:"none", stroke:"#d9edab", "stroke-width":2.5 },
      s("circle", { cx:20, cy:20, r:17 }),
      s("path", { d:"m11 20 6 6 12-14", "stroke-width":3, "stroke-linecap":"round", "stroke-linejoin":"round" }));
    const voice = (side, name, quote) => h("div", { class:`handover-voice handover-${side}` },
      label(name), h("blockquote", {}, `“${quote}”`));
    const sheet = h("article", { class:"handover-sheet", "aria-label":"Fixed shift handover" },
      h("p", { class:"sdt-label" }, "Shift handover · Room B · 17:45"),
      h("h3", {}, "Projector flickers"),
      h("dl", {}, [
        ["Already tried", "Reseated the cable; still flickers."],
        ["Spare cable", "Top drawer of the desk."],
        ["Next shift", "Swap it before the 18:00 session."],
      ].map(([field, detail]) => h("div", {}, h("dt", {}, field), h("dd", {}, detail)))));
    const layers = [
      layer("autonomy",
        h("div", { class:"handover-note" }, label("A real choice"),
          h("strong", {}, "Same details.", h("br"), "Your call."),
          h("p", {}, "So the next shift knows what to try.")),
        lines(
          trace("M1137 265h49V188q0-16 16-16h57", "#edc888"),
          trace("M1186 265v75q0 17 16 17h57", "#edc888"),
          s("circle", { cx:1186, cy:265, r:7, fill:"#edc888" })),
        format("written", "Written note", "Leave it in the shift log."),
        format("spoken", "Spoken update", "Say it at shift change.")),
      layer("competence",
        h("div", { class:"handover-note handover-scratch" }, label("Too vague"), h("s", {}, "Projector broken.")),
        lines(...[267, 329, 391].map(y => trace(`M1137 ${y}H1194`, "#d9edab"))),
        h("div", { class:"handover-review" }, label("Worked example"),
          h("ul", { class:"handover-checks", "aria-label":"Checked worked example" },
            ["Says what was tried", "Names where to look", "Gives a next step"].map(text => h("li", {}, check(), text))))),
      layer("relatedness",
        lines(
          trace("M487 263h73m580 0h73", "#edc888"),
          s("g", { class:"handover-slip" },
            s("path", { d:"M1170 249h22l7 7v21h-29Z", fill:"#fffbef", stroke:"#d1a462", "stroke-width":2 }),
            s("path", { d:"M1176 260h16m-16 7h12", stroke:"#6b573c", "stroke-width":2 }))),
        voice("outgoing", "Mina · outgoing shift", "Sam, can you check this before the session?"),
        voice("incoming", "Sam · incoming shift", "Thanks, Mina. I’ll try the spare before six.")),
    ];
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "The handover desk / Fictional", "Keep the handover. Change the support.",
        "Leave a usable handover. What would help someone do it?"),
      h("div", { class:"handover-comparison" },
        h("div", { class:"handover-board" },
          h("p", { class:"handover-tag" }, "Pinned · Same requirement"), sheet, ...layers),
        h("div", { class:"handover-controls" }, out,
          h("div", { class:"handover-buttons", role:"group", "aria-label":"Support to compare" }, ...buttons))),
      sdtFoot(h, "Choose a support or press ← / → · Fictional example, not a measured result"));
    const read = ([need, heading, body]) => `${need}: ${heading}. ${body}`;
    const nav = stepper(supports.length-1, { el,
      describe:supports.slice(1).map(read),
      onStep(i) {
        buttons.forEach((button, j) => button.setAttribute("aria-pressed", String(j === i)));
        layers.forEach((panel, j) => { panel.hidden = j !== i; });
        out.textContent = supports[i][1];
      },
    });
    buttons.forEach((button, target) => button.addEventListener("click", () => {
      const direction = Math.sign(target - nav.current());
      const deck = window.CracktroDeck.deck();
      for (let remaining = Math.abs(target - nav.current()); remaining > 0; remaining--) {
        if (!deck.step(direction)) break;
      }
    }));
    const margin = (source, note, pan) => ({
      instrument:"pad", notes:[note], pan, cutoff:740,
      bind:{ gain:{ source, range:[.002,.031], smooth:.2 } },
    });
    const margins = supports.map((_, i) => ({
      "--formats":Number(i === 0), "--checks":Number(i === 1), "--voices":Number(i === 2),
    }));
    return { group:"context", el, ...nav, stepNav:true,
      experience:{ soundtrack:{
        pin:{ instrument:"drone", notes:[55], gain:.03 },
        paper:{ instrument:"bloom", motif:["fold","unfold"], everyBars:3, gain:.07, cutoff:1050 },
        fork:margin("--formats", 62, .32),
        marks:margin("--checks", 59, .32),
        exchange:margin("--voices", 64, -.32),
      } },
      ambientInputs:() => margins[nav.current()],
      notes:"What: In this illustrative example, the Room B handover stays pinned. Trace the choice of format, check the worked example, then let Mina hand it to Sam and hear his reply.\nWhy: A real choice can support autonomy (a sense of choice, not working alone). A concrete example can support competence (feeling capable). Being heard and answered can support relatedness (feeling connected).\nWhen: Pause at each complete frame. These are possible supports, not claims about how anyone will respond.",
    };
  },
});
