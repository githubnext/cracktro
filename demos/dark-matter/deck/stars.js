window.CracktroDeck.slide({
  id: "stars",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("stars"),
    group: "Under the stars",
    ...scene("stars", 1, "§ 3 · p. 28", 4),
  }),
});
