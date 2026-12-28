window.CracktroDeck.slide({
  id: "scope-window",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: GitHub’s 6 December 2024 announcement named Enterprise Cloud on github.com and in the EU, plus Copilot Business and Enterprise, for 1 April through 30 September 2024. This is historical public scope only.\nWhy: Compare your deployment, features and reliance dates with the latest applicable report. Check selected criteria, exclusions and carved-out providers, then map test procedures and any exceptions to your risks. No GitHub finding is asserted here.\nWhen: If the period ends too soon, seek a subsequent report. A bridge letter can describe management’s account of intervening changes; it cannot extend the auditor’s testing or opinion.",
    ...caseFile({
      kicker: "GitHub · Historical example",
      ref: "GitHub · 2024",
      title: "The test period ended before November",
      lead: "Which services and dates did GitHub’s December announcement name?",
      sceneLabel: "GitHub Enterprise Cloud on github.com and in the EU, plus Copilot Business and Enterprise. The April 1–September 30, 2024 period excludes November, even though the announcement came December 6.",
      scene({ i, box, line, text, dot, path, focus, mark, ink, blue, amber, paper, paleGold, white }) {
        focus(() => {
          line(62, 224, 1660, 224, ink, 7, true);
          box(62, 121, 1020, 206, blue);
          line(62, 87, 62, 354, blue, 11);
          mark(line(1082, 87, 1082, 354, blue, 11));
          text(62, 64, "1 Apr", 49, blue, "start");
          text(1082, 64, "30 Sep", 49, blue, "end");
          for (let x = 232; x < 1082; x += 170) line(x, 304, x, 327, white, 6);
          line(1450, 21, 1450, 224, ink, 9);
          path("M1450 21 H1706 L1677 65 L1706 109 H1450 Z", ink);
          text(1567, 80, "6 Dec", 45, white);
          dot(1450, 224, 16, ink);
          if (i) {
            mark(box(1252, 127, 170, 194, paleGold));
            mark(line(1252, 224, 1422, 224, amber, 12));
            mark(dot(1337, 224, 49, amber));
            dot(1337, 224, 31, paper);
            text(1337, 379, "November", 53, amber);
          }
        });
        text(572, 201, "GitHub Enterprise Cloud · github.com + EU", 40, white);
        text(572, 267, "Copilot Business + Enterprise", 43, white);
        text(1477, 157, "Posted", 35, ink, "start");
        text(1167, 286, "Oct", 34, ink);
        if (i) {
          text(1337, 444, "Change outside the period", 38, amber);
          text(62, 421, "Ask for a report that covers November.", 44, ink, "start");
        }
      },
      states: [
        { note: "This is a historical example. The December post does not establish current coverage." },
        { note: "A bridge letter can describe changes in the gap. It cannot extend the auditor’s opinion." },
      ],
      sources: [
        ["GitHub · December 2024 announcement", "https://github.blog/changelog/2024-12-06-the-latest-github-and-github-copilot-soc-reports-are-now-available/"],
        ["GitHub Enterprise Trust Center", "https://ghec.github.trust.page/"],
      ],
    }),
  }),
});
