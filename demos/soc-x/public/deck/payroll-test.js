window.CracktroDeck.slide({
  id: "payroll-test",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-1",
    notes: "What: In this synthetic SOC 1 Type 2 example, the processor must reconcile each register to the customer’s approved batch before release. One of 25 sampled runs lacks the reviewer’s sign-off.\nWhy: The objective is accurate processing of authorized pay. A missing sign-off is an exception to the control test, not proof of an incorrect payment or a verdict on the entire report.\nWhen: Pause before revealing the result. Ask what evidence would show the review happened on time. Check whether the affected run was ours, seek alternative evidence, and compare our own approvals and ledger reconciliation.",
    ...caseFile({
      kind: "table",
      kicker: "SOC 1 · Control testing",
      ref: "Synthetic · Type 2 sample",
      title: "A match can hide a missing review",
      lead: "Did the processor check the payroll against the customer’s approved batch before releasing it?",
      columns: ["Report entry", "Payroll example", "Evidence to look for"],
      rows: [
        { label: "Objective", title: "Process authorized pay accurately.", detail: "The customer approves rates and submits a batch total.", tone: "local" },
        { label: "Provider control", title: "Reconcile before release.", detail: "A reviewer checks the approved total against the register, resolves gaps and signs.", tone: "provider" },
        { label: "Auditor’s test", title: "Inspect 25 payroll runs.", detail: "Compare totals and check each reviewer’s sign-off against the release time.", from: 1 },
        { label: "Exception", title: "Run 17: no sign-off.", detail: "All 25 totals matched. One run lacked the required evidence of review.", from: 2 },
      ],
      states: [
        { pick: 1, note: "Type 1 addresses the system description and control design as of a date. Did the review actually happen?" },
        { pick: 2, note: "Type 2 adds operating effectiveness over a period. If every total matches, does the test pass?" },
        { pick: 3, note: "The missing sign-off is a test exception. It does not tell us whether anyone was overpaid." },
        { pick: 0, note: "Check the customer’s rate approvals and ledger reconciliation for run 17. Ask who reviewed it and when." },
      ],
      sources: [
        ["AICPA · SOC 1", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-1"],
        ["AICPA · Type 1 and Type 2, pp. iv–v", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
