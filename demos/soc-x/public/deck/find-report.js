window.CracktroDeck.slide({
  id: "find-report",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: In GitHub Enterprise Cloud, open the organization’s Settings, then Compliance. GitHub lists both SOC 1 Type 2 and SOC 2 Type 2. Use the Enterprise Trust Center or ask an authorized owner if you lack access.\nWhy: A security reviewer needs the relevant system description, opinion and tests, not just a public announcement. Respect the report’s use and distribution restrictions.\nWhen: Before relying on any test, record the report title, service, period and retrieval date in a restricted review file.",
    ...caseFile({
      kind: "spotlight",
      kicker: "GitHub Enterprise Cloud",
      title: "Find the report behind the claim",
      lead: "You’re reviewing how GitHub protects your code. Which document do you open?",
      rows: [
        { tone: "provider", label: "Organization settings", title: "Settings → Compliance", detail: "Select your organization. Look for two Type 2 reports in the list." },
        { tone: "provider", label: "Choose the report", title: "SOC 2, Type 2", detail: "For security, open SOC 2. For controls relevant to financial reporting, look at SOC 1." },
        { tone: "provider", label: "Read the opinion", title: "What did the auditor say?", detail: "Identify the system, criteria and dates in the opinion. Read any qualifications before relying on a test." },
      ],
      states: [
        { pick: 0, note: "No access? Ask an authorized owner or go to the GitHub Enterprise Trust Center." },
        { pick: 1, note: "Type 2 tells you the auditor tested operation over time. It doesn’t tell you the result." },
        { pick: 2, note: "Keep the restricted report with authorized reviewers." },
      ],
      sources: [
        ["GitHub Docs · Accessing compliance reports", "https://docs.github.com/en/enterprise-cloud@latest/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/accessing-compliance-reports-for-your-organization"],
        ["GitHub Enterprise Trust Center", "https://ghec.github.trust.page/"],
      ],
    }),
  }),
});
