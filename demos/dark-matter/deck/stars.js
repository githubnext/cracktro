window.CracktroDeck.slide({
  id: "stars",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("stars"),
    group: "Under the stars",
    ...scene("stars", 1, "Table 2, Eq. (6) · pp. 31–32", 8),
  }),
});
