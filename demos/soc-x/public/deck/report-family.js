window.CracktroDeck.slide({
  id: "report-family",
  scope: true,
  build: ({ caseFile }) => ({
    group: "reports",
    notes: "What: SOC 1 covers provider controls relevant to customers’ internal control over financial reporting. SOC 2 gives specified readers detail about controls against applicable Trust Services Criteria. SOC 3 offers general-use assurance against those criteria.\nWhy: A payroll provider can face all three requests. Finance wants to understand the figures in its accounts, a security reviewer needs control detail and a prospect wants a shareable opinion.\nWhen: Ask the room to route each request before advancing. Read the report’s use restrictions before forwarding it, even for a general-use report.",
    ...caseFile({
      kicker: "Choosing a report",
      title: "The numbers aren’t levels",
      lead: "One payroll provider, three requests. Choose the report by the reader’s question.",
      sceneLabel: "Three parallel routes from one provider: SOC 1 for finance and its auditors, SOC 2 for a security reviewer who needs control details, and SOC 3 for a general reader who needs a shareable opinion.",
      scene({ i, box, line, text, dot, path, focus, mark, ink, blue, paleBlue, white }) {
        const routes = [285, 860, 1435];
        focus(() => {
          routes.forEach((x, index) => {
            const active = index === i;
            const color = active ? blue : ink;
            const route = path(`M860 48 Q${x} 48 ${x} 109`, "none", color, active ? 15 : 5);
            if (active) {
              mark(route);
              path(`M${x - 23} 94 h46 l-23 29 Z`, blue);
              mark(dot(x, 216, 91, paleBlue));
            }
            text(x, 332, `SOC ${index + 1}`, 52, color);
          });
          box(684, 7, 352, 80, blue, 40);
          text(860, 60, "One provider", 39, white);

          const ledger = i === 0 ? blue : ink;
          box(196, 151, 178, 126, ledger, 10);
          box(207, 180, 156, 86, white);
          line(305, 180, 305, 266, ledger, 7);
          for (const y of [208, 237]) line(207, y, 363, y, ledger, 6);
          for (const x of [224, 346]) line(x, 137, x, 166, ledger, 13);

          const access = i === 1 ? blue : ink;
          line(887, 237, 942, 287, access, 27);
          dot(847, 202, 74, access);
          dot(847, 202, 60, white);
          path("M824 202 V187 a23 23 0 0 1 46 0 V202", "none", access, 11);
          box(810, 194, 74, 45, access, 5);
          dot(847, 215, 8, white);

          const broadcast = i === 2 ? blue : ink;
          path("M1350 185 H1400 L1481 142 V276 L1400 234 H1350 Z M1367 232 L1383 290 H1416 L1398 232 Z", broadcast);
          for (const y of [162, 210, 258]) line(1502, 210 + (y - 210) / 2, 1540, y, broadcast, 12);
        });
        ["Finance and its auditors", "Security reviewer", "General public"].forEach((reader, index) => {
          text(routes[index], 391, reader, 36);
          text(routes[index], 445, ["Payroll in the accounts", "Access controls in detail", "Shareable opinion"][index], 32, blue, "middle", 550);
        });
      },
      states: [
        { note: "Could an error reach the financial statements? Start with SOC 1." },
        { note: "Reviewing GitHub’s security controls? Request SOC 2 and check its scope." },
        { note: "Need a public overview? Look for a general-use SOC 3 report." },
      ],
      sources: [
        ["AICPA · SOC suite", "https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services"],
        ["AICPA · SOC overview, pp. iii–iv", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
