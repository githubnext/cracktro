window.CracktroDeck.slide({
  id: "warm",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("warm"),
    group: "Early motion",
    ...scene("warm", 3, "§ 2, Eqs. (1), (4) · pp. 26–27", 2),
  }),
});
