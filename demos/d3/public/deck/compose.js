import { select } from "../d3-selection/d3-selection.js";

const title = "Turn a value into an SVG mark.";
const steps = [
  "Apply the authored scale: 4 times 100 gives 400 SVG units. This calculation has not changed the native rectangle.",
  "Write the computed width to the native SVG rectangle. It now spans 400 SVG units and is still unfilled.",
  "Add the CSS class to that same rectangle. The browser fills it; the width stays 400 SVG units.",
];

window.CracktroDeck.slide({
  id: "compose",
  scope: true,
  css: `
    .compose-tag { fill:var(--muted); font:720 24px/1 var(--mono); letter-spacing:.06em; }
    .compose-ink { fill:var(--ink); font:720 31px/1 var(--mono); }
    .compose-status { fill:var(--muted); font:640 26px/1 var(--sans); }
    .compose-count { fill:var(--ink); font:800 68px/1 var(--sans); }
    .compose-out { fill:var(--pine); font:770 32px/1 var(--mono); }
    .compose-painted { fill:var(--mint); }
    .compose-flight { transform-box:fill-box; transform-origin:center; }
  `,
  build: ({ h, s, svgLabel, stepper, workbench }) => {
    const record = { units: 4 };
    const unitsPerValue = 100;
    const scale = value => value * unitsPerValue;
    const width = scale(record.units);
    const label = svgLabel({ class: "compose-tag" });
    const code = svgLabel({ class: "compose-ink" });
    const status = svgLabel({ class: "compose-status" });
    const route = x => s("path", {
      d: `M${x} 233h54m-15 -14 15 14 -15 14`,
      fill: "none", stroke: "var(--pine)", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round",
    });
    const card = (x, width) => s("rect", {
      x, y: 50, width, height: 378, rx: 12, fill: "var(--surface)", stroke: "var(--rule)", "stroke-width": 2.5,
    });
    const result = status(52, 379, "");
    const geometry = code(565, 355, "");
    const applied = status(1261, 379, "");
    const rect = s("rect", {
      x: 569, y: 165, width: 164, height: 126,
      fill: "none", stroke: "var(--ink)", "stroke-width": 4,
    });
    const mark = select(rect).datum(record);
    const flight = s("g", { class: "cr-motion compose-flight" }, rect);
    const foot = h("span", { role: "status" });
    const visual = s("svg", {
      viewBox: "0 0 1712 480", role: "img",
    },
    label(18, 33, "SYNTHETIC EXAMPLE"),
    card(18, 414), card(532, 595), card(1228, 466),
    route(455), route(1150),
    label(52, 104, "CALCULATE WIDTH"),
    label(565, 104, "WRITE TO NATIVE SVG"),
    label(1261, 104, "STYLE THE SAME ELEMENT"),
    label(52, 172, "RECORD VALUE"),
    label(52, 298, "AUTHOR’S SCALE"),
    code(52, 335, `value × ${unitsPerValue}`),
    label(1261, 172, "CSS RULE"),
    code(1261, 225, ".compose-painted {"),
    code(1281, 273, "fill: var(--mint);"),
    code(1261, 315, "}"),
    svgLabel({ class: "compose-count" })(51, 248, record.units),
    result, flight, geometry, applied);

    const el = workbench({
      id: "compose", kicker: "GEOMETRY WORKBENCH / SYNTHETIC", title,
      lead: "Choose a scale, write its result to a native rectangle, then style that same element.",
      visual, foot,
    });

    return {
      group: "mechanism",
      notes: "What: An authored scale calculates width from a synthetic value, a native SVG rectangle receives it, and a CSS class fills the same node.\nWhy: D3 is a toolkit, not a chart type. The author chooses the geometry and the CSS; D3 does not infer either from the record.\nWhen: If a mark looks wrong, check the mapping, the SVG attributes and the matching CSS separately.",
      el,
      ...stepper(steps.length, { el, describe: steps, onStep(step, _, { instant }) {
        mark.attr("width", step >= 2 ? width : 164).classed("compose-painted", step === 3);
        flight.classList.toggle("d3-slide-in", step >= 2 && !instant);
        result.textContent = step ? `= ${width} SVG units` : "Ready to calculate";
        result.setAttribute("class", step ? "compose-out" : "compose-status");
        geometry.textContent = step >= 2 ? `<rect> width="${width}"` : "<rect> placeholder";
        applied.textContent = step === 3 ? "Applied · same <rect>" : "Not applied";
        applied.setAttribute("class", step === 3 ? "compose-out" : "compose-status");
        visual.setAttribute("aria-label", `Synthetic record value ${record.units}; the authored scale multiplies it by ${unitsPerValue}. ${step ? steps[step - 1] : "The native SVG rectangle is a placeholder; the CSS rule is not applied."}`);
        foot.textContent = [
          "D3 is a toolkit, not a chart type.",
          "The author chooses the mapping. The calculation alone changes no element.",
          "The width is now an SVG attribute on a real rectangle.",
          "Same node, same width. The browser applies the CSS we chose.",
        ][step];
      } }),
    };
  },
});
