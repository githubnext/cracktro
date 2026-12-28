window.CracktroDeck.slide({
  id: "report-family",
  scope: true,
  build: ({ caseFile }) => ({
    group: "reports",
    notes: "What: SOC 1 covers provider controls relevant to customers’ internal control over financial reporting. SOC 2 gives specified readers detail about controls against applicable Trust Services Criteria. SOC 3 offers general-use assurance against those criteria.\nWhy: A payroll provider can face all three requests. Finance wants to understand the figures in its accounts, a security reviewer needs control detail and a prospect wants a shareable opinion.\nWhen: Ask the room to route each request before advancing. Read the report’s use restrictions before forwarding it, even for a general-use report.",
    ...caseFile({
      kind: "table",
      kicker: "Choosing a report",
      title: "Who needs the report?",
      lead: "Three requests can land on the same provider’s desk.",
      columns: ["Report", "Reader", "Question"],
      rows: [
        { tone: "provider", label: "SOC 1", title: "Finance and its auditors", detail: "Which payroll controls affect our financial reporting?" },
        { tone: "provider", label: "SOC 2", title: "Security reviewer", detail: "How does the provider control access to our data?" },
        { tone: "provider", label: "SOC 3", title: "General public", detail: "What assurance can we share without the control details?" },
      ],
      states: [
        { pick: 0, note: "Could an error reach the financial statements? Start with SOC 1." },
        { pick: 1, note: "Reviewing GitHub’s security controls? Request SOC 2 and check its scope." },
        { pick: 2, note: "Need a public overview? Look for a general-use SOC 3 report." },
      ],
      sources: [
        ["AICPA · SOC suite", "https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services"],
        ["AICPA · SOC overview, pp. iii–iv", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
