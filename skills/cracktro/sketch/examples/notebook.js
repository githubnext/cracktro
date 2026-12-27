// Illustrative delay model: three capped growth indices, not a botanical forecast.
CracktroDeck.slide({
  id: "notebook", scope: true,
  css: `
    .folio { position:absolute; inset:0; color:#163e37; font:38px/1.32 Georgia,serif;
      background:linear-gradient(90deg,transparent 102px,#b54b393d 102px 105px,transparent 105px),
        repeating-linear-gradient(transparent 0 49px,#436b6b1c 49px 50px),#fbf5e5 }
    .field { position:absolute; top:112px; left:161px; width:630px }
    .field small { display:block; color:#913d22; font:bold 24px/1.4 ui-monospace,monospace; letter-spacing:.09em }
    .field h1 { font:normal 121px/.98 Georgia,serif; letter-spacing:-.045em; margin:36px 0 47px }
    .field em { color:#913d22 }
    .field p { margin:0 0 45px }
    .day { display:flex; align-items:baseline; justify-content:space-between; font-size:32px }
    .day b { color:#913d22; font:italic 48px Georgia,serif }
    .field input { display:block; width:100%; margin:6px 0 27px; height:48px; cursor:pointer; accent-color:#913d22 }
    .field input:focus-visible { outline:4px solid #163e37; outline-offset:6px }
    .observations { display:flex; justify-content:space-between; font-size:32px; border-top:2px solid #163e37; padding-top:15px }
    .observations strong { display:block; font:48px/1.3 Georgia,serif; font-variant-numeric:tabular-nums }
    .observations span:last-child { color:#913d22 }
    .specimen { position:absolute; width:1040px; height:960px; top:54px; right:66px;
      background:radial-gradient(ellipse at 50% 44%,#ebba4a18 0 48%,transparent 48.2%) }
    .notice { font-size:29px; margin-top:18px }
    .visually-hidden { position:absolute; height:1px; width:1px; overflow:hidden; clip-path:inset(50%) }
  `,
  build({ h, s, rangeInput }) {
    const days = 11, replaySeconds = 3.6;
    const sprig = CracktroSim.dynamics({
      interval: 1, historyLimit: days + 1,
      stocks: ["stem", "branches", "bloom"].map(name => ({ name, initial: 0, capacity: 100 })),
      flows: [
        { name: "rise", to: "stem", rate: { value: 25 } },
        { name: "fork", to: "branches", rate: { op: "mul", args: [{ ref: "stem", lag: 2 }, { value: .4 }] } },
        { name: "open", to: "bloom", rate: { op: "mul", args: [{ ref: "branches", lag: 2 }, { value: .4 }] } },
      ],
    });

    const green = "#164d42", rust = "#9f361b", shapes = [];
    function path(id, d, style) {
      shapes.push({ id, kind: "path", d, brush: "pencil", weight: 3, color: green, ...style });
    }
    path("soil", "M245 754 Q475 743 722 751 M319 762 L569 758 M537 766 L665 763", { color: "#876441" });
    path("roots", "M475 748 Q465 778 406 794 T336 835 M475 748 Q472 812 505 869 M475 748 Q503 788 574 791 T645 829 M411 792 L385 832 M474 785 Q454 828 433 846 M533 784 Q553 803 568 834", { color: "#876441" });
    const stem = "M475 748 C515 626 398 555 450 430 S547 288 492 154";
    path("guide", stem, { opacity: .18 });
    path("stem", stem, { weight: 10, passes: 1, progress: "--stem" });
    path("rib", stem, { weight: 2, color: "#f1c35b", passes: 1, progress: "--stem" });
    path("west", "M450 430 C322 405 281 435 190 251", {
      weight: 7, passes: 1, progress: "--branches",
    });
    path("east", "M453 576 C620 509 740 536 790 324", {
      weight: 7, passes: 1, progress: "--branches",
    });

    // Each blade opens about its own attachment; the same pose carries its veins.
    const leaves = [
      [484, 696, -70, 1.27], [481, 664, 78, 1.37], [440, 531, -67, 1.11],
      [450, 430, 49, .87], [498, 329, -67, .9], [507, 306, 76, 1.02],
      [306, 400, -98, .8, "--tips"], [665, 505, 80, .93, "--tips"],
    ];
    leaves.forEach(([x, y, angle, size, growth = "--branches"], i) => {
      const transform = ({ values }) => `translate(${x} ${y}) rotate(${angle + values["--wind"]}) scale(${size * values[growth]})`;
      path(`leaf-${i}`, "M0 0 C-76 -68 -34 -119 0 -189 C23 -128 79 -63 0 0Z", {
        transform, fill: "hatch", fillColor: "#297959", spacing: 5, angle: i % 2 ? 32 : -32, shade: "--tone",
      });
      path(`veins-${i}`, "M0 0 Q-11 -81 0 -183 M-3 -32 L-31 -68 M-4 -58 L28 -89 M-5 -86 L-25 -112 M-5 -112 L15 -136", {
        transform, weight: 2, progress: "--branches",
      });
    });

    for (const [id, x, y, size] of [["crown", 492, 154, 1], ["left", 190, 251, .76], ["right", 790, 324, .91]]) {
      const pose = ({ values }) => `translate(${x} ${y}) scale(${size * values["--bloom"]})`;
      for (let i = 0; i < 9; i++) {
        path(`${id}-${i}`, "M0 -13 C-57 -66 -39 -136 -3 -119 C32 -142 62 -74 0 -13Z", {
          transform: frame => `${pose(frame)} rotate(${i * 40 + frame.values["--wind"]})`,
          color: rust, fill: "hatch", fillColor: i % 2 ? "#c94b24" : "#e47522",
          angle: 82, spacing: 4, weight: 3.5, shade: "--tone",
        });
      }
      shapes.push({ id: `${id}-heart`, kind: "ellipse", cx: 0, cy: 0, rx: 33, ry: 33,
        transform: pose, color: "#67311c", weight: 4, fill: "solid", fillColor: "#efae32" });
      shapes.push({ id: `${id}-pollen`, kind: "ellipse", cx: 0, cy: 0, rx: 29, ry: 29,
        transform: pose, color: "#67311c", weight: 3, fill: "stipple", spacing: 6, shade: "--tone" });
    }

    let trace, selected, drawing, active, waiting = false;
    const svg = s("svg", { class: "specimen", viewBox: "0 0 1000 910", role: "img",
      "aria-label": "Growth study. A central stem forks into two side branches. Leaves unfold and three flowers open as the growth indices rise." });
    const day = h("b"), labels = ["Stem", "Branches", "Bloom"];
    const readings = labels.map(() => h("strong"));
    const status = h("div", { role: "status", "aria-live": "polite", "aria-atomic": "true" });
    const dial = rangeInput("Observation day", { min: 1, max: days, value: 1 }, n => { selected = n; });
    const el = h("section", { class: "slide" }, h("div", { class: "folio" },
      h("div", { class: "field" },
        h("small", {}, "FIELD STUDY  /  02  ·  ILLUSTRATIVE"),
        h("h1", {}, "The ", h("em", {}, "Living"), h("br"), "Notebook"),
        h("p", {}, "Branches respond to stem growth two days later. Blooms follow the branches with the same delay."),
        h("div", { class: "day" }, "Scrub through the days", day), dial,
        h("div", { class: "observations" }, labels.map((label, i) => h("span", {}, label, readings[i]))),
        status), svg));

    function pending(message) {
      trace = undefined;
      dial.value = 1;
      dial.disabled = true;
      day.textContent = "Day –";
      for (const reading of readings) reading.textContent = "–";
      status.className = "notice";
      status.textContent = message;
    }
    function unavailable() {
      waiting = false;
      pending("Simulation unavailable. Re-enter this slide to retry.");
    }
    return {
      group: "light", el,
      notes: "Illustrative delay study. Stem growth adds 25 points per day. Branches and bloom each add 40% of the upstream level from two days earlier, up to 100 points. No weather or competition. Compare days 4, 7 and 11.",
      reading: { summary: "In this illustrative model, the stem reaches full growth on day 4, branches on day 7 and blooms on day 11. Each stage responds to the previous stage with a two-day delay." },
      enter() {
        waiting = true;
        pending("Preparing the growth study…");
      },
      leave() {
        waiting = false;
        active = selected = trace = undefined;
        drawing?.destroy();
        drawing = undefined;
      },
      remaining() { return waiting ? 1 : 0; },
      graph: {
        sim: {
          sims: { sprig: { ...sprig, onError: unavailable } }, autostart: false,
          ready({ sprig }) {
            if (sprig.status === "FAILED") return unavailable();
            active = sprig;
            sprig.onFrame(({ state, runId, error }) => {
              if (active !== sprig || runId !== sprig.runId) return;
              if (error) return unavailable();
              if (state.time !== days) return;
              trace = state.history;
            });
            sprig.step(days).catch(() => { if (active === sprig) unavailable(); });
          },
        },
        signals: {
          replay: replaySeconds * 1000, wind: "3 * sin(t * 5)", tone: ".82 + .18 * sin(t * 9)",
          lastDay: { from: "sprig.time" },
          day: { source: "input", key: "--observation" },
          stem: { source: "input", key: "--rise" },
          branches: { source: "input", key: "--fork" },
          tips: { op: "normalize", args: ["branches", .6, 1] },
          bloom: { source: "input", key: "--open" },
        },
        // Interpolate only for drawing. Each day's numbers come from the worker verbatim.
        inputs({ t, capture }) {
          if (!trace) return { "--observation": -1, "--rise": 0, "--fork": 0, "--open": 0 };
          const at = capture ? days : selected ?? Math.min(days, 1 + t * (days - 1) / replaySeconds);
          const i = Math.floor(at), a = trace[i].stocks, b = trace[Math.ceil(at)].stocks;
          const fraction = k => (a[k] + (b[k] - a[k]) * (at - i)) / 100;
          return { "--observation": i, "--rise": fraction(0), "--fork": fraction(1), "--open": fraction(2),
            "--captured": capture ? 1 : 0 };
        },
        render(frame) {
          const i = frame.values["--day"];
          if (!trace || i < 1 || frame.values["--lastDay"] !== days) return;
          if (selected && selected !== i && !frame.inputs["--captured"]) return;
          waiting = false;
          dial.disabled = false;
          drawing ??= CracktroSketch.scene(svg, shapes);
          drawing.render(frame);
          if (day.textContent === `Day ${i}`) return;
          day.textContent = `Day ${i}`;
          dial.value = i;
          const values = trace[i].stocks.map(n => `${Math.round(n)}%`);
          readings.forEach((reading, j) => { reading.textContent = values[j]; });
          status.className = "visually-hidden";
          status.textContent = selected || i === days
            ? `Day ${i}. ${labels.map((label, j) => `${label} ${values[j]}`).join(", ")}.` : "";
        },
      },
    };
  },
});
