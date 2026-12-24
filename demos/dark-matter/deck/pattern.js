window.CracktroDeck.slide({
  id: "pattern",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("pattern"),
    group: "The estimates",
    ...scene("pattern", 4, "Eqs. (2), (9) · p. 33", 9),
  }),
});
