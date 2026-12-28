window.CracktroDeck.slide({
  id: "trust-services",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Apply the five Trust Services categories to a synthetic release service.\nWhy: A secure service can still deliver the wrong build or mishandle personal information.\nWhen: Ask which category covers a missing release before revealing processing integrity.",
    ...caseFile({
      kind: "table",
      kicker: "SOC 2 · Trust Services Criteria",
      ref: "Synthetic example · Release service",
      title: "Which promise are you relying on?",
      lead: "Security uses the common criteria. Each other category adds criteria only when the report includes it.",
      columns: ["Category", "What matters", "Example question for the release service"],
      rows: [
        { label: "Security", title: "Prevent unauthorized access, disclosure or damage", detail: "Can an outsider trigger a deployment?", tone: "provider" },
        { label: "Availability", title: "Access when promised", detail: "Can customers deploy during the agreed hours?", tone: "provider", from: 1 },
        { label: "Processing integrity", title: "Complete, valid, accurate, timely and authorized processing", detail: "Did each accepted request deploy the right build once, on time?", tone: "provider", from: 2 },
        { label: "Confidentiality", title: "Protect designated secrets", detail: "Who can read a private build manifest?", tone: "provider", from: 3 },
        { label: "Privacy", title: "Handling of personal information", detail: "Why keep a reviewer’s email address?", tone: "provider", from: 4 },
      ],
      states: [
        { pick: 0, note: "Read the categories in the opinion. What if authorized users cannot reach the service?" },
        { pick: 1, note: "The service is reachable, but an accepted request vanishes. Which promise failed?" },
        { pick: 2, note: "Even online services lose requests. Compare accepted requests with completed releases." },
        { pick: 3, note: "Protect information designated confidential through disposal, even if it contains no personal data." },
        { pick: 4, note: "Check collection, use, sharing and disposal of personal data, even if nobody leaked it." },
      ],
      sources: [["AICPA · Trust Services Criteria", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
