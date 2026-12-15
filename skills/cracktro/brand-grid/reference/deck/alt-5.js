window.CracktroDeck.slide({
  id: "alt-5",
  build: ({ POOL, makeAlt }) =>
    makeAlt("alt-5", "Rotation: anchors + cohorts", {
      rotation: "cohorts",
      anchors: POOL.slice(0, 4).map(b => b.id),
    }),
});
