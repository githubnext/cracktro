window.CracktroDeck.slide({
  id: "operations",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Inspect four kinds of operational evidence for a synthetic release service.\nWhy: Permission, detection, change approval and supplier oversight answer different questions.\nWhen: Ask which record can establish approval before opening change management.",
    ...caseFile({
      kicker: "SOC 2 · Common criteria (CC6–CC9)",
      ref: "Synthetic example · Release service",
      title: "Permission is not approval",
      lead: "An engineer had access to production. Which record tells us someone approved the build?",
      sceneLabel: "A badge opens the access gate. A deployment triggers an alert. Neither identifies the approved revision. The review and build must match. The host beneath the build requires separate recovery evidence.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, white }) {
        focus(() => {
          box(62, 59, 158, 183, blue, 16);
          box(117, 23, 48, 56, ink, 8);
          dot(141, 123, 26, white);
          path("M93 189 A48 36 0 0 1 189 189 Z", white);
          for (const x of [103, 125, 143, 162, 177]) line(x, 203, x, 224, white, 8);
          line(265, 151, 408, 151, blue, 8, true);
          box(290, 144, 42, 98, ink, 6);
          line(311, 150, 413, 41, ink, 20);
          dot(311, 150, 13, white);

          path("M843 44 H1088 L1154 110 V245 H843 V185 A40 40 0 1 0 843 105 Z", ink);
          path("M1088 44 V110 H1154", paleBlue);
          text(1014, 200, "B", 154, white);
          if (i < 2) {
            text(627, 193, "?", 148, amber);
          } else {
            path("M535 44 H835 V113 A32 32 0 1 1 835 177 V245 H535 Z", blue);
            path("M576 136 L606 166 L658 103", "none", white, 14);
            text(742, 190, "B", 129, white);
          }
          if (i >= 1) {
            path("M1184 153 H1344 L1383 91 L1430 224 L1491 42 L1541 153 H1665", "none", amber, 13);
            dot(1665, 153, 18, amber);
          } else {
            line(1184, 153, 1665, 153, ink, 6, true);
          }
          if (i === 3) {
            box(531, 322, 628, 119, ink, 13);
            for (const y of [354, 408]) {
              dot(578, y, 12, white);
              line(625, y, 927, y, white, 9);
            }
            path("M988 397 A48 48 0 1 1 1020 427", "none", white, 9);
            path("M965 382 L1006 409 L1010 360 Z", white);
          }
        });
        text(232, 294, "Access grant", 40, blue);
        text(682, 294, i < 2 ? "Approval?" : "Reviewed", 40, i < 2 ? amber : blue);
        text(1000, 294, "Deployed", 40);
        text(1454, 294, i ? "Deployment alert" : "Who noticed?", 40, i ? amber : ink);
        if (i === 3) {
          text(250, 364, "CC9 · Risk mitigation", 40, blue);
          text(250, 419, "Assess host risks.", 37);
          text(1441, 364, "Check a recovery drill.", 39);
          text(1441, 419, "Did the team fix the gaps?", 36);
        } else {
          text(860, 370, [
            "CC6 · Logical and physical access controls",
            "CC7 · System operations",
            "CC8 · Change management",
          ][i], 43, blue);
          text(860, 430, [
            "Check roles, permissions and revocations. Match badges to the server room roster.",
            "Follow the alert into the incident record. Check the investigation, response and recovery.",
            "Match the test results to the build. Compare review and deployment times.",
          ][i], 33);
        }
      },
      states: [
        { note: "An access grant says what an engineer could do, not what anyone reviewed." },
        { note: "An alert can show that a release happened. It cannot stand in for the reviewer’s decision." },
        { note: "Check the revision. Approval for an earlier version might not cover the build that shipped." },
        { note: "The host’s controls may sit outside this report. The provider still has to manage that dependency." },
      ],
      sources: [["AICPA · Common criteria CC6–CC9", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
