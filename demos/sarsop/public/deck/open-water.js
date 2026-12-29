window.CracktroDeck.slide({
  id: "open-water",
  scope: true,
  css: `
    .water-chart { display:block; width:100%; height:100%; }
    .water-sheet { stroke:var(--rule); stroke-width:2; }
    .water-grid { fill:none; stroke:#8eacb7; stroke-width:1; stroke-opacity:.28; }
    .water-meta { fill:var(--muted); font:650 21px var(--mono); letter-spacing:.12em; }
    .water-label { fill:var(--ink); font:730 30px var(--sans); letter-spacing:.035em; }
    .water-line { fill:none; stroke-linejoin:round; stroke-linecap:round; }
    .water-direct { stroke:var(--blue); stroke-width:10; }
    .water-detour { stroke:var(--muted); stroke-width:7; }
    .water-gap { stroke:var(--muted); stroke-width:5; stroke-dasharray:12 17; }
    .water-trace {
      stroke:var(--blue); stroke-width:12; stroke-linecap:butt;
      stroke-dasharray:1 1; stroke-dashoffset:1;
      --cr-tween:stroke-dashoffset 700ms cubic-bezier(.2,.68,.2,1);
    }
    .water-closed { display:none; }
    .water-seal {
      opacity:0; transform:translateY(-20px);
      --cr-tween:transform 440ms ease-out, opacity 300ms ease-out;
    }
    .water-chart[data-step="1"] .water-open { display:none; }
    .water-chart[data-step="1"] .water-closed { display:initial; }
    .water-chart[data-step="1"] .water-seal { opacity:1; transform:translateY(0); }
    .water-chart[data-step="1"] .water-trace { stroke-dashoffset:0; }
    .water-alert { fill:var(--amber); }
    .water-clear { fill:var(--blue); }
    .water-end { fill:var(--paper); stroke:var(--ink); stroke-width:3; }
    .water-foot { width:100%; display:flex; align-items:baseline; justify-content:space-between; gap:24px; }
  `,
  build: ({ h, s, svgLabel, stepper, frame, uid, url }) => {
    const text = svgLabel({ "text-anchor": "middle" });
    const label = (x, y, value, classes = "") => text(x, y, value, { class: `water-label ${classes}` });
    const bypass = "M200 223 C350 223 378 381 545 381 H1087 C1254 381 1282 223 1440 223";
    const descriptions = [
      "A direct route and a lower detour both connect the launch to the same buoy.",
      "The direct route is crossed out. The lower detour still connects the launch to the same buoy.",
    ];
    const desc = s("desc", { id: uid("description") }, descriptions[0]);
    const chart = s("svg", {
      class: "water-chart", viewBox: "0 0 1632 520", role: "img", "data-cr-chart": "",
      "aria-labelledby": uid("title"), "aria-describedby": uid("description"),
    },
      s("title", { id: uid("title") }, "Two routes to the same buoy"),
      desc,
      s("defs", {}, s("pattern", { id: uid("grid"), width: 48, height: 48, patternUnits: "userSpaceOnUse" },
        s("path", { d: "M0 48 V0 H48", class: "water-grid" }))),
      s("rect", { x: 2, y: 2, width: 1628, height: 516, rx: 32, fill: "#eaf1f1", class: "water-sheet" }),
      s("rect", { x: 24, y: 92, width: 1584, height: 402, fill: url("grid") }),
      text(64, 64, "ROUTE CHART", { class: "water-meta", "text-anchor": "start" }),
      text(1568, 64, "ILLUSTRATIVE SCHEMATIC", { class: "water-meta", "text-anchor": "end" }),
      s("path", { d: "M64 92 H1568", stroke: "var(--rule)", "stroke-width": 2 }),
      s("path", { d: "M200 223 H1440", class: "water-line water-direct water-open" }),
      s("path", { d: "M200 223 H770 M870 223 H1440", class: "water-line water-gap water-closed" }),
      s("path", { d: bypass, class: "water-line water-detour" }),
      s("path", { d: bypass, pathLength: 1, class: "water-line water-trace cr-motion", "data-cr-chart-mark": "" }),
      label(820, 164, "DIRECT ROUTE", "water-open"),
      label(820, 164, "DIRECT ROUTE CLOSED", "water-closed water-alert"),
      s("g", { transform: "translate(820 223)" },
        s("g", { class: "water-seal cr-motion" },
          s("circle", { r: 31, fill: "var(--paper)", stroke: "var(--amber)", "stroke-width": 3 }),
          s("path", { d: "M-11 -11 L11 11 M11 -11 L-11 11", class: "water-line", stroke: "var(--amber)", "stroke-width": 6 }))),
      s("g", { transform: "translate(200 223)" },
        s("circle", { r: 47, class: "water-end" }),
        s("path", { d: "M-25 10 H25 L13 23 H-15 Z M-9 4 V-24 L15 4 Z", fill: "var(--ink)" })),
      s("g", { transform: "translate(1440 223)" },
        s("circle", { r: 47, class: "water-end" }),
        s("path", { d: "M-19 12 H19 L10 23 H-10 Z M-5 12 V-26 H0 V12 Z", fill: "var(--ink)" }),
        s("path", { d: "M0 -26 L23 -19 L0 -11 Z", fill: "var(--amber)" })),
      label(200, 319, "LAUNCH"),
      label(1440, 319, "BUOY"),
      label(820, 440, "DETOUR", "water-open"),
      label(820, 440, "DETOUR STILL OPEN", "water-closed water-clear"));

    const el = frame(
      "SARSOP / Kurniawati, Hsu & Lee / RSS 2008",
      "Cut a route. Keep the destination.",
      "Two routes lead to the same buoy. What happens if the direct route closes?",
      chart,
      h("p", { class: "water-foot" },
        h("span", {}, "A route is a path through the search tree. The buoy is a belief."),
        h("a", {
          class: "sarsop-source", href: "https://www.roboticsproceedings.org/rss04/p9.pdf#page=5",
          target: "_blank", rel: "noopener noreferrer",
        }, "§III-D · PDF p. 5")),
    );
    return {
      group: "belief",
      el,
      notes: "What: An original schematic shows two routes to one buoy, then closes the direct route.\nWhy: Pruning a provably worse action branch does not rule out reaching the same belief by another path.\nWhen: Ask whether the buoy is still reachable before advancing.",
      ...stepper(1, {
        el, describe: [descriptions[1]],
        onStep(i) {
          chart.dataset.step = String(i);
          desc.textContent = descriptions[i];
        },
      }),
    };
  },
});
