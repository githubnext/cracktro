window.CracktroDeck.slide({
  id: "public-report",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-3",
    notes: "What: Sort three requests: a public assurance statement, the auditor’s test results and the identity of one approver. SOC 3 is a general-use report on effectiveness over a period, not a higher tier or a choice of Type 1 and Type 2.\nWhy: SOC 3 omits the detailed controls, tests and results a permitted reviewer can inspect in a relevant SOC 2 Type 2 report. Omitted results do not mean there were no exceptions.\nWhen: Ask which document belongs on a public trust page. Before sharing, read the use terms. For the named change, ask the system owner to preserve the dated approval record rather than forwarding a restricted report.",
    ...caseFile({
      kicker: "SOC 3 · Distribution",
      ref: "Public or restricted?",
      title: "The public report omits test results",
      lead: "SOC 3 covers a period. It isn’t a higher tier, and there is no Type 1 or Type 2 choice.",
      sceneLabel: "SOC 3 contains management’s assertion and the independent opinion, not detailed tests. Intended users can request SOC 2 Type 2 for test results. A named change needs a separate, dated approval record.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, paleGold, white }) {
        const shift = i === 2 ? 0 : 241;
        const left = 38 + shift;
        const right = 627 + shift;
        focus(() => {
          for (const [x, title] of [[left, "SOC 3"], [right, "SOC 2 Type 2"]]) {
            const open = x === right && i > 0;
            const color = x === left || open ? blue : ink;
            const height = open ? 365 : 207;
            for (const offset of [24, 12, 0]) {
              box(x + offset, 73 - offset, 491, height, color, 6);
              box(x + offset + 5, 78 - offset, 481, height - 10, white, 3);
            }
            box(x, 73, 491, 79, color);
            text(x + 245, 132, title, 53, white);
            if (x === right && !open) {
              box(x, 150, 491, 130, ink);
              path(`M${x + 211} 203 v-12 a34 34 0 1 1 68 0 v12`, "none", white, 12);
              box(x + 192, 199, 106, 61, white, 9);
              dot(x + 245, 227, 11, ink);
              continue;
            }
            for (const y of [175, 236]) dot(x + 24, y, 8, color);
            if (open) {
              box(x + 5, 280, 481, 153, paleBlue);
              line(x + 5, 280, x + 486, 280, blue, 5, true);
              text(x + 245, 393, "Tests and results", 45, blue);
            }
          }
          if (i === 2) {
            line(1186, 33, 1186, 437, ink, 4, true);
            box(1216, 83, 477, 62, amber, 30);
            path("M1241 115 H1668 V420 l-61 -24 -61 24 -61 -24 -61 24 -61 -24 -61 24 -61 -24 Z", paleGold, amber, 6);
            text(1454, 200, "Approval", 56, amber);
          }
        });
        text(left + 245, 34, "General use", 35, blue);
        text(right + 245, 34, "Restricted use", 35, ink);
        for (const x of [left, right]) {
          if (x === right && !i) continue;
          text(x + 260, 202, "Provider’s assertion", 40);
          text(x + 260, 254, "Auditor’s opinion", 40);
        }
        text(left + 245, 364, "No test details", 43, blue);
        if (i) text(right + 245, 335, "Detailed controls", 38, blue);
        else text(right + 245, 364, "What else is inside?", 40);
        if (i === 2) {
          text(1454, 56, "Approval system", 37, amber);
          line(1275, 227, 1634, 227, amber, 4, true);
          for (const [index, label] of ["Change ID", "Reviewer", "Time"].entries()) {
            text(1282, 273 + 48 * index, label, 37, ink, "start");
            line(1500, 276 + 48 * index, 1634, 276 + 48 * index, amber, 4);
          }
        }
      },
      states: [
        { note: "A buyer asks whether any sampled approvals were missing. Can the public report answer?" },
        { note: "No. SOC 3 omits tests and results. Ask for the relevant SOC 2 Type 2 if you are an intended reader." },
        { note: "Who approved one particular change? Even a detailed report may never mention that change." },
      ],
      sources: [
        ["AICPA · SOC 3", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-3"],
        ["AICPA · Report contents, pp. iv–vi", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
