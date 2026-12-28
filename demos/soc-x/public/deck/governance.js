window.CracktroDeck.slide({
  id: "governance",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Trace the first five common criteria groups through a synthetic approval policy.\nWhy: A rule in a repository cannot show who owns the risk or who follows up on misses.\nWhen: Pause at monitoring and ask what would show that a fix actually worked.",
    ...caseFile({
      kicker: "SOC 2 · Common criteria (CC1–CC5)",
      ref: "Synthetic example · Release service",
      title: "Can an urgent fix slip past review?",
      lead: "Follow one risk: a developer could release their own change without a second pair of eyes.",
      sceneLabel: "A routine release passes through independent review. An urgent route bypasses it. The owner investigates a missed review, assigns a fix and retests the same route to confirm that self-approval stops.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, white }) {
        focus(() => {
          line(224, 163, 1488, 163, blue, 17);
          path("M1480 134 L1534 163 L1480 192 Z", blue);
          dot(160, 163, 76, ink);
          dot(160, 139, 25, white);
          path("M114 203 A46 42 0 0 1 206 203 Z", white);
          path("M1548 128 L1612 99 L1676 128 V199 L1612 228 L1548 199 Z", ink);
          path("M1548 128 L1612 157 L1676 128 M1612 157 V228", "none", white, 7);

          if (i > 0) {
            path("M393 163 V99 Q393 54 438 54 H853", "none", amber, 15);
            if (i < 3) {
              path("M853 54 H1245 Q1290 54 1290 99 V141", "none", amber, 15);
              path("M1266 126 L1290 163 L1314 126 Z", amber);
            } else {
              line(917, 54, 1240, 54, amber, 6, true);
              dot(853, 54, 50, amber);
              line(825, 54, 881, 54, white, 12);
            }
            text(356, 69, "Urgent", 46, amber, "end");
          }

          box(797, 110, 112, 106, blue, 9);
          path("M815 161 L841 185 L891 133", "none", white, 13);
          text(853, 266, "Second reviewer", 42, blue);

          if (i >= 2) {
            path("M1290 173 V231 Q1290 302 1219 302 H464 Q393 302 393 231 V203", "none", ink, 10);
            path("M370 218 L393 173 L416 218 Z", ink);
            text(1321, 299, "Retest", 44, ink, "start");
          }
        });
        text(160, 292, "Author", 40);
        text(1612, 292, "Release", 40);
        text(578, 137, "Routine", 36, blue);
        if (i > 0) text(1331, 66, ["", "Review skipped", "Miss found", "Blocked"][i], 39, amber, "start");
        if (i === 0) {
          text(860, 67, "Who owns this rule? Who heard about it?", 46);
          text(860, 368, "CC1 · Control environment: check the owner’s charter and oversight minutes.", 37, blue);
          text(860, 425, "CC2 · Information and communication: dated notice and reviewer acknowledgments", 34);
        } else {
          text(860, 371, ["", "CC3 · Risk assessment", "CC4 · Monitoring activities", "CC5 · Control activities"][i], 44, blue);
          text(860, 428, [
            "",
            "Did the risk review consider self-approval on the urgent route?",
            "Trace the missed review to an assigned fix. Then replay the same urgent release.",
            "Compare the policy with the test: the author can no longer approve the urgent fix.",
          ][i], 36);
        }
      },
      states: [
        { note: "A named owner and a notice show responsibility and communication. Can the rule fail?" },
        { note: "Try the urgent release path. Did the team consider how it could bypass review?" },
        { note: "A closed ticket says someone marked it done. Find the retest that shows the fix worked." },
        { note: "This team chose a second reviewer. The criteria do not prescribe that exact workflow." },
      ],
      sources: [["AICPA · Common criteria CC1–CC5", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
