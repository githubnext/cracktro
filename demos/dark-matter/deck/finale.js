window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("finale"),
    group: "The string",
    ...scene("finale", 7, "§ 6 · p. 34", 10),
  }),
});
