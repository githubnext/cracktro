window.CracktroDeck.slide({
  id:"evidence",
  scope:true,
  css:`
    .ev-head { align-content:start; }
    .ev-head h2 { font-size:59px; text-wrap:balance; }
    .ev-table {
      display:grid; grid-template-columns:960px 676px; gap:64px;
      align-items:start; align-content:center;
    }
    .ev-object { min-width:0; }
    .ev-book-object { margin-top:42px; }
    .ev-art { position:relative; height:465px; color:#272d29; }
    .ev-art > svg { position:absolute; inset:0; width:100%; height:100%; }
    .ev-type {
      font:700 22px/1.2 ui-monospace,monospace; letter-spacing:.075em; text-transform:uppercase;
    }
    .ev-task { position:absolute; top:64px; left:115px; color:#204b3c; }
    .ev-task h3 { margin-top:6px; font-size:51px; line-height:1.04; }
    .ev-lanes { overflow:hidden; position:absolute; inset:182px 10px 24px 73px; }
    .ev-strip {
      box-sizing:border-box; position:absolute; left:0; display:grid; align-content:center;
      gap:3px; padding:0 115px 0 34px;
      transform:translateX(calc(-100% + var(--pull)));
      transition:transform .65s cubic-bezier(.22,.7,.25,1);
    }
    .ev-strip p:first-child { font:700 35px/1.12 Georgia,serif; }
    .ev-strip p + p { font:500 27px/1.15 system-ui,sans-serif; }
    .ev-strip-support {
      --pull:57px; top:13px; width:865px; height:112px;
      border-block:2px solid #688274; border-radius:0 56px 56px 0;
      color:#183e31; background:#e2edda;
      box-shadow:0 7px 0 #314a3c20;
    }
    .ev-strip-support::after {
      content:""; position:absolute; right:22px; top:calc(50% - 13px);
      width:22px; height:22px; border:2px solid #315f4d; border-radius:50%;
      background:#c5d5ba; box-shadow:inset 2px 3px 0 #2348393b;
    }
    .ev-strip-control {
      --pull:48px; top:150px; width:611px; height:76px;
      color:#6f2d23; border-block:2px solid #a17260;
      background:repeating-linear-gradient(90deg,#8e4839 0 4px,transparent 4px 11px) right 18px center/27px 28px no-repeat,#f1d8ca;
      clip-path:polygon(0 0,97% 0,100% 20%,100% 80%,97% 100%,0 100%);
      transition-delay:.07s;
    }
    .ev-strip[aria-hidden="false"] { transform:translateX(0); }
    .ev-book-title { position:absolute; left:52px; top:70px; color:#204b3c; font-size:30px; }
    .ev-legend {
      position:absolute; left:394px; top:66px; display:grid; gap:7px;
      color:#324c41; font:600 24px/1.15 system-ui,sans-serif;
    }
    .ev-legend p { display:flex; align-items:center; gap:12px; }
    .ev-rows {
      position:absolute; inset:147px 51px 70px 53px; display:grid; grid-auto-flow:column;
      grid-template:repeat(2,1fr) / repeat(2,1fr); column-gap:90px;
    }
    .ev-day { display:flex; align-items:center; justify-content:space-between; color:#385348; }
    .ev-pair { position:relative; display:grid; grid-template-columns:1fr 1fr; place-items:center; width:137px; height:60px; }
    .ev-slip {
      display:grid; place-items:center; width:41px; height:33px; border-radius:2px;
      background:#f7ecd9; box-shadow:0 2px 0 #9c81615c; transform:rotate(-5deg);
    }
    .ev-slip + .ev-slip { background:#e4ebd8; transform:rotate(5deg); }
    .ev-mark { display:block; box-sizing:border-box; width:17px; height:17px; flex:none; }
    .ev-need { border:3px solid #903d2d; border-radius:50%; }
    .ev-well { background:#204b3c; clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%); }
    .ev-flap {
      position:absolute; inset:6px 50% 6px 2px; pointer-events:none; box-sizing:border-box;
      border:2px solid #446d5b; border-left-width:8px; border-right:0; border-radius:13px 0 0 13px;
      transform:translateX(-11px) rotate(13deg); transform-origin:left center;
      transition:transform .5s ease;
    }
    .ev-flap + .ev-flap {
      inset:6px 2px 6px 50%; border-left:0; border-right:8px solid #446d5b; border-radius:0 13px 13px 0;
      transform:translateX(11px) rotate(-13deg); transform-origin:right center;
    }
    .ev-book[data-paired="true"] .ev-flap { transform:none; }
    .ev-result { display:grid; gap:6px; opacity:1; transition:opacity .25s ease; }
    .ev-result[aria-hidden="true"] { opacity:0; }
    .ev-jig-result { margin:13px 30px 0 73px; }
    .ev-book-result { margin:10px 26px 0 40px; }
    .ev-result p:first-child { font:700 34px/1.13 Georgia,serif; }
    .ev-result p + p { font-size:26px; line-height:1.22; color:var(--muted); }
  `,
  build({ h, s, stepper, sdtFoot, sdtReveal }) {
    const art = (width, ...parts) => s("svg", { viewBox:`0 0 ${width} 465`, "aria-hidden":"true" }, ...parts);
    const shape = (d, fill, stroke = "none", width = 1) =>
      s("path", { d, fill, stroke, "stroke-width":width });
    const jigPrint = art(960,
      shape("M28 52 885 31 916 407 879 441 43 454 20 427Z", "#624c3726"),
      shape("M14 40 872 15 901 392 861 428 32 442 12 417Z", "#c5ae89", "#8d795c", 2),
      shape("M15 31 871 13 894 383 861 418 34 431 12 407Z", "#f7edd6", "#9d8b6d", 2),
      shape("M866 383 894 383 861 418Z", "#ddcaa6", "#aa9471", 1.5),
      shape("M95 50H835V170H95Z", "#fff8e9", "#9d8b6d", 1.5),
      shape("M86 63H72V50 M847 63V50H861 M86 158H72V171 M847 158V171H861", "none", "#577569", 2),
      shape("M76 250H862 M76 369H848", "none", "#d4c3a3", 42),
      shape("M88 250H852 M88 369H838", "none", "#ad9470", 2),
      shape("M843 228V272 M809 228V272 M775 228V272 M741 228V272 M707 228V272 M673 228V272 M639 228V272 M605 228V272 M571 228V272 M843 346V392 M809 346V392 M775 346V392 M741 346V392 M707 346V392 M673 346V392 M639 346V392 M605 346V392 M571 346V392",
        "none", "#baa481"),
      shape("M20 183H74V417L36 419 22 401Z", "#dfcda9", "#a38b67", 2),
      shape("M68 195V305 M68 332V409", "none", "#694f39", 6),
      ...[206, 396].map(cy => s("circle", { cx:44, cy, r:7, fill:"#a0845e", stroke:"#806341", "stroke-width":2 })));
    const support = h("div", { class:"ev-strip ev-strip-support", "aria-hidden":"true" },
      h("p", {}, "Supportive setting"),
      h("p", {}, "Meaningful reason · Support for choice and connection"));
    const control = h("div", { class:"ev-strip ev-strip-control", "aria-hidden":"true" },
      h("p", {}, "Controlling settings"));
    const jig = h("div", { class:"ev-art" }, jigPrint,
      h("div", { class:"ev-task" },
        h("p", { class:"ev-type" }, "Experiment jig"),
        h("h3", {}, "Same uninteresting task")),
      h("div", { class:"ev-lanes" }, support, control));

    const bookPrint = art(676,
      shape("M24 64Q175 34 336 71Q500 32 659 56L668 418Q514 402 357 440Q201 415 26 449Z", "#162d2636"),
      shape("M12 43Q188 15 334 52Q524 12 659 40L669 413Q507 394 351 427Q179 409 16 437Z", "#284a3d", "#19352c", 3),
      shape("M22 44Q176 26 334 50Q490 14 649 40L656 399Q491 385 348 418Q180 397 25 422Z", "#c9b894", "#7d6a53", 2),
      shape("M25 42Q174 25 334 50Q494 17 648 40L652 391Q498 373 348 411Q191 389 29 413Z", "#ead8b8", "#a18a69", 2),
      shape("M30 33Q191 9 334 50L346 404Q193 373 35 399Z", "#fbf3e0", "#af9b77", 2),
      shape("M334 50Q485 7 644 31L647 381Q501 361 346 404Z", "#fff9e9", "#af9b77", 2),
      shape("M326 47 334 50 346 404 336 402Z", "#e7d5b3"),
      shape("M335 62Q343 213 345 394", "none", "#b8a483", 2),
      shape("M51 137Q175 119 306 140 M374 143Q493 119 623 126", "none", "#a39d84", 2),
      shape("M50 242Q176 226 310 248 M52 361Q177 345 313 366 M376 246Q499 222 626 235 M380 365Q499 341 628 352", "none", "#cec4a9", 1.5),
      shape("M52 255Q176 239 310 261 M54 374Q177 358 313 379 M377 258Q499 234 626 247 M381 377Q499 353 628 364", "none", "#dfd4ba", 1.5),
      shape("M348 403 353 424 370 451 379 433 398 435 376 398Z", "#9d5140", "#743b2d", 1.5));
    const mark = kind => h("span", { class:`ev-mark ev-${kind}`, "aria-hidden":"true" });
    const day = label => h("div", { class:"ev-day" }, h("p", { class:"ev-type" }, label),
      h("div", { class:"ev-pair", role:"img", "aria-label":"Both reports for this day" },
        h("span", { class:"ev-slip" }, mark("need")), h("span", { class:"ev-slip" }, mark("well")),
        h("span", { class:"ev-flap" }), h("span", { class:"ev-flap" })));
    const book = h("div", { class:"ev-art ev-book", "data-paired":"false" }, bookPrint,
      h("h3", { class:"ev-book-title" }, "One person’s diary"),
      h("div", { class:"ev-legend" },
        h("p", {}, mark("need"), "Needs met"),
        h("p", {}, mark("well"), "Well-being")),
      h("div", { class:"ev-rows" }, ...["Mon", "Tue", "Wed", "Thu"].map(day)));

    const result = (place, finding, limit) => h("div", { class:`ev-result ev-${place}-result`, "aria-hidden":"true" },
      h("p", {}, finding), h("p", {}, limit));
    const lab = result("jig", "People took on the task’s purpose more in the supportive setting.",
      "Can’t isolate one support or tell if the effect lasted.");
    const diary = result("book", "On days their own needs were better met, people tended to report better well-being.",
      "No intervention was tested.");
    const el = h("section", { class:"slide sdt" },
      h("header", { class:"ev-head" },
        h("p", { class:"sdt-kicker" }, "Two kinds of evidence · Schematic artwork"),
        h("h2", {}, "The experiment tested a change. The diary showed a link.")),
      h("div", { class:"ev-table" },
        h("div", { class:"ev-object" }, jig, lab),
        h("div", { class:"ev-object ev-book-object" }, book, diary)),
      sdtFoot(h, "Ryan & Deci (2000) · Lab p. 74 / Diary pp. 75–76 · Schematic, not data"));
    return {
      group:"context", el,
      ...stepper(2, {
        el,
        onStep(i) {
          for (const piece of [support, control, lab]) sdtReveal(piece, i >= 1);
          book.dataset.paired = String(i >= 2);
          sdtReveal(diary, i >= 2);
        },
        describe:[
          "A meaningful rationale, with support for autonomy and relatedness, helped people take on the purpose of the same uninteresting task. There was less overall internalization in controlling settings. The comparison does not isolate a single support or show a lasting effect.",
          "The diary clasps group each day’s two reports. The same person tended to report better well-being on days when their needs were better met. This links experiences without testing an intervention.",
        ],
      }),
      notes:"What: Two schematic instruction strips slide out of one experiment sheet. In the daily diary, tabs close around the two reports belonging to each day. There are no scores or trend lines.\nWhy: The experiment compared supportive and controlling settings. It tested whether changing the setting would help people take on the purpose of an uninteresting task. The diary studies instead asked whether well-being and needs being met went together in the same person’s day-to-day reports.\nWhen: Ask what could make a day better on both counts, and what you would have to change to test whether that explanation is right.",
    };
  },
});
