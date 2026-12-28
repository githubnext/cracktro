window.CracktroDeck.slide({
  id: "exception",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Test a synthetic what-if for change #418, not a GitHub finding.\nWhy: A late approval is an exception to this control, not an automatic verdict on the entire system.\nWhen: Let the audience predict the result before showing the first approval time and then the opinion question.",
    ...caseFile({
      kind: "records",
      kicker: "SOC 2 · Type 2 test of controls",
      ref: "Synthetic what-if · Change #418",
      title: "Would this release pass the test?",
      lead: "This team requires independent approval before deployment. The auditor samples 3 of 12 routine releases.",
      rows: [
        { label: "#418 · Deployment log", title: "10:02", detail: "Build B went live. The other two sampled releases had timely approval.", tone: "provider" },
        { label: "#418 · First approval", title: "10:09", detail: "An independent reviewer approved build B seven minutes after it went live.", from: 1, tone: "provider" },
        { label: "Test result · CC8", title: "1 exception in 3", detail: "This release failed the timing rule. The overall opinion is a separate judgment.", from: 2 },
      ],
      states: [
        { pick: 0, note: "All times use the same clock. What timestamp would you need to see?" },
        { pick: 1, note: "The reviewer and build match. Does approval after the fact meet this control?" },
        { pick: 2, note: "No. Read the opinion. Consider the risk, other controls and how far the problem extends." },
      ],
      sources: [
        ["AICPA · Example Type 2 report", "https://www.aicpa-cima.com/resources/download/illustrative-soc-2-r-report-with-description-and-assertion"],
        ["AICPA · Change management CC8", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"],
      ],
    }),
  }),
});
