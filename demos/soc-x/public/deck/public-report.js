window.CracktroDeck.slide({
  id: "public-report",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-3",
    notes: "What: Sort three requests: a public assurance statement, the auditor’s test results and the identity of one approver. SOC 3 is a general-use report on effectiveness over a period, not a higher tier or a choice of Type 1 and Type 2.\nWhy: SOC 3 omits the detailed controls, tests and results a permitted reviewer can inspect in a relevant SOC 2 Type 2 report. Omitted results do not mean there were no exceptions.\nWhen: Ask which document belongs on a public trust page. Before sharing, read the use terms. For the named change, ask the system owner to preserve the dated approval record rather than forwarding a restricted report.",
    ...caseFile({
      kind: "records",
      kicker: "SOC 3 · Distribution",
      ref: "Public or restricted?",
      title: "The public report omits test results",
      lead: "SOC 3 covers a period. It isn’t a higher tier, and there is no Type 1 or Type 2 choice.",
      rows: [
        { label: "General use", title: "SOC 3", detail: "Share the provider’s assertion and the independent opinion for the stated period.", tone: "provider" },
        { label: "Restricted use", title: "SOC 2 Type 2", detail: "Request the detailed controls, the auditor’s tests and their results.", tone: "provider" },
        { label: "Specific change", title: "Approval record", detail: "Find the change identifier, reviewer and time in the system that recorded approval.", tone: "local", from: 2 },
      ],
      states: [
        { pick: 0, note: "A buyer asks whether any sampled approvals were missing. Can the public report answer?" },
        { pick: 1, note: "No. SOC 3 omits tests and results. Ask for the relevant SOC 2 Type 2 if you are an intended reader." },
        { pick: 2, note: "Who approved one particular change? Even a detailed report may never mention that change." },
      ],
      sources: [
        ["AICPA · SOC 3", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-3"],
        ["AICPA · Report contents, pp. iv–vi", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
