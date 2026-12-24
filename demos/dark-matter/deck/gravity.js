window.CracktroDeck.slide({
  id: "gravity",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("gravity"),
    group: "Under the stars",
    ...scene("gravity", 2, "§ 3 · pp. 28–29", 4),
  }),
});
