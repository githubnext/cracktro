window.CracktroDeck.slide({
  id: "public-assurance",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-3",
    notes: "What: Read a synthetic SOC 3 example for a hosted file vault. The security commitment concerns access to hosted files; the desktop app is outside the system boundary.\nWhy: Provider management asserts that controls were effective throughout the period based on applicable Trust Services Criteria. The independent auditor gives an opinion on whether that assertion is fairly stated, not a guarantee against incidents.\nWhen: Ask whether this report covers a file copied to a laptop. Reveal the boundary before discussing the opinion. Have the audience name the system, commitment, criteria and dates before repeating the claim.",
    ...caseFile({
      kind: "spotlight",
      kicker: "SOC 3 · General use",
      ref: "Synthetic · File vault",
      title: "Which files does the opinion cover?",
      lead: "A provider offers a hosted vault and a desktop app. Can you cite the same report for both?",
      rows: [
        { label: "Service commitment", title: "Limit access to files", detail: "The provider promises that only authorized users can open files in its hosted vault.", tone: "provider" },
        { label: "System boundary", title: "Hosted vault only", detail: "The sign-in service and hosted storage are in scope. The desktop app and local copies are outside it.", tone: "provider" },
        { label: "Management’s assertion", title: "January to June", detail: "Management says controls were effective throughout the period under the applicable security criteria.", tone: "provider" },
        { label: "Independent opinion", title: "Is the assertion fair?", detail: "The auditor gives an opinion on whether management’s assertion is fairly stated in all material respects." },
      ],
      states: [
        { pick: 0, note: "Predict what happens to that promise when someone saves a copy on a laptop." },
        { pick: 1, note: "The report stops at the hosted vault. Look for separate evidence about the desktop app." },
        { pick: 2, note: "Check which Trust Services Criteria apply. Here the claim concerns security, not uptime." },
        { pick: 3, note: "Read the actual opinion. Even a favorable one cannot extend the system boundary or the dates." },
      ],
      sources: [
        ["AICPA · SOC 3", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-3"],
        ["AICPA · General use, pp. iv and vi", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
