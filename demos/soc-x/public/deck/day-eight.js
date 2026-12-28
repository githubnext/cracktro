window.CracktroDeck.slide({
  id: "day-eight",
  scope: true,
  build: ({ caseFile }) => ({
    group: "question",
    notes: "What: In this synthetic case, a reviewer calls eight days after our team shipped change #418. They want the account that pushed the code and the reviewer who approved it.\nWhy: A commit author, a pushing account and an approving reviewer can all differ. A review may even cover an earlier revision. Match the repository and commit before naming anyone.\nWhen: Ask for a prediction before the first advance. Let the audience choose one record for each question and say what they would report if one record were missing.",
    ...caseFile({
      kind: "records",
      kicker: "Synthetic case · GitHub",
      ref: "Change #418",
      title: "Eight days later",
      lead: "Our team shipped change #418 to production. Now a reviewer calls.",
      rows: [
        { tone: "local", label: "Git push", title: "Who pushed it?", detail: "Which account sent the commit to the repository?" },
        { tone: "local", label: "Pull request review", title: "Who approved it?", detail: "Which reviewer signed off on that revision?" },
      ],
      states: [
        { note: "You have GitHub’s SOC 2 report. Can you answer both questions?" },
        { pick: 0, note: "The commit names an author. Did that account push it?" },
        { pick: 1, note: "You found an approval. Did another push come after it?" },
      ],
      sources: [
        ["AICPA · What a SOC report covers", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
