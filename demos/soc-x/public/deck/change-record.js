window.CracktroDeck.slide({
  id: "change-record",
  scope: true,
  build: ({ caseFile }) => ({
    group: "trail",
    notes: "What: In the synthetic checkout repository, pull request #418 targets main. Finch submitted an approving review at 09:26 UTC on 10 June 2026 for commit a61e9c2. The review still stands and the pull request head at merge matches.\nWhy: Check the full commit ID, not the short display prefix. Look for later pushes, dismissed reviews and the rule in force at merge. A review identifies the reviewer, not the account that pushed the code.\nWhen: At the day-eight request, record what this review supports. To establish what shipped, trace the reviewed head through the merge and build to a separate deployment record.",
    ...caseFile({
      kicker: "Synthetic case · Change #418",
      ref: "checkout → main",
      title: "Finch approved it. Who pushed it?",
      lead: "18 June 2026. Did the code in pull request #418 change after Finch’s review?",
      sceneLabel: "Finch approved a61e9c2 on 10 June at 09:26 UTC. The pull request head at merge has the same full commit ID and the approval still stands. The pushing account is unknown.",
      scene({ i, box, line, text, dot, path, focus, ink, amber, paper, paleGold, white }) {
        focus(() => {
          line(82, 105, 82, 345, ink, 10, !i);
          for (const y of [105, 345]) {
            dot(82, y, 38, y === 105 || i ? amber : ink);
            dot(82, y, 18, paper);
          }
          text(153, 100, "Finch approved", 48, amber, "start");
          box(601, 36, 490, 138, paleGold, 9);
          text(846, 140, "a61e9c2", 96, amber);
          if (i) {
            box(601, 276, 490, 138, paleGold, 9);
            text(846, 380, "a61e9c2", 96, amber);
            for (const y of [210, 239]) line(797, y, 895, y, ink, 15);
            path("M1105 105 H1150 V345 H1105", "none", amber, 9);
          } else {
            line(612, 381, 1080, 381, ink, 6, true);
            text(846, 352, "?", 84);
          }
          const tone = i === 2 ? amber : ink;
          dot(1458, 129, 85, tone);
          path("M1285 335 Q1285 226 1458 226 Q1631 226 1631 335 Z", tone);
          text(1458, 169, "?", 116, white);
        });
        text(153, 157, "10 Jun 2026 · 09:26 UTC", 32, ink, "start", 550);
        text(153, 337, "PR head at merge", 42, ink, "start");
        text(153, 392, i ? "Approval still stands" : "Same revision?", 37, ink, "start", 550);
        text(1458, 409, i === 2 ? "Pusher unknown" : "Who pushed?", 47, i === 2 ? amber : ink);
      },
      states: [
        { note: "Before accepting that approval, what could have changed?" },
        { note: "Compare the full commit IDs. The short labels here stand for the same revision." },
        { note: "We need a push record for this repository and revision. How far back can we look?" },
      ],
      sources: [
        ["GitHub Docs · Pull request reviews", "https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request"],
        ["GitHub Docs · Review rules", "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#require-a-pull-request-before-merging"],
      ],
    }),
  }),
});
