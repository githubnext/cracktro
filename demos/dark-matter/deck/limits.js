window.CracktroDeck.slide({
  id: "limits",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("limits"),
    group: "The open question",
    ...scene("limits", 6, "§ 6 · pp. 34–35", 10),
  }),
});
