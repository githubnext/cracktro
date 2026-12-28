window.CracktroDeck.slide({
  id: "day-eight",
  scope: true,
  build: ({ caseFile }) => ({
    group: "question",
    notes: "What: In this synthetic case, a reviewer calls eight days after our team shipped change #418. They want the account that pushed the code and the reviewer who approved it.\nWhy: A commit author, a pushing account and an approving reviewer can all differ. A review may even cover an earlier revision. Match the repository and commit before naming anyone.\nWhen: Ask for a prediction before the first advance. Let the audience choose one record for each question and say what they would report if one record were missing.",
    ...caseFile({
      kicker: "Synthetic case · GitHub",
      ref: "Change #418",
      title: "One change, two records to find",
      lead: "Eight days after we shipped change #418 to production, a reviewer calls.",
      sceneLabel: "Change #418 branches into two questions. The push event identifies the account; the pull request review identifies the approver. A later push could leave the approval on an earlier revision.",
      scene({ i, line, text, dot, path, focus, mark, ink, amber, paleGold, white }) {
        focus(() => {
          line(35, 230, 530, 230, ink, 18);
          for (const [index, y] of [120, 340].entries()) {
            const active = !i || i === index + 1;
            const color = active ? amber : ink;
            const branch = path(`M520 230 H675 C795 230 735 ${y} 860 ${y} H960`, "none", color, active ? 18 : 7);
            if (active) mark(branch);
            dot(1000, y, 92, color);
            dot(1000, y, 83, active ? paleGold : white);
            dot(1000, y - 24, 36, color);
            path(`M942 ${y + 49} q58 -75 116 0 q-58 60 -116 0`, color);
            text(1000, y - 8, "?", 47, white);
          }
          dot(510, 230, 135, ink);
          text(510, 253, "#418", 74, white);
          if (i === 2) {
            dot(143, 230, 62, amber);
            path("M112 229 l22 22 42 -48", "none", white, 13);
          }
        });
        text(510, 419, "Shipped revision", 39);
        text(1130, 114, "Who pushed it?", 57, ink, "start");
        text(1130, 173, i === 1 ? "The author may differ." : "Account in the push event", 37, amber, "start");
        text(1130, 334, "Who approved it?", 57, ink, "start");
        text(1130, 393, i === 2 ? "Which revision did they see?" : "Reviewer on the pull request", 37, amber, "start");
        if (i === 2) {
          text(143, 136, "Approval", 38, amber);
          text(510, 65, "Later push?", 45, amber);
        }
      },
      states: [
        { note: "You have GitHub’s SOC 2 report. Can you answer both questions?" },
        { note: "The commit names an author. Did that account push it?" },
        { note: "You found an approval. Did another push come after it?" },
      ],
      sources: [
        ["AICPA · What a SOC report covers", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
