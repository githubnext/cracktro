window.CracktroDeck.slide({
  id: "payroll-test",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-1",
    notes: "What: In this synthetic SOC 1 Type 2 example, the processor must reconcile each register to the customer’s approved batch before release. One of 25 sampled runs lacks the reviewer’s sign-off.\nWhy: The objective is accurate processing of authorized pay. A missing sign-off is an exception to the control test, not proof of an incorrect payment or a verdict on the entire report.\nWhen: Pause before revealing the result. Ask what evidence would show the review happened on time. Check whether the affected run was ours, seek alternative evidence, and compare our own approvals and ledger reconciliation.",
    ...caseFile({
      kicker: "SOC 1 · Control testing",
      ref: "Synthetic · Type 2 sample",
      title: "Matching totals don’t prove review",
      lead: "Did the processor check the payroll against the customer’s approved batch before releasing it?",
      sceneLabel: "The processor must reconcile each approved batch to the register and sign before release. In 25 sampled runs all totals agree. Run 17 has matching $48,600 amounts but an empty sign-off line, not proof of an overpayment.",
      scene({ i, box, line, text, dot, path, focus, mark, ink, blue, amber, paleBlue, paleGold, white }) {
        const result = i >= 2;
        const accent = result ? amber : blue;
        if (!i) {
          focus(() => {
            line(174, 176, 1532, 176, ink, 13);
            [271, 860, 1449].forEach((x, index) => {
              dot(x, 176, 129, index ? blue : amber);
              dot(x, 176, 110, white);
            });
            path("M204 172 l47 49 87 -100", "none", amber, 24);
            for (const y of [153, 199]) line(799, y, 921, y, blue, 22);
            mark(path("M1375 220 q72 -153 83 -109 t-42 97 q66 -72 56 -17 t57 -16", "none", blue, 13));
            line(1375, 242, 1523, 242, blue, 7);
            text(271, 377, "Approve", 60, amber);
            text(860, 377, "Reconcile", 60, blue);
            text(1449, 377, "Sign", 60, blue);
          });
          text(271, 440, "Customer’s rates and batch", 36);
          text(860, 440, "Resolve any differences", 36);
          text(1449, 440, "Before releasing pay", 36);
          return;
        }
        focus(() => {
          if (result) {
            path("M250 278 L819 86 V426 L250 344 Z", paleGold);
            for (const [y, end] of [[278, 86], [344, 426]]) line(250, y, 819, end, amber, 4);
          }
          for (let n = 0; n < 25; n++) {
            const x = 28 + (n % 5) * 148;
            const y = 47 + Math.floor(n / 5) * 77;
            const missing = result && n === 16;
            box(x, y, 127, 65, missing ? amber : blue, 6);
            box(x + 5, y + 5, 117, 55, missing ? paleGold : white, 3);
            for (const offset of [24, 40]) line(x + 15, y + offset, x + 49, y + offset, blue, 8);
            if (result) line(x + 62, y + 46, x + 111, y + 46, missing ? amber : ink, 4);
            else mark(box(x + 62, y + 14, 49, 37, paleBlue, 4));
            if (result && !missing) mark(path(`M${x + 62} ${y + 39} q28 -50 20 -7 t26 -10`, "none", blue, 6));
          }
          box(815, 32, 879, 394, accent, 12);
          box(822, 112, 865, 307, result ? white : paleBlue);
          text(1254, 89, result ? "Run 17" : "25 sampled runs", 51, white);
          text(1254, 249, result ? "$48,600 = $48,600" : "Totals match", 65, ink);
          line(1170, 341, 1623, 341, accent, 6, true);
        });
        text(1075, 155, "Approved batch", 31, amber);
        text(1434, 155, "Payroll register", 31, blue);
        text(869, 333, "Reviewer", 44, ink, "start");
        text(1395, 321, result ? "No sign-off" : "Signed in time?", 41, accent);
        const followUp = i === 3 ? "Check rate approvals and the ledger." : "All 25 totals match.";
        text(1254, 395, result ? followUp : "Check against release time.", 36);
      },
      states: [
        { note: "Type 1 addresses the system description and control design as of a date. Did the review actually happen?" },
        { note: "Type 2 adds operating effectiveness over a period. If every total matches, does the test pass?" },
        { note: "The missing sign-off is a test exception. It does not tell us whether anyone was overpaid." },
        { note: "Check the customer’s rate approvals and ledger reconciliation for run 17. Ask who reviewed it and when." },
      ],
      sources: [
        ["AICPA · SOC 1", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-1"],
        ["AICPA · Type 1 and Type 2, pp. iv–v", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
