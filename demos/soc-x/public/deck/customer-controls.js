window.CracktroDeck.slide({
  id: "customer-controls",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: Find the complementary user entity controls in the applicable system description. These are controls the provider assumes customers implement to help achieve the stated objectives or commitments. Map each applicable item to an owner and evidence.\nWhy: Requiring a pull request alone need not require approval. The branch rule and bypass review shown here are local design examples, not quotations from GitHub’s report or universal SOC requirements.\nWhen: Before testing a change, confirm which rules actually applied to the target branch at merge, who was eligible to bypass them and whether anyone did.",
    ...caseFile({
      kicker: "GitHub · Shared responsibility",
      title: "Who required the second pair of eyes?",
      lead: "Start with the report’s customer responsibilities. Then test your own repository settings.",
      columns: ["Source", "Question", "Evidence to collect"],
      rows: [
        { tone: "provider", label: "SOC 2 report", title: "What must the customer do?", detail: "Find the complementary user entity controls. Assign each applicable item to an owner." },
        { tone: "local", label: "Local example", title: "Did main require approval?", detail: "Save the active ruleset and target branches. Check the required number of approvals." },
        { tone: "local", label: "Local example", title: "Who could bypass the rule?", detail: "Check roles, teams and apps. Look for actual bypasses and their authorization." },
      ],
      states: [
        { pick: 0, note: "Use the report’s exact wording. The examples below are local choices." },
        { pick: 1, note: "Requiring a pull request alone can still allow a merge with zero approvals." },
        { pick: 2, note: "Permission to bypass a rule and evidence of using that permission are different records." },
      ],
      sources: [
        ["GitHub Docs · Available rules and bypass permissions", "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets"],
      ],
    }),
  }),
});
