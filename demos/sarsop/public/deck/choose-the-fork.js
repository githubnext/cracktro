window.CracktroDeck.slide({
  id: "choose-the-fork",
  scope: true,
  css: `
    .fork-art { display:grid; grid-template-rows:432px 80px; gap:16px; }
    .fork-art svg { display:block; width:100%; height:100%; }
    .fork-art text { font:700 30px var(--sans); fill:var(--ink); }
    .fork-art .fork-label { font:600 23px var(--mono); letter-spacing:.04em; }
    .fork-art .fork-path { fill:none; stroke-width:12; stroke-linecap:round; }
    .fork-art .fork-retain { stroke:var(--blue); }
    .fork-art .fork-candidate { stroke:var(--amber); --cr-tween:opacity .52s, stroke-dashoffset .52s;
      stroke-dasharray:24 15; stroke-dashoffset:0; }
    .fork-art .fork-cross { stroke:var(--amber); stroke-width:8; opacity:0;
      --cr-tween:opacity .52s; }
    .fork-art[data-step="1"] .fork-candidate { opacity:.22; stroke-dashoffset:38; }
    .fork-art[data-step="1"] .fork-cross { opacity:1; }
    .fork-controls { display:flex; align-items:center; gap:14px; }
    .fork-controls output { padding-left:13px; font-size:27px; font-weight:700; }
    .fork-controls button[aria-pressed="true"] { background:#e4edf6; color:var(--ink); }
  `,
  build: ({ h, hbib, stepper, frame, mathButton }) => {
    const svg = (name, attrs, text) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", name);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (text) el.textContent = text;
      return el;
    };
    const figure = svg("svg", { viewBox: "0 0 1632 432", role: "img" });
    figure.append(
      svg("rect", { x: 1, y: 1, width: 1630, height: 430, rx: 24, fill: "#eaf0f4", stroke: "#bfcbd1", "stroke-width": 2 }),
      svg("path", { d: "M238 216 C505 -7 962 18 1240 216", class: "fork-path fork-retain" }),
      svg("path", { d: "M238 216 C505 430 962 428 1240 216", class: "fork-path fork-candidate" }),
      svg("path", { d: "M738 341l28 28m0 -28l-28 28", class: "fork-cross", "stroke-linecap": "round" }),
      svg("circle", { cx: 238, cy: 216, r: 19, fill: "#14283e", stroke: "#f9f7f1", "stroke-width": 6 }),
      svg("circle", { cx: 1240, cy: 216, r: 23, fill: "#174998", stroke: "#f9f7f1", "stroke-width": 6 }),
      svg("text", { x: 200, y: 211, "text-anchor": "end" }, "Current belief"),
      svg("text", { x: 1281, y: 211 }, "Shared belief"),
      svg("text", { x: 750, y: 37, "text-anchor": "middle", class: "fork-label" }, "A · LOWER BOUND 9"),
      svg("text", { x: 750, y: 409, "text-anchor": "middle", class: "fork-label" }, "B · UPPER BOUND 8"),
    );
    const result = h("output", { "aria-live": "polite" });
    const keep = h("button", { type: "button", "aria-pressed": "false" }, "Keep both");
    const cut = h("button", { type: "button", "aria-pressed": "false" }, "Cut B");
    const clear = h("button", { type: "button" }, "Reset");
    const art = h("div", { class: "fork-art" }, figure, h("div", { class: "fork-controls" }, keep, cut, clear, result));
    const el = frame("08 / Your decision", "Which route would you cut?",
      "A and B can reach the same belief. A guarantees 9; B cannot beat 8.", art,
      [mathButton("Why B can go", [
        { text: "B cannot be optimal at this belief. Its best possible value is below A's guaranteed value.", math: "8 < 9" },
        { text: "The comparison uses valid action bounds evaluated at the same belief. Equality would not rule out a tie.", math: "U(b,B) < L(b,A)" },
        { text: "The shared belief stays reachable over A. These are invented values to test the rule, not a SARSOP run. RSS 2008, §III-D, PDF page 5." },
      ]), h("span", {}, "Synthetic example · not a solver run"), hbib("sarsop-2008", "Pruning rule")]);
    const step = stepper(1, {
      el,
      onStep(i) {
        art.dataset.step = String(i);
        keep.setAttribute("aria-pressed", "false");
        cut.setAttribute("aria-pressed", String(i === 1));
        figure.setAttribute("aria-label", i
          ? "B is cut; A still reaches the shared belief."
          : "Two routes from the same current belief meet at one shared belief. A's lower bound is 9; B's upper bound is 8.");
        result.textContent = i ? "Cut B. A still reaches the shared belief." : "Choose what you can discard.";
      },
    });
    keep.addEventListener("click", () => {
      step.reset();
      keep.setAttribute("aria-pressed", "true");
      result.textContent = "You can keep searching, but B cannot win: 8 is below 9.";
    });
    cut.addEventListener("click", () => step.onNext());
    clear.addEventListener("click", () => step.reset());
    return { el, group: "finale", ...step };
  },
});
