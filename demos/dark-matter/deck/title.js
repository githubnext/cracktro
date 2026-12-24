window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("title"),
    group: "The kite",
    ...scene("title", 0, "§ 1 · p. 25", 1),
  }),
});
