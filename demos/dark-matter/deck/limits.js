window.CracktroDeck.slide({
  id: "limits",
  scope: true,
  build: ({ scene, notes }) => ({
    notes: notes("limits"),
    group: "The open question",
    ...scene("limits", 6, "Eq. (9), § 6 · pp. 33–34", 9),
  }),
});
