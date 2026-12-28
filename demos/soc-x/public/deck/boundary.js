window.CracktroDeck.slide({
  id: "boundary",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Follow a synthetic release service from customer promise to Type 2 opinion.\nWhy: Naming a hosting company does not tell us whether the auditor examined its controls.\nWhen: Ask who checks the host before revealing the two methods.",
    ...caseFile({
      kind: "spotlight",
      kicker: "SOC 2 · Type 2 report",
      ref: "Synthetic example · Release service",
      title: "Whose controls did the auditor test?",
      lead: "A release service promises to prevent unauthorized deployments. It rents its servers from a host.",
      rows: [
        { label: "Service commitment", title: "Only authorized releases", detail: "The provider translates that customer promise into a system requirement: the deployer must verify approval for the exact build.", tone: "provider" },
        { label: "System description", title: "Follow the build", detail: "Management describes the people, procedures, software, infrastructure and data behind the service. Locate the handoff to the host.", tone: "provider" },
        { label: "Subservice organization", title: "Look up the method", detail: "Carve-out excludes the host’s controls from this examination. Inclusive brings its relevant controls into the description and the auditor’s tests.", tone: "provider" },
        { label: "Management’s assertion", title: "The provider’s claim", detail: "Management says the description presents the system as designed and implemented, and its controls were suitably designed and operated effectively throughout the period.", tone: "provider" },
        { label: "Auditor’s opinion", title: "An independent conclusion", detail: "The auditor weighs the evidence on the description, control design and operating effectiveness. Read the exact scope and any qualifications." },
      ],
      states: [
        { pick: 0, note: "Which parts of the release path does the report cover?" },
        { pick: 1, note: "The host appears in the description. Does that put its physical access controls in scope?" },
        { pick: 2, note: "With a carve-out, check how the provider monitors the host and seek separate evidence." },
        { pick: 3, note: "Check what management assumes customers do, such as keeping the approver list current." },
        { pick: 4, note: "The opinion offers reasonable assurance within scope. It cannot name a release approver." },
      ],
      sources: [
        ["AICPA · Description criteria DC 200", "https://assets.ctfassets.net/rb9cdnjh59cm/1vCduR1U2OnhIvFFaDBjMv/836050054707e9afb65adeb30d2e95d8/92317096_dc_section_200_clean_version.pdf"],
        ["AICPA · Example Type 2 report", "https://www.aicpa-cima.com/resources/download/illustrative-soc-2-r-report-with-description-and-assertion"],
      ],
    }),
  }),
});
