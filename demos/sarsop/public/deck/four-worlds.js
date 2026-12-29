window.CracktroDeck.slide({
  id: "four-worlds",
  scope: true,
  css: `
    .fw-trace {
      stroke-dasharray: 1 1;
      stroke-dashoffset: 1;
      --cr-tween: stroke-dashoffset 620ms cubic-bezier(.2,.68,.2,1);
    }
    .fw-art[data-phase="1"] .fw-fix,
    .fw-art:is([data-phase="2"],[data-phase="3"],[data-phase="4"]) :is(.fw-fix,.fw-detour) {
      stroke-dashoffset: 0;
    }
    .fw-lock, .fw-satellite {
      opacity: 0;
      transform: translateY(14px);
      --cr-tween: opacity 320ms ease-out, transform 420ms ease-out;
    }
    .fw-art:not([data-phase="0"]) .fw-lock,
    .fw-art:is([data-phase="3"],[data-phase="4"]) .fw-grasp,
    .fw-art[data-phase="4"] .fw-home { opacity: 1; transform: translateY(0); }
    .fw-art:not([data-phase="0"]) .fw-unknown,
    .fw-art:is([data-phase="3"],[data-phase="4"]) .fw-prompt { display: none; }
  `,
  build: ({ h, s, svgLabel, hbib, frame, stepper, uid, url }) => {
    const ink = "var(--ink)", blue = "var(--blue)", amber = "var(--amber)";
    const muted = "var(--muted)", rule = "var(--rule)", paper = "var(--paper)";
    const label = svgLabel({ fill: ink, "font-family": "var(--sans)", "font-size": 26 });
    const mono = svgLabel({ fill: muted, "font-family": "var(--mono)", "font-size": 21, "font-weight": 730 });
    const path = (d, stroke, width, attrs = {}) => s("path", {
      d, fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs,
    });
    const circle = (cx, cy, r, attrs = {}) => s("circle", { cx, cy, r, ...attrs });
    const rect = (x, y, width, height, attrs = {}) => s("rect", { x, y, width, height, ...attrs });
    const trace = (d, color, kind) => path(d, color, 8, {
      pathLength: 1, class: `fw-trace fw-${kind} cr-motion`, "stroke-linecap": "butt", "data-cr-chart-mark": "",
    });
    const diamond = (x, y, fill, stroke) => s("path", {
      d: `M${x} ${y - 10} l10 10 -10 10 -10 -10 Z`, fill, stroke, "stroke-width": 2.5,
    });
    const beacon = (x, y) => s("g", {},
      circle(x, y, 7, { fill: blue }),
      path(`M${x - 17} ${y} a17 17 0 0 1 34 0 M${x - 17} ${y} a17 17 0 0 0 34 0`, blue, 2));
    const heading = (x, letter, task, unknown, color) => s("g", {},
      mono(x, 23, letter, { fill: color }),
      label(x + 45, 24, task, { "font-size": 29, "font-weight": 760 }),
      mono(x + 770, 23, unknown, { fill: color, "text-anchor": "end" }));
    const seaRoute = "M107 211 H204 V179 H272 V147 H340 V115 H408 V92";
    const detour = "M95 211 H141 Q167 211 167 237 V263 Q167 285 194 285 H607 Q634 285 634 258 V235 Q634 211 659 211 H702";

    const sea = s("g", {},
      heading(0, "3A", "Underwater navigation", "POSITION UNKNOWN", blue),
      rect(1, 46, 778, 273, { rx: 13, fill: "#eaf1f5" }),
      rect(12, 55, 756, 255, { fill: url("grid") }),
      path("M26 91 H754 M26 289 H754", blue, 2.5, { opacity: .42 }),
      ...[136, 408, 704].flatMap(x => [92, 289].map(y => beacon(x, y))),
      mono(35, 129, "BORDER BEACONS", { fill: blue }),
      mono(747, 129, "KNOWN ROCKS", { "text-anchor": "end" }),
      ...[[572, 181], [621, 214], [574, 264], [666, 256]].map(([x, y]) => s("path", {
        d: `M${x - 17} ${y + 10} l8 -20 16 -3 15 23 Z`, fill: muted,
      })),
      path(seaRoute, blue, 3.5, { "stroke-dasharray": "6 8", opacity: .58 }),
      trace(seaRoute, blue, "fix"),
      s("g", { class: "fw-unknown" },
        ...[168, 211, 252].map(y => circle(107, y, 9, { fill: paper, stroke: blue, "stroke-width": 2.5 })),
        mono(131, 254, "POSSIBLE STARTS", { fill: blue })),
      s("g", { class: "fw-lock cr-motion", "data-cr-chart-mark": "" },
        circle(408, 92, 24, { fill: "none", stroke: blue, "stroke-width": 4 }),
        label(445, 126, "Position fix", { fill: blue, "font-weight": 750 })),
      ...[168, 211].map(y => diamond(723, y, paper, ink)),
      mono(747, 252, "GOALS", { "text-anchor": "end" }),
      label(0, 362, "Reach a beacon before the rocks.", { "font-size": 32, "font-weight": 750 }),
      mono(0, 389, "51 × 52 BENCHMARK · SIMPLIFIED MAP", { "font-size": 19 }));

    const bridge = s("g", { transform: "translate(856 0)" },
      heading(0, "3C", "Integrated exploration", "MAP ALSO UNCERTAIN", amber),
      s("g", { "data-cr-preview": "visual", "data-cr-preview-rect": ".06 .34 .88 .60" },
        rect(1, 46, 778, 273, { rx: 13, fill: "#f2ede4" }),
        path("M368 48 C335 92 374 120 359 162 C347 203 318 234 368 260 H472 C419 231 442 206 454 163 C469 121 441 96 472 48 Z", "none", 0, { fill: "#d8e4ee" }),
        path("M95 211 H358 M441 211 H702", muted, 5),
        path("M358 211 H441", amber, 7, { "stroke-dasharray": "6 11" }),
        path("M359 200 H441 M351 222 H438", amber, 2),
        path(detour, muted, 4),
        trace(detour, amber, "detour"),
        circle(95, 211, 10, { fill: ink, stroke: paper, "stroke-width": 2 }),
        diamond(702, 211, paper, ink),
        label(403, 157, "Bridge usable?", { fill: amber, "font-size": 34, "font-weight": 760, "text-anchor": "middle" })),
      mono(95, 184, "START", { "text-anchor": "middle", "font-size": 19 }),
      mono(702, 184, "GOAL", { "text-anchor": "middle", "font-size": 19 }),
      mono(403, 256, "SHORTCUT IF OPEN", { "text-anchor": "middle", "font-size": 19 }),
      mono(403, 311, "LONG WAY AROUND", { "text-anchor": "middle", "font-size": 19 }),
      label(0, 362, "Risk the shortcut or take the long route.", { "font-size": 32, "font-weight": 750 }));

    const grasp = s("g", { class: "fw-satellite fw-grasp cr-motion", "data-cr-chart-mark": "" },
      path("M12 529 H216", rule, 3),
      path("M64 529 V502 H102 V480 H154 V502 H187 V529 Z", ink, 2.5, { fill: "#e6ebee" }),
      path("M126 425 V443 M65 498 V443 H158 V480", blue, 10),
      circle(65, 503, 7, { fill: blue, stroke: paper, "stroke-width": 2 }),
      circle(154, 479, 7, { fill: blue, stroke: paper, "stroke-width": 2 }),
      mono(236, 441, "3B · GRASPING", { fill: blue }),
      label(236, 481, "Touch the known block.", { "font-size": 31, "font-weight": 750 }),
      label(236, 517, "Tip and side contact locate the gripper.", { fill: muted }));

    const home = s("g", { class: "fw-satellite fw-home cr-motion", "data-cr-chart-mark": "" },
      circle(950, 480, 48, { fill: "#e4eaf1", stroke: blue, "stroke-width": 2, "stroke-dasharray": "4 5" }),
      path("M867 502 Q957 446 1036 484 H1062", amber, 3, { "stroke-dasharray": "5 7" }),
      path("M1053 475 L1062 484 L1053 493", amber, 3),
      rect(937, 487, 25, 21, { rx: 5, fill: blue, stroke: paper, "stroke-width": 2 }),
      circle(980, 460, 7, { fill: amber }),
      path("M980 474 V493 M968 482 H992 M980 493 L971 505 M980 493 L990 505", amber, 4),
      mono(1090, 441, "3D · HOMECARE", { fill: amber }),
      label(1090, 481, "Stay close enough to see.", { "font-size": 31, "font-weight": 750 }),
      label(1090, 517, "Balance tracking with movement cost.", { fill: muted }));

    const descriptions = [
      "Both robots need to navigate. Underwater, the map is known but the vehicle’s position is uncertain. In integrated exploration, the map is also uncertain.",
      "Reach a top or bottom border beacon to fix the vehicle’s position before navigating around known rocks.",
      "A possibly flood-damaged bridge offers a shortcut if passable. The longer route avoids that uncertain crossing.",
      "In grasping, use contact at the tips and sides of two fingers to locate the gripper relative to a known block.",
      "In Homecare, stay within sensing range of a moving person to track them and respond in time, while limiting movement cost.",
    ];
    const prompts = [
      "Same goal: get there. What do you need to learn first?",
      "The rocks are already mapped. The beacon fixes your position.",
      "At the bridge, knowing where you are doesn’t tell you what’s passable.",
    ];
    const prompt = label(0, 467, prompts[0], { class: "fw-prompt", "font-size": 31, "font-weight": 680 });
    const desc = s("desc", { id: uid("description") }, descriptions[0]);
    const art = s("svg", { class: "fw-art", viewBox: "0 0 1636 544", role: "img", "data-cr-chart": "", "data-phase": 0,
      "aria-labelledby": uid("title"), "aria-describedby": uid("description"),
    },
    s("title", { id: uid("title") }, "Four schematic examples of uncertainty in robot planning"),
    desc,
    s("defs", {}, s("pattern", { id: uid("grid"), width: 34, height: 33, patternUnits: "userSpaceOnUse" },
      path("M0 33 V0 H34", rule, 1.5))),
    sea, bridge,
    path("M0 407 H1636", rule, 2),
    prompt, grasp, home);
    const el = frame("Four simulation benchmarks", "Find your position or check the crossing",
      "Two navigation decisions show how the hidden state changes what’s worth learning.", art, [
        h("span", {}, "Original schematics · Simulation only · Not to scale · No hardware trials"),
        h("span", { class: "sarsop-source" }, hbib("sarsop-2008", "Kurniawati et al. (2008)"), " · Fig. 3a–d"),
      ]);

    return {
      group: "belief",
      el,
      notes: "What: Compare two navigation decisions, then transfer the distinction to grasping and Homecare.\nWhy: A beacon or contact can locate the robot; a bridge or moving person makes information about the world matter too.\nWhen: After locating the relevant belief set, before prioritizing unresolved successors.",
      ...stepper(4, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          art.dataset.phase = i;
          desc.textContent = descriptions[i];
          prompt.textContent = prompts[i] ?? "";
        },
      }),
    };
  },
});
