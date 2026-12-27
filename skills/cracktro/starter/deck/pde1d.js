window.CracktroDeck.slide({
  id: "pde1d",
  css: `
    .ct-pde1d-preview { position: absolute; left: 32%; top: 32%; width: 35%; height: 46%; opacity: 0; pointer-events: none; }
    .ct-pde1d-preview text { fill: #f5f7fc; font: 600 24px var(--sans); }
  `,
  build: ({ simLab, h, s, preview }) => {
    const slide = simLab({
      engine: "1D partial differential equation",
      title: "How does a pulse spread?",
      description: "Illustrative field models: a pulse either diffuses only or also moves to the right. Both start with the same peak. Which profile keeps its shape farther along the line?",
      lesson: "Compare the total integral with the peak. Diffusion lowers the peak while preserving the total; advection moves where the peak appears.",
      scenarios: CracktroSim => [
        { label: "Diffusion", ...CracktroSim.pde1d({
          cells: 64, length: 1, boundary: "closed",
          fields: [{ name: "Temperature", values: Array.from({ length: 64 }, (_, i) => i === 32 ? 1 : 0), diffusion: 0.02 }],
        }), seed: 42 },
        { label: "Advection + diffusion", ...CracktroSim.pde1d({
          cells: 64, length: 1, boundary: "closed",
          fields: [{ name: "Temperature", values: Array.from({ length: 64 }, (_, i) => i === 32 ? 1 : 0), velocity: 0.35, diffusion: 0.01 }],
        }), seed: 42 },
      ],
      steps: 20,
      advanceBy: "0.2 time",
      metrics: state => {
        const field = state.fields[0];
        const peak = Math.max(...field.values);
        const peakCell = field.values.indexOf(peak);
        return [
          ["Cells", field.values.length],
          ["Peak", peak.toFixed(3)],
          ["Peak cell", peakCell],
          ["Integral", field.integral.toFixed(3)],
          ["Left cell", field.values[0].toFixed(3)],
          ["Right cell", field.values.at(-1).toFixed(3)],
        ];
      },
    });
    // The lab replaces its readings every frame; keep the reference peak in the heading.
    for (const article of slide.el.querySelectorAll("article")) {
      article.setAttribute("data-cr-chart", "");
      article.querySelector("h2").append(h("small", {
        class: "ct-mark-enter", "data-cr-chart-mark": "",
      }, " · Initial peak: 1 at cell 32"));
    }
    slide.el.querySelectorAll('[data-cr-preview="visual"]').forEach(el => el.removeAttribute("data-cr-preview"));
    slide.el.append(preview(s("svg", {
      class: "ct-pde1d-preview", viewBox: "0 0 520 350",
      role: "img", "aria-label": "Conceptual field profiles: an initial pulse spreads by diffusion, or spreads and moves right with advection.",
    },
      s("g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M40 265H480 M260 265V55", stroke: "#f5f7fc", "stroke-width": 3, "stroke-dasharray": "8 8" }),
        s("path", { d: "M42 264 C90 264 135 258 175 220 C210 187 235 184 260 184 C285 184 310 187 345 220 C385 258 430 264 478 264", stroke: "#85efd4", "stroke-width": 6 }),
        s("path", { d: "M42 264 C230 264 265 258 295 215 C315 180 335 160 355 160 C375 160 395 180 415 215 C445 258 460 264 478 264", stroke: "#f7bb67", "stroke-width": 6 }),
        s("path", { d: "M278 105H355 M343 93l12 12-12 12", stroke: "#f7bb67", "stroke-width": 5 }),
        s("path", { d: "M42 307h25", stroke: "#85efd4", "stroke-width": 6 }),
        s("path", { d: "M235 307h25", stroke: "#f7bb67", "stroke-width": 6 })
      ),
      s("text", { x: 260, y: 38, "text-anchor": "middle" }, "Initial pulse"),
      s("text", { x: 75, y: 315 }, "Diffusion"),
      s("text", { x: 268, y: 315 }, "Advection + diffusion")
    ), "visual", [.04, .35, .92, .6]));
    return slide;
  },
});
