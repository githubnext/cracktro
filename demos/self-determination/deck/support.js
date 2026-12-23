window.CracktroDeck.slide({
  id:"support",
  scope:true,
  css:`
    .handover-comparison { align-self:center; display:grid; gap:17px; }
    .handover-desk {
      position:relative; isolation:isolate; height:530px; overflow:hidden; border-radius:12px;
      background:
        repeating-linear-gradient(0deg,#fff8df10 0 1px,transparent 1px 32px),
        repeating-linear-gradient(90deg,#fff8df10 0 1px,transparent 1px 32px),
        radial-gradient(ellipse at 50% 40%,#385b4c,#1c382f 80%);
      color:#fffbef;
    }
    .handover-desk::before {
      content:""; position:absolute; inset:20px; border:1px solid #fff8df50; border-radius:4px;
      pointer-events:none;
    }
    .handover-roles {
      position:absolute; inset:36px 68px auto; display:flex; justify-content:space-between; gap:24px;
      padding-bottom:16px; border-bottom:1px solid #fffbef72;
    }
    .handover-roles span, .handover-label {
      color:#f1ddae; font:700 20px/1.25 ui-monospace,monospace; letter-spacing:.07em; text-transform:uppercase;
    }
    .handover-roles span { display:block; }
    .handover-person:last-child { text-align:right; }
    .handover-roles strong { font:700 37px/1.1 Georgia,serif; }
    .handover-sheet {
      position:absolute; z-index:2; left:140px; top:153px; width:610px; box-sizing:border-box;
      padding:24px 34px 15px; color:var(--ink); background:var(--card); border-radius:5px;
      border:1px solid #d6c6a9; box-shadow:0 12px 24px #0f241d75,6px 6px 0 #cbbd9e;
      --cr-tween:translate .62s cubic-bezier(.2,.85,.28,1);
    }
    .handover-desk[data-support="relatedness"] .handover-sheet { translate:810px 0; }
    .handover-clip {
      position:absolute; top:-16px; left:calc(50% - 60px); width:120px; height:28px;
      border-radius:7px 7px 12px 12px; background:#edc888; box-shadow:0 4px 0 #543b27;
    }
    .handover-sheet h3 { margin-top:5px; font-size:50px; line-height:1.1; }
    .handover-sheet dl { margin:12px 0 0; }
    .handover-sheet dl > div {
      position:relative; min-height:52px; display:grid; grid-template-columns:153px 1fr; gap:10px; align-items:center;
      border-top:1px solid #b6b9a7; box-sizing:border-box;
    }
    .handover-sheet dt {
      color:var(--green); font:700 18px/1.25 ui-monospace,monospace; letter-spacing:.05em; text-transform:uppercase;
    }
    .handover-sheet dd { margin:0; font-size:24px; line-height:1.18; }
    .handover-check {
      position:absolute; right:-23px; top:9px; display:none; width:31px; height:31px;
      color:var(--green);
    }
    .handover-desk[data-support="competence"] .handover-check { display:block; }
    .handover-ownership {
      min-height:43px; display:flex; align-items:center; padding:5px 9px;
      border-top:2px solid var(--green); box-sizing:border-box;
      color:var(--green); font-size:23px; font-weight:750; line-height:1.12;
    }
    .handover-layer { position:absolute; inset:0; }
    .handover-traces { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .handover-option { position:absolute; left:1090px; display:flex; align-items:center; gap:21px; }
    .handover-written { top:194px; }
    .handover-spoken { top:339px; }
    .handover-option svg { width:76px; height:76px; color:#edc888; }
    .handover-option strong, .handover-example strong {
      display:block; font:700 41px/1.08 Georgia,serif;
    }
    .handover-option p, .handover-example p:not(.handover-label) { margin-top:5px; font-size:26px; }
    .handover-example, .handover-request { position:absolute; }
    .handover-example { left:870px; top:253px; max-width:650px; }
    .handover-example .handover-label, .handover-request .handover-label { margin-bottom:12px; }
    .handover-request { left:140px; top:273px; }
    .handover-request blockquote { margin:0; font:700 42px/1.12 Georgia,serif; }
    .still .handover-sheet, .motion-off .handover-sheet { --cr-tween:none; }
    @media (prefers-reduced-motion: reduce) { .handover-sheet { --cr-tween:none; } }
    .handover-controls { display:flex; align-items:center; justify-content:space-between; gap:20px; }
    .handover-controls p { font:700 31px/1.15 Georgia,serif; }
    .handover-buttons { display:flex; gap:10px; }
    .handover-buttons button {
      cursor:pointer; padding:10px 19px; border:2px solid var(--green); border-radius:5px;
      color:var(--green); background:transparent; font:700 24px/1.15 system-ui,sans-serif;
    }
    .handover-buttons button[aria-pressed="true"] { color:var(--card); background:var(--green); }
    .handover-buttons button:focus-visible { outline:4px solid var(--rust); outline-offset:4px; }
  `,
  build({ h, s, stepper, sdtHead, sdtFoot }) {
    const supports = [
      ["Autonomy", "Choose how to give the handover", "Give the same details in a written note or a spoken update.", "Mina chooses how to pass it on."],
      ["Competence", "Make a good handover visible", "Use the checked clipboard as a worked example: what was tried, where to find the spare and what to do next.", "Mina can follow this checked example."],
      ["Relatedness", "Make the next shift a partner", "Mina asks Sam to take over. Sam thanks her and says what he’ll try next.", "Sam: “Thanks, Mina. I’ll try the spare before six.”"],
    ];
    const buttons = supports.map(([need]) => h("button", { type:"button", "aria-pressed":"false" }, need));
    const out = h("p", { role:"status" });
    const label = text => h("p", { class:"handover-label" }, text);
    const lines = (...paths) => s("svg", { class:"handover-traces", viewBox:"0 0 1700 530",
      "aria-hidden":"true", fill:"none", stroke:"#edc888", "stroke-width":5, "stroke-linecap":"round", "stroke-linejoin":"round",
    }, ...paths);
    const layer = (...children) => h("div", { class:"handover-layer", hidden:true }, ...children);
    const option = (kind, title, action, d) => h("div", { class:`handover-option handover-${kind}` },
      s("svg", { viewBox:"0 0 64 64", "aria-hidden":"true", fill:"none", stroke:"currentColor",
        "stroke-width":3, "stroke-linecap":"round", "stroke-linejoin":"round",
      }, s("path", { d })),
      h("div", {}, h("strong", {}, title), h("p", {}, action)));
    const check = () => s("svg", { class:"handover-check", viewBox:"0 0 40 40", "aria-hidden":"true",
      fill:"none", stroke:"currentColor", "stroke-width":4, "stroke-linecap":"round", "stroke-linejoin":"round",
    }, s("path", { d:"m7 20 9 9 17-19" }));
    const ownership = h("p", { class:"handover-ownership" });
    const sheet = h("article", { class:"handover-sheet", "aria-label":"Shift handover clipboard" },
      h("div", { class:"handover-clip", "aria-hidden":"true" }),
      h("p", { class:"sdt-label" }, "Shift handover · Room B · 17:45"),
      h("h3", {}, "Projector flickers"),
      h("dl", {}, [
        ["Already tried", "Reseated the cable; still flickers."],
        ["Spare cable", "Top drawer of the desk."],
        ["Next shift", "Swap it before the 18:00 session."],
      ].map(([field, detail]) => h("div", {}, h("dt", {}, field), h("dd", {}, detail, check())))),
      ownership);
    const layers = [
      layer(
        lines(
          s("path", { d:"M750 305H920Q962 305 962 263V256Q962 232 986 232H1055m-13-13 13 13-13 13" }),
          s("path", { d:"M920 305Q962 305 962 347V353Q962 377 986 377H1055m-13-13 13 13-13 13" })),
        option("written", "Written note", "Leave it in the shift log.", "M15 8H40L50 18V55H15ZM39 8V20H50M22 29H43M22 37H43M22 45H36"),
        option("spoken", "Spoken update", "Say it at shift change.", "M10 21Q10 14 17 14H47Q54 14 54 21V39Q54 46 47 46H28L17 54V46Q10 46 10 39ZM19 30H45M19 37H37")),
      layer(
        h("div", { class:"handover-example" }, label("Instead of “Projector broken”"),
          h("strong", {}, "Show exactly what belongs."),
          h("p", {}, "What you tried. Where to look. What to do next."))),
      layer(
        lines(
          s("path", { d:"M145 422H906", "stroke-dasharray":"9 15" }),
          s("path", { d:"m883 402 24 20-24 20" })),
        h("div", { class:"handover-request" }, label("Mina asks, Sam answers"),
          h("blockquote", {}, "“Sam, can you take it from here?”"))),
    ];
    const person = (shift, name) => h("div", { class:"handover-person" },
      h("span", {}, shift), h("strong", {}, name));
    const desk = h("div", { class:"handover-desk" },
      h("div", { class:"handover-roles" }, person("Outgoing shift", "Mina"), person("Incoming shift", "Sam")),
      sheet, ...layers);
    const el = h("section", { class:"slide sdt" },
      sdtHead(h, "The handover desk / Fictional", "Keep the task fixed. Change what helps.",
        "Room B still needs a usable handover. What can the team change?"),
      h("div", { class:"handover-comparison" },
        desk,
        h("div", { class:"handover-controls" }, out,
          h("div", { class:"handover-buttons", role:"group", "aria-label":"Support to compare" }, ...buttons))),
      sdtFoot(h, "Choose a support or press ← / → · Fictional example, not a measured result"));
    const read = ([need, heading, body]) => `${need}: ${heading}. ${body}`;
    const nav = stepper(supports.length-1, { el,
      describe:supports.slice(1).map(read),
      onStep(i) {
        const [need, heading, , owner] = supports[i];
        buttons.forEach((button, j) => button.setAttribute("aria-pressed", String(j === i)));
        layers.forEach((panel, j) => { panel.hidden = j !== i; });
        desk.dataset.support = need.toLowerCase();
        ownership.textContent = owner;
        out.textContent = heading;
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
      notes:"What: Follow the same Room B checklist. Mina can choose how to pass it on or use the checked example; Sam takes it and names his next action.\nWhy: Choice can support autonomy, a clear example can support competence, and a two-way handoff can support relatedness. The task itself does not change.\nWhen: Link back to reasons for acting, then use the next slide to distinguish this fictional example from measured associations.",
    };
  },
});
