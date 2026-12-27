window.CracktroDeck.slide({
  id: "trace-the-wait",
  scope: true,
  css: `
    .wait-board { display:grid; grid-template-rows:476px auto auto; gap:14px; height:100%; }
    .wait-trace { width:100%; height:100%; display:block; }
    .wait-pick { display:flex; align-items:center; gap:14px; font-size:27px; color:var(--muted); }
    .wait-pick button { min-height:52px; padding:6px 18px; font-size:26px; border-color:var(--rule); }
    .wait-pick button[aria-pressed=true] { border-color:var(--teal); }
    .wait-answer { font-size:28px; color:var(--muted); }
    .wait-answer strong { color:var(--ink); }
    .wait-trace .grow { transform-box:fill-box; --cr-tween:transform .9s cubic-bezier(.3,.7,.3,1), opacity .4s; }
    .wait-trace .rise { transform-origin:50% 100%; }
    .wait-trace .span { transform-origin:0 50%; }
    .wait-trace .sweep { --cr-tween:transform 1.3s linear, opacity .3s; }
    .wait-trace .fade { --cr-tween:opacity .6s ease-out; }
  `,
  build({ frame, h, s, hbib, chart, labels, button, preview, stepper }) {
    const text = labels(690, 30);
    const line = (d, stroke, width, attrs = {}) => s("path", { d, fill:"none", stroke, "stroke-width":width, ...attrs });
    const mark = (tag, attrs, ...kids) => s(tag, { "data-cr-chart-mark":"", ...attrs }, ...kids);
    const x0 = 420, x1 = 1620;

    const capture = color => ({ fill:color, "fill-opacity":.16, stroke:color, "stroke-width":5, "stroke-dasharray":"14 9" });
    const queue = mark("path", { class:"grow rise cr-motion", ...capture("var(--teal)"),
      d:"M760 286C850 286 890 196 980 196C1070 196 1110 286 1180 286Z" });
    const dependency = mark("rect", { class:"grow span cr-motion", x:960, y:334, width:400, height:34, rx:6, ...capture("var(--amber)") });
    const overlap = mark("g", { class:"fade cr-motion" },
      s("rect", { x:960, y:176, width:220, height:206, fill:"var(--ink)", "fill-opacity":.12 }),
      line("M960 176V382M1180 176V382", "var(--ink)", 2, { "stroke-dasharray":"6 7" }),
      text(1070, 168, "Possible overlap", 26, "var(--ink)", "middle"));
    const cursor = mark("g", { class:"sweep cr-motion" },
      line(`M${x0} 92V412`, "var(--muted)", 3, { "stroke-dasharray":"4 6" }),
      s("circle", { cx:x0, cy:412, r:9, fill:"var(--ink)" }));
    const queueGap = text(780, 262, "", 26, "var(--muted)");
    const depGap = text(780, 360, "", 26, "var(--muted)");

    const art = chart(1664, 476, { class:"wait-trace" },
      s("rect", { x:0, y:2, width:640, height:46, rx:8, fill:"none", stroke:"var(--ink)", "stroke-width":3 }),
      text(320, 34, "Reported: discards on core & agg. links averaging < 30%", 22, "var(--ink)", "middle"),
      line("M884 26H944", "var(--ink)", 4),
      text(956, 34, "reported (Fig. 12)", 22, "var(--muted)"),
      line("M1172 26H1232", "var(--teal)", 5, { "stroke-dasharray":"14 9" }),
      text(1664, 34, "you would capture · SYNTHETIC shape", 22, "var(--muted)", "end"),
      text(0, 128, "Slow request", 30),
      line(`M${x0} 118H760M1360 118H${x1 - 20}`, "var(--ink)", 5),
      line("M760 118H1360", "var(--ink)", 11, { "stroke-dasharray":"20 12" }),
      s("circle", { cx:x0, cy:118, r:9, fill:"var(--ink)" }),
      line(`M${x1 - 24} 104L${x1} 118L${x1 - 24} 132`, "var(--ink)", 5),
      line("M0 196V232H24M48 232H72V196", "var(--teal)", 6),
      s("rect", { x:28, y:214, width:16, height:12, fill:"var(--teal)" }),
      text(84, 226, "Egress-queue depth", 30, "var(--teal)"),
      line(`M${x0} 286H${x1}`, "var(--rule)", 3),
      text(0, 360, "Dependency span", 30, "var(--amber)"),
      line(`M${x0} 351H${x1}`, "var(--rule)", 3),
      line(`M${x0} 412H${x1}`, "var(--ink)", 3),
      ...Array.from({ length:11 }, (_, i) => line(`M${x0 + i * 120} 404V420`, "var(--ink)", 3)),
      text(0, 420, "Request clock", 30),
      overlap, queue, dependency, queueGap, depGap, cursor);

    const choices = ["Dashboard rollup", "Switch counters", "Request + queue + dependency"];
    const verdicts = [
      ["Averages hide this request.", "No row lands on the request clock."],
      ["Only one side is visible.", "Discard counts carry no request time; the dependency is unchecked."],
      ["Next: correlate queue, request and dependency timing on one clock.", "Timing is a clue, not proof of cause."],
    ];
    const gaps = [["not on this clock", "not captured"], ["counts, no request time", "not captured"]];
    const heading = h("strong");
    const detail = h("span", { class:"wait-detail" });
    const answer = h("p", { class:"wait-answer", "aria-live":"polite" }, heading, " ", detail);
    const buttons = choices.map((label, index) => button(label, () => show(index)));
    function show(index) {
      const aligned = index === 2;
      buttons.forEach((control, i) => control.setAttribute("aria-pressed", String(i === index)));
      queue.style.transform = aligned ? "scaleY(1)" : "scaleY(0)";
      dependency.style.transform = aligned ? "scaleX(1)" : "scaleX(0)";
      overlap.style.opacity = aligned ? "1" : "0";
      cursor.style.transform = aligned ? `translateX(${x1 - x0}px)` : "translateX(0px)";
      cursor.style.opacity = aligned ? "0" : "1";
      [queueGap.textContent, depGap.textContent] = aligned ? ["", ""] : gaps[index] ?? ["?", "?"];
      [heading.textContent, detail.textContent] = verdicts[index] ??
        ["Which rows would you ask for?", ""];
      art.setAttribute("aria-label", aligned
        ? "Synthetic request clock: dashed shapes show the egress-queue depth and dependency span you would capture; they could overlap during the slow stretch."
        : "Synthetic slow request on a clock, with empty rows for output-queue depth and the dependency span.");
    }

    preview(art, "visual");
    const el = frame("Finale / Diagnose the slow request", "Keep both suspects on the clock",
      "Quiet averages did not rule out discards in the study.",
      h("div", { class:"wait-board" }, art, h("div", { class:"wait-pick" }, ...buttons), answer),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz"), " · section 6.3.2, Fig. 12"));
    return {
      el, group:"finale", stepNav:true,
      notes:"What: Fill a synthetic slow request's clock with output-queue depth and the dependency span.\nWhy: The study found discards on links with low average use, but cannot say which wait slowed this request.\nWhen: Pause for a pick, then let the queue rise and drain beside the dependency span; both can contribute.",
      ...stepper(1, { el, onStep: step => show(step ? 2 : -1),
        describe:["Queue depth rises and drains beside the dependency span on one request clock; the overlap is a clue, not proof."] }),
    };
  },
});
