window.CracktroDeck.slide({
  id: "financial-scope",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-1",
    notes: "What: Follow a synthetic $48,600 payroll run from a service organization’s register to the customer’s wage expense. SOC 1 concerns provider controls relevant to customers’ internal control over financial reporting.\nWhy: The customer could post a perfectly copied but unauthorized raise. Locate the payroll system and relevant control objectives in management’s description, then compare its written assertion with the independent auditor’s opinion.\nWhen: Ask the room to name a mistake that survives a matching total. Before opening the restricted report, check that the reader is provider management, a customer using the service or that customer’s financial statement auditor.",
    ...caseFile({
      kind: "records",
      kicker: "SOC 1 · Restricted to provider management, customers and their auditors",
      ref: "Synthetic · Payroll run 17",
      title: "Payroll reaches the ledger",
      lead: "SOC 1 examines provider controls relevant to customers’ internal control over financial reporting.",
      rows: [
        { label: "Provider · Payroll register", title: "$48,600", detail: "The processor calculates gross pay from the time and pay rates it receives.", tone: "provider" },
        { label: "Customer · General ledger", title: "$48,600", detail: "Finance posts wage expense and reconciles it to the payroll register.", tone: "local" },
      ],
      join: "MATCH",
      states: [
        { note: "The totals agree. Would this comparison catch an unauthorized raise?" },
        { pick: 0, note: "Find the payroll system and its control objectives in the provider’s system description." },
        { pick: 1, note: "A bad rate can reach both records. The customer must also check who approved the rate." },
        { pick: 0, note: "Compare management’s written assertion about the system and control design with the independent auditor’s opinion." },
      ],
      sources: [
        ["AICPA · SOC 1", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-1"],
        ["AICPA · SOC overview, pp. iii–v", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
