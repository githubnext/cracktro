window.CracktroDeck.slide({
  id: "title",
  scope: true,
  build: ({ caseFile }) => ({
    group: "cover",
    notes: "What: System and Organization Controls reports give an independent auditor’s opinion about controls. GitHub Enterprise Cloud is our case.\nWhy: A vendor reviewer needs to assess the service. An engineer investigating a release needs to reconstruct what happened in a repository.\nWhen: Ask which document the audience would open first. Hold the answer until they hear the request.",
    ...caseFile({
      kind: "cover",
      kicker: "GitHub Enterprise Cloud",
      title: "SOC-x",
      lead: "System and Organization Controls",
      ref: "GitHub · SOC 2",
      states: [{ note: "Can GitHub’s SOC 2 report tell you who pushed a change?" }],
      sources: [
        ["AICPA · SOC suite", "https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services"],
      ],
    }),
  }),
});
