window.CracktroDeck.slide({
  id:"reason-map",
  graph:{ soundtrack:false },
  scope:true,
  css:`
    .sdt-room-b-work { align-self:center; display:grid; gap:20px; }
    .sdt-room-b-desk { position:relative; height:432px; }
    .sdt-room-b-art { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .sdt-room-b-after:not(.is-shown), .sdt-room-b-before.is-replaced { visibility:hidden; }
    .sdt-reason-trace { stroke-dashoffset:1; }
    .sdt-reason-trace.is-drawn { stroke-dashoffset:0; animation: sdt-trace-reason .65s ease both paused; }
    @keyframes sdt-trace-reason { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }

    .sdt-room-b-log {
      position:absolute; top:22px; left:calc(50% - 263px); width:526px; box-sizing:border-box;
      padding:28px 34px 32px; border:2px solid var(--ink); background:var(--card);
      box-shadow:10px 12px 0 color-mix(in srgb,var(--ink) 15%,transparent);
    }
    .sdt-room-b-log::before {
      content:""; position:absolute; top:-11px; right:43px; width:84px; height:22px;
      border-radius:3px; background:var(--green); transform:rotate(-6deg);
    }
    .sdt .sdt-room-b-log h3 { font-size:104px; line-height:1; margin:5px 0 15px; }
    .sdt-room-b-entry { border-top:2px solid var(--rule); padding:14px 0 1px; }
    .sdt-room-b-entry + .sdt-room-b-entry { margin-top:12px; }
    .sdt .sdt-room-b-entry .sdt-label { color:var(--muted); font-size:19px; }
    .sdt-room-b-entry strong { display:block; font:700 45px/1.1 Georgia,serif; }

    .sdt-room-b-quote { position:absolute; top:343px; margin:0; width:555px; }
    .sdt-room-b-quote:first-of-type { left:27px; --example-ink:var(--rust); }
    .sdt-room-b-quote:last-of-type { right:6px; --example-ink:var(--green); }
    .sdt .sdt-room-b-quote .sdt-label { color:var(--example-ink); }
    .sdt-room-b-quote blockquote {
      margin:3px 0 0; font:700 38px/1.06 Georgia,serif; letter-spacing:-.025em;
    }
    .sdt-room-b-key { display:grid; grid-template-columns:295px 1fr 355px; background:var(--card); }
    .sdt-room-b-key section { padding:17px 24px; }
    .sdt-room-b-key section + section { border-left:2px solid var(--paper); }
    .sdt-room-b-key .sdt-label { margin-bottom:8px; }
    .sdt-room-b-key ul { list-style:none; margin:0; padding:0; }
    .sdt-room-b-key li { font-size:25px; line-height:1.35; padding-left:13px; border-left:4px solid transparent; }
    .sdt-room-b-key li strong { font-size:27px; }
    .sdt .sdt-room-b-key li :is(p,span) { color:var(--muted); }
    .sdt-room-b-key li[aria-current="step"] { border-color:var(--muted); }
    .sdt-room-b-key li.is-result { border-color:var(--rust); background:var(--warm); }
    .sdt-room-b-key li.is-task { border-color:var(--green); background:var(--soft); }
    .sdt-room-b-extrinsic li { display:grid; grid-template-columns:160px 1fr; gap:14px; align-items:baseline; }
  `,
  build({ hbib, h, s, preview, stepper, sdtHead, sdtFoot }) {
    const cases = [
      ["Non-regulation", "I don’t see what the log will accomplish.",
        "Amotivation: there is little intent to do the task."],
      ["External", "Outside pressure, like avoiding a warning.",
        "I fill in the log to avoid a warning. A demand, reward, or penalty supplies the reason."],
      ["Introjected", "Inner pressure, like feeling guilty.",
        "I’d feel like a bad teammate if I skipped it. Guilt comes from within but can still feel controlling."],
      ["Identified", "The result matters to me.",
        "It helps the next shift. They can find the spare cable, even if writing the log isn’t fun for me."],
      ["Integrated", "The purpose fits my wider values.",
        "A reliable handover is part of how I work. It fits my wider values but still serves a separate outcome."],
      ["Intrinsic", "I enjoy doing the task itself.",
        "Both reasons are visible: caring that the next shift can find the spare cable is identified; enjoying sorting the notes is intrinsic."],
    ];
    const valued = 3;
    const enjoyed = 5;
    const label = text => h("p", { class:"sdt-label" }, text);
    const log = h("article", { class:"sdt-room-b-log", "aria-label":"The fictional shift handover log" },
      label("Shift handover log / 17:45"),
      h("h3", {}, "Room B"),
      h("div", { class:"sdt-room-b-entry" }, label("Fault"), h("strong", {}, "Projector flickers")),
      h("div", { class:"sdt-room-b-entry" }, label("For the next shift"), h("p", {}, "Spare cable in top drawer.")));
    const quote = (action, text) => h("figure", { class:"sdt-room-b-quote" },
      h("figcaption", {}, label(action)), h("blockquote", {}, `“${text}”`));
    const resultQuote = quote("Next shift finds the cable", "It helps the next shift");
    const taskQuote = quote("Turning scraps into a clear log", "I enjoy untangling the notes");

    const ink = "var(--ink)";
    const rule = "var(--rule)";
    const green = "var(--green)";
    const rust = "var(--rust)";
    const paper = "var(--card)";
    const warm = "var(--warm)";
    const soft = "var(--soft)";
    const path = (d, fill, stroke, width = 3, attrs = {}) =>
      s("path", { d, fill, stroke, "stroke-width":width, ...attrs });
    const trace = (d, stroke) => path(d, "none", stroke, 8, {
      class:"sdt-reason-trace", pathLength:1, "stroke-dasharray":"1 1",
    });
    const cable = trace("M269 103C322 123 387 104 407 139C433 186 294 205 273 169C254 136 341 137 378 164C400 181 401 209 354 221L338 223", ink);
    const check = trace("M231 117l14 14 29-34", green);
    const drawerBefore = s("g", { class:"sdt-room-b-before", transform:"translate(28 14)" },
      path("M58 179H429V267H58Z", paper, rule),
      path("M71 192H416V254H71Z M220 210H271V226H220Z", "none", rule));
    const drawerAfter = s("g", { class:"sdt-room-b-after", transform:"translate(28 14)" },
      path("M63 176H389L465 246H150Z", rust, rust),
      path("M83 183H380L433 231H158Z", warm, rust),
      path("M63 176L150 246V300L63 227Z", warm, rust),
      path("M150 246H465V300H150Z", warm, rust),
      path("M264 263H351V277H264Z", rust, rust),
      cable,
      path("M336 215l-28 3 2 14 28-3Z M310 220l-11 1 1 9 10-1Z", ink, ink),
      path("M15 48L48 7 145 47 108 99Z", rust, rust),
      path("M108 94l28-43 34 8q18 4 38 14l45 11q12 4 11 13-1 9-13 8l-42-9 37 19q8 6 4 14-4 7-14 3l-34-14 22 17q8 7 2 14-5 5-13 1l-28-19 10 15q5 9-1 13-7 4-14-4l-31-32Z",
        warm, ink),
      path("M252 92l25 9-5 13-25-10Z M273 103l12 5-3 8-12-5Z", ink, ink));
    const scrap = (transform, fill) => s("g", { transform },
      path("M0 0H142V95L115 92 90 98 68 94 48 98 20 93 0 97Z", fill, rule),
      path("M20 24q16-10 34-1l38-1 M20 44l42-3 57 2 M20 64l28-2 26 1", "none", rule, 3));
    const notesBefore = s("g", { class:"sdt-room-b-before", transform:"translate(1154 18)" },
      scrap("translate(72 126) rotate(-17)", paper),
      scrap("translate(254 92) rotate(13)", soft),
      scrap("translate(208 188) rotate(-8)", paper),
      path("M369 239l115-60 12 11-115 62-24 3Z", soft, rule));
    const notesAfter = s("g", { class:"sdt-room-b-after", transform:"translate(1154 18)" },
      scrap("translate(65 159) rotate(-15)", paper),
      scrap("translate(133 191) rotate(7)", soft),
      path("M200 45L422 55 406 282 191 274Z", soft, green),
      path("M209 33H415V263H209Z", paper, green),
      path("M232 66h123", "none", green, 7),
      path("M285 117h96 M285 166h96 M285 215h69 M235 153h22v22h-22Z M235 202h22v22h-22Z",
        "none", rule, 4),
      check,
      path("M89 315l-32-37 58-43 32 41Z", green, green),
      path("M116 241l29-21 23-19 39-12q12-4 15 4 2 7-8 12l-27 12 39-6q10-2 12 7 1 8-9 10l-38 7 25 1q10 0 10 8 0 7-10 8l-43 5-30 20Z",
        warm, ink),
      path("M480 5l49 49-64 61-39-45Z", green, green),
      path("M278 105l131-55 7 16-132 55-21 1Z", green, ink),
      path("M459 109l-48 18-51-7q-10-2-9-10 1-8 12-8l30 1-46-17q-10-4-7-13 3-8 15-6l39 10-31-18q-8-4-4-12 5-7 15-4l32 12 26 3Z",
        warm, ink));
    const art = s("svg", {
      class:"sdt-room-b-art", viewBox:"0 0 1700 432", "aria-hidden":"true",
      "stroke-linecap":"round", "stroke-linejoin":"round",
    },
      path("M31 60H1669L1698 219H2Z", "var(--soft)", rule, 2),
      path("M2 219H1698V241H2Z", "var(--soft)", rule, 2),
      path("M32 89H455 M1224 89H1671 M12 191H345 M1390 191H1682", "none", rule, 2, { opacity:.5 }),
      drawerBefore, drawerAfter, notesBefore, notesAfter);

    const details = cases.map(([, detail], i) => h(i === 0 || i === enjoyed ? "p" : "span", {}, detail));
    const rows = cases.map(([name], i) => h("li", { "data-reason":name },
      h("strong", {}, name), details[i]));
    const group = (name, start, end, className = "") => h("section", { class:className, "aria-label":name },
      label(name), h("ul", {}, rows.slice(start, end)));
    const head = sdtHead(h, "One log / Illustrative example", "You can value the handover without enjoying it",
      "Two people write the same note. What matters to each?");
    head.querySelector("h2").style.fontSize = "70px";
    const el = h("section", { class:"slide sdt" }, head,
      h("div", { class:"sdt-room-b-work" },
        preview(h("div", { class:"sdt-room-b-desk" }, art, log, resultQuote, taskQuote), "visual"),
        h("div", { class:"sdt-room-b-key" },
          group("Amotivation", 0, 1),
          group("Extrinsic · for a separate result", 1, 5, "sdt-room-b-extrinsic"),
          group("Intrinsic", 5, 6))),
      sdtFoot(h, ["Not a ruler or a ladder · Original interpretation of ", hbib("ryan-deci-2000", "Ryan & Deci (2000)"), ", Fig. 1, p. 72"]));
    return {
      group:"reasons", el,
      ...stepper(cases.length-1, { el,
        describe:step => `${cases[step][0]}: ${cases[step][2]}`,
        onStep(i) {
          for (const [step, before, after, stroke, caption] of [
            [valued, drawerBefore, drawerAfter, cable, resultQuote],
            [enjoyed, notesBefore, notesAfter, check, taskQuote],
          ]) {
            const shown = i >= step;
            before.classList.toggle("is-replaced", shown);
            after.classList.toggle("is-shown", shown);
            stroke.classList.toggle("is-drawn", shown);
            caption.hidden = !shown;
          }
          rows.forEach((row, j) => {
            if (i === j) row.setAttribute("aria-current", "step");
            else row.removeAttribute("aria-current");
            details[j].hidden = i < j;
          });
          rows[valued].classList.toggle("is-result", i >= valued);
          rows[enjoyed].classList.toggle("is-task", i >= enjoyed);
        },
      }),
      notes:"What: Two people write the same fictional Room B log. When the drawer opens, a hand lifts the spare cable: that’s the result the first writer values (Identified). On the same desk, hands sort scraps and check off a line: that’s the work the second writer enjoys (Intrinsic).\nWhy: Pressure needn’t come from outside. Even when a purpose fits your broader values, valuing the outcome isn’t the same as enjoying the task.\nWhen: These six kinds of reasons describe reasons, not people. This is an original interpretation of Fig. 1, p. 72. The order is conceptual; nothing is measured or required in sequence.",
    };
  },
});
