window.CracktroDeck.slide({
  id: "centre-counter",
  build: ({ make }) =>
    make(512, {
      group: "centre-counter",
      label: "Centre counter",
      notes: "The counter shows the independently supplied total of fictional brands, not how many are on screen.",
      options: {
        counter: { total: 1500, label: "Fictional brands", approximate: true },
        rotation: "scatter",
        timing: { rotateEvery: 0.2, overlap: true },
      },
    }),
});
