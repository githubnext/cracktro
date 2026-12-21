window.CracktroDeck.slide({
  id: "pde1d",
  build: ({ simLab, h }) => {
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
    return slide;
  },
});
