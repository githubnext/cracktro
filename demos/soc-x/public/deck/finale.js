window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build: ({ caseFile }) => ({
    group: "close",
    notes: "What: Eight days later the synthetic case has two answers. In checkout, Kite pushed a61e9c2 at 09:12 UTC on 10 June 2026. Finch approved that revision at 09:26. The seal shows the abbreviated commit ID shared by the records.\nWhy: The service report guided the review. Only the preserved push and approval records let us identify the two accounts for this change. They do not establish who was at a keyboard or what reached production.\nWhen: Hold on the joined record. Ask the team which source it needs to preserve today to answer the same question next week.",
    ...caseFile({
      kind: "finale",
      kicker: "Synthetic case · Change #418",
      ref: "Day eight · checkout",
      title: "Keep both records for the same commit",
      join: "a61e9c2",
      rows: [
        { tone: "local", label: "Saved push · 10 Jun 2026", title: "Kite pushed", detail: "09:12 UTC · fix-tax branch" },
        { tone: "local", label: "Pull request review · 10 Jun 2026", title: "Finch approved", detail: "09:26 UTC · Pull request #418" },
      ],
    }),
  }),
});
