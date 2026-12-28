window.CracktroDeck.slide({
  id: "scope-window",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: GitHub’s 6 December 2024 announcement named Enterprise Cloud on github.com and in the EU, plus Copilot Business and Enterprise, for 1 April through 30 September 2024. This is historical public scope only.\nWhy: Compare your deployment, features and reliance dates with the latest applicable report. Check selected criteria, exclusions and carved-out providers, then map test procedures and any exceptions to your risks. No GitHub finding is asserted here.\nWhen: If the period ends too soon, seek a subsequent report. A bridge letter can describe management’s account of intervening changes; it cannot extend the auditor’s testing or opinion.",
    ...caseFile({
      kind: "records",
      kicker: "GitHub · Historical example",
      ref: "Announcement · 6 Dec 2024",
      title: "The announcement came after the test period",
      lead: "Which date tells you whether a November change fell inside the period?",
      rows: [
        { tone: "provider", label: "Announced period · 2024", title: "1 Apr – 30 Sep", detail: "GitHub Enterprise Cloud on github.com and in the EU, plus Copilot Business and Enterprise." },
        { tone: "provider", label: "November 2024 · outside", title: "Ask for the next report", detail: "Match your service and region. Check exclusions, the opinion and any test exceptions.", from: 1 },
      ],
      states: [
        { pick: 0, note: "This is a historical example. The December post does not establish current coverage." },
        { pick: 1, note: "A bridge letter can describe changes in the gap. It cannot extend the auditor’s opinion." },
      ],
      sources: [
        ["GitHub · December 2024 announcement", "https://github.blog/changelog/2024-12-06-the-latest-github-and-github-copilot-soc-reports-are-now-available/"],
        ["GitHub Enterprise Trust Center", "https://ghec.github.trust.page/"],
      ],
    }),
  }),
});
