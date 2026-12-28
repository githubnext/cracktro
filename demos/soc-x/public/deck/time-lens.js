window.CracktroDeck.slide({
  id: "time-lens",
  scope: true,
  build: ({ caseFile }) => ({
    group: "reports",
    notes: "What: For SOC 1 and SOC 2, Type 1 examines the system description and control design as of a date. Type 2 also examines operating effectiveness throughout a period. The January dates are synthetic.\nWhy: A review rule can look sound on the 16th even if someone bypassed it on the 7th. Period coverage alone does not tell you whether the auditor examined an individual change.\nWhen: Ask the audience to find the dates in the opinion, not the publication date. Move the marker back to the 7th, then forward to the 25th. Ask what evidence they still need.",
    ...caseFile({
      kind: "timeline",
      kicker: "SOC 1 and SOC 2",
      ref: "Synthetic dates",
      title: "One date or a whole month?",
      lead: "A provider requires code review. What did the auditor examine?",
      axis: ["1 Jan", "16 Jan", "31 Jan"],
      rows: [
        { tone: "provider", label: "Type 1 · As of", title: "Control design", start: 50, detail: "16 Jan" },
        { tone: "provider", label: "Type 2 · Throughout", title: "Design and operation", start: 0, end: 100, detail: "1–31 Jan" },
      ],
      states: [
        { pick: 0, mark: 50, note: "On 16 Jan, could the rule prevent an unreviewed change?" },
        { pick: 1, mark: 20, note: "Did the rule work as far back as 7 Jan? Only the Type 2 period reaches back that far." },
        { pick: 1, mark: 80, note: "Did the auditor test the 25 Jan push? The dates alone can’t tell you." },
      ],
      sources: [
        ["AICPA · SOC overview, pp. iv–v", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
