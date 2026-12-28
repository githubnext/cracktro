window.CracktroDeck.slide({
  id: "operations",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Inspect four kinds of operational evidence for a synthetic release service.\nWhy: Permission, detection, change approval and supplier oversight answer different questions.\nWhen: Ask which record can establish approval before opening change management.",
    ...caseFile({
      kind: "spotlight",
      kicker: "SOC 2 · Common criteria (CC6–CC9)",
      ref: "Synthetic example · Release service",
      title: "Permission is not approval",
      lead: "An engineer had access to production. Which record tells us someone approved the build?",
      rows: [
        { label: "CC6 · Logical and physical access", title: "Who could deploy?", detail: "Compare approved roles with actual permissions and revocations. For the server room, compare badge grants with the authorized roster.", tone: "provider" },
        { label: "CC7 · System operations", title: "Who noticed trouble?", detail: "Follow an unusual deployment alert into the incident record. Check the investigation, response and evidence of recovery.", tone: "provider" },
        { label: "CC8 · Change management", title: "Who approved this build?", detail: "Match the reviewed revision and test results to the deployed build. Compare the reviewer’s decision time with the deployment time.", tone: "provider" },
        { label: "CC9 · Risk mitigation", title: "What if the host fails?", detail: "Inspect the provider’s assessment of the host and a recovery exercise. Did the team address the gaps it found?", tone: "provider" },
      ],
      states: [
        { pick: 0, note: "An access grant says what an engineer could do, not what anyone reviewed." },
        { pick: 1, note: "An alert can show that a release happened. It cannot stand in for the reviewer’s decision." },
        { pick: 2, note: "Check the revision. Approval for an earlier version might not cover the build that shipped." },
        { pick: 3, note: "The host’s controls may sit outside this report. The provider still has to manage that dependency." },
      ],
      sources: [["AICPA · Common criteria CC6–CC9", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
