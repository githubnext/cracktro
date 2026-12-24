window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("title"),
    group: "The kite",
    ...scene("title", 0, "Abstract, Eq. (5) · pp. 25, 28", 1),
  }),
});
