window.CracktroDeck.slide({
  id: "gravity",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("gravity"),
    group: "Under the stars",
    ...scene("gravity", 2, "Table 1, Eq. (5) · p. 28", 4),
  }),
});
