window.CracktroDeck.slide({
  id: "governance",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Trace the first five common criteria groups through a synthetic approval policy.\nWhy: A rule in a repository cannot show who owns the risk or who follows up on misses.\nWhen: Pause at monitoring and ask what would show that a fix actually worked.",
    ...caseFile({
      kind: "table",
      kicker: "SOC 2 · Common criteria (CC1–CC5)",
      ref: "Synthetic example · Release service",
      title: "Who owns the approval rule?",
      lead: "Follow one risk: a developer could release their own change without a second pair of eyes.",
      columns: ["Question", "Common criteria group", "Possible evidence"],
      rows: [
        { label: "Who owns it?", title: "CC1 · Control environment", detail: "Owner’s charter and oversight minutes", tone: "provider" },
        { label: "Who knows?", title: "CC2 · Information and communication", detail: "Dated notice and reviewer acknowledgments", tone: "provider" },
        { label: "What could fail?", title: "CC3 · Risk assessment", detail: "Risk review of self-approval in urgent fixes", tone: "provider" },
        { label: "Who checks?", title: "CC4 · Monitoring activities", detail: "Missed reviews, assigned fixes and retests", tone: "provider" },
        { label: "What stops it?", title: "CC5 · Control activities", detail: "Policy and a test that blocks self-approval", tone: "provider" },
      ],
      states: [
        { pick: [0, 1], note: "A named owner and a notice show responsibility and communication. Can the rule fail?" },
        { pick: 2, note: "Try the urgent release path. Did the team consider how it could bypass review?" },
        { pick: 3, note: "A closed ticket says someone marked it done. Find the retest that shows the fix worked." },
        { pick: 4, note: "This team chose a second reviewer. The criteria do not prescribe that exact workflow." },
      ],
      sources: [["AICPA · Common criteria CC1–CC5", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
