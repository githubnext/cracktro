window.CracktroDeck.slide({
  id: "find-report",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: In GitHub Enterprise Cloud, open the organization’s Settings, then Compliance. GitHub lists both SOC 1 Type 2 and SOC 2 Type 2. Use the Enterprise Trust Center or ask an authorized owner if you lack access.\nWhy: A security reviewer needs the relevant system description, opinion and tests, not just a public announcement. Respect the report’s use and distribution restrictions.\nWhen: Before relying on any test, record the report title, service, period and retrieval date in a restricted review file.",
    ...caseFile({
      kicker: "GitHub Enterprise Cloud",
      title: "Open SOC 2 Type 2 and read the opinion",
      lead: "You’re reviewing how GitHub protects your code. Which document do you open?",
      sceneLabel: "In your organization’s Settings, open Compliance. SOC 1 Type 2 concerns financial reporting. For security, open SOC 2 Type 2 and check the auditor’s opinion, scope, dates and qualifications.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, paper, paleBlue, white }) {
        text(22, 155, "Your organization", 37, ink, "start");
        path("M8 180 H521 L568 230 L521 280 H8 Z", blue);
        path("M210 180 L253 230 L210 280", "none", paper, 7);
        text(117, 245, "Settings", 42, white);
        text(391, 245, "Compliance", 41, white);
        focus(() => {
          const security = i ? blue : ink;
          path("M575 230 H628 V108 H706", "none", ink, 8);
          path("M575 230 H628 V348 H706", "none", security, i ? 15 : 8);
          dot(628, 230, 15, security);
          for (const [y, label, tone] of [[108, "SOC 1 Type 2", ink], [348, "SOC 2 Type 2", security]]) {
            path(`M706 ${y-72} h78 l34 34 v110 h-112 Z`, tone);
            path(`M784 ${y-72} v34 h34 Z`, paleBlue);
            for (const dy of [-14, 10, 34]) line(729, y + dy, 795, y + dy, white, 7);
            text(850, y - 3, label, 48, tone, "start");
          }
          if (i) line(830, 422, 1173, 422, blue, 9);
          line(1584, 323, 1696, 435, blue, 42);
          dot(1440, 196, 190, i === 2 ? blue : ink);
          dot(1440, 196, 175, i === 2 ? paleBlue : white);
          text(1440, i === 2 ? 127 : 215, "Opinion", 56, blue);
        });
        text(850, 157, "Financial reporting", 36, ink, "start", 550);
        text(850, 397, "Security", 40, blue, "start");
        if (i === 2) {
          box(1326, 150, 228, 5, blue);
          text(1440, 203, "System", 36);
          text(1440, 252, "Criteria · dates", 35);
          text(1440, 301, "Qualifications", 34);
        }
      },
      states: [
        { note: "No access? Ask an authorized owner or go to the GitHub Enterprise Trust Center." },
        { note: "Type 2 tells you the auditor tested operation over time. It doesn’t tell you the result." },
        { note: "Keep the restricted report with authorized reviewers." },
      ],
      sources: [
        ["GitHub Docs · Accessing compliance reports", "https://docs.github.com/en/enterprise-cloud@latest/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/accessing-compliance-reports-for-your-organization"],
        ["GitHub Enterprise Trust Center", "https://ghec.github.trust.page/"],
      ],
    }),
  }),
});
