window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  build: ({ caseFile }) => ({
    group: "close",
    notes: "What: Eight days later the synthetic case has two answers. In checkout, Kite pushed a61e9c2 at 09:12 UTC on 10 June 2026. Finch approved that revision at 09:26. The seal shows the abbreviated commit ID shared by the records.\nWhy: The service report guided the review. Only the preserved push and approval records let us identify the two accounts for this change. They do not establish who was at a keyboard or what reached production.\nWhen: Hold on the joined record. Ask the team which source it needs to preserve today to answer the same question next week.",
    ...caseFile({
      kicker: "Synthetic case · Change #418",
      ref: "Day eight · checkout",
      title: "Keep both records for the same commit",
      sceneLabel: "Two records, one commit in checkout. On 10 June 2026, Kite pushed a61e9c2 to fix-tax at 09:12 UTC. Finch approved that same revision in pull request #418 at 09:26 UTC.",
      scene({ line, text, dot, path, focus, ink, amber, paper, paleGold, white }) {
        focus(() => {
          path("M14 63 H860 V397 H14 l27 -34 -27 -33 27 -33 -27 -34 27 -33 -27 -33 27 -34 -27 -33 27 -33 Z", paleGold);
          path("M1706 63 H860 V397 H1706 l-27 -34 27 -33 -27 -33 27 -34 -27 -33 27 -33 -27 -34 27 -33 -27 -33 Z", paleGold);
          for (const x of [309, 1411]) {
            line(x, 288, 860, 288, amber, 12);
            dot(x, 288, 21, amber);
            dot(x, 288, 9, paper);
          }
          text(309, 235, "Kite pushed", 74, ink);
          text(1411, 235, "Finch approved", 58, ink);
          dot(860, 230, 229, paper);
          dot(860, 230, 219, amber);
          dot(860, 230, 202, paleGold);
          dot(860, 230, 193, amber);
          path("M597 153 H1123 L1151 230 L1123 307 H597 L569 230 Z", amber, paper, 9);
          text(860, 267, "a61e9c2", 103, white);
          text(860, 119, "checkout", 45, white);
        });
        text(309, 132, "10 Jun 2026 · 09:12 UTC", 36, amber);
        text(1411, 132, "10 Jun 2026 · 09:26 UTC", 36, amber);
        text(309, 363, "Saved push · fix-tax", 39);
        text(1411, 363, "Review · PR #418", 39);
        path("M819 363 l28 27 56 -57", "none", white, 15);
      },
    }),
  }),
});
