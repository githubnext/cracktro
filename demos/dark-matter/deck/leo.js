window.CracktroDeck.slide({
  id: "leo",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("leo"),
    group: "The estimates",
    ...scene("leo", 5, "Fig. A1 · p. 37", 13),
  }),
});
