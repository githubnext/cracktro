window.CracktroDeck.slide({
  id: "exception",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Test a synthetic what-if for change #418, not a GitHub finding.\nWhy: A late approval is an exception to this control, not an automatic verdict on the entire system.\nWhen: Let the audience predict the result before showing the first approval time and then the opinion question.",
    ...caseFile({
      kicker: "SOC 2 · Type 2 test of controls",
      ref: "Synthetic what-if · Change #418",
      title: "Would this release pass the test?",
      lead: "This team requires independent approval before deployment. The auditor samples 3 of 12 routine releases.",
      sceneLabel: "What if change #418 shipped at 10:02? The first independent approval of the same build at 10:09 would fall seven minutes beyond the cutoff. That is one exception among three tested, not an opinion on the system.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, paleGold }) {
        const live = 450;
        const minute = 140;
        const approved = live + 7 * minute;
        text(live, 49, "#418 · Build B goes live", 41);
        if (i) text(approved, 49, "Build B · First approval", 41, amber);
        focus(() => {
          box(22, 175, live - 22, 137, paleBlue);
          if (i) box(live, 175, approved - live, 137, paleGold);
          line(22, 312, 1656, 312, ink, 8);
          path("M1652 293 L1698 312 L1652 331 Z", ink);
          line(live, 162, live, 342, blue, 11);
          dot(live, 312, 19, blue);
          text(live, 146, "10:02", 69, blue);
          if (i) {
            for (let n = 1; n < 7; n++) {
              const x = live + n * minute;
              line(x, 296, x, 332, ink, 6);
            }
            line(approved, 162, approved, 342, amber, 11);
            dot(approved, 312, 19, amber);
            text(approved, 146, "10:09", 69, amber);
            text((live + approved) / 2, 273, "7 minutes late", 97, amber);
          } else {
            text(1076, 264, "First approval: ?", 79, ink);
          }
        });
        text(234, 222, "Approval belongs", 37, blue);
        text(234, 282, "before this line", 37, blue);
        if (i === 2) {
          text(36, 417, "CC8 · 1 exception in 3 tested", 48, amber, "start");
          text(1690, 417, "The other 9 releases remain untested.", 37, ink, "end");
        } else {
          text(860, 417, i
            ? "The first independent review covered the right build, but it came after deployment."
            : "Two sampled releases had timely approval. Check the review history for #418.", 35);
        }
      },
      states: [
        { note: "All times use the same clock. What timestamp would you need to see?" },
        { note: "The reviewer and build match. Does approval after the fact meet this control?" },
        { note: "No. Read the opinion. Consider the risk, other controls and how far the problem extends." },
      ],
      sources: [
        ["AICPA · Example Type 2 report", "https://www.aicpa-cima.com/resources/download/illustrative-soc-2-r-report-with-description-and-assertion"],
        ["AICPA · Change management CC8", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"],
      ],
    }),
  }),
});
