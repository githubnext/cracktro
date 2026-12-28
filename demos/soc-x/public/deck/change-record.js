window.CracktroDeck.slide({
  id: "change-record",
  scope: true,
  build: ({ caseFile }) => ({
    group: "trail",
    notes: "What: In the synthetic checkout repository, pull request #418 targets main. Finch submitted an approving review at 09:26 UTC on 10 June 2026 for commit a61e9c2. The review still stands and the pull request head at merge matches.\nWhy: Check the full commit ID, not the short display prefix. Look for later pushes, dismissed reviews and the rule in force at merge. A review identifies the reviewer, not the account that pushed the code.\nWhen: At the day-eight request, record what this review supports. To establish what shipped, trace the reviewed head through the merge and build to a separate deployment record.",
    ...caseFile({
      kind: "spotlight",
      kicker: "Synthetic case · Change #418",
      ref: "checkout → main",
      title: "The review answers half the question",
      lead: "18 June 2026. Open pull request #418 in the checkout repository.",
      rows: [
        { tone: "local", label: "Review", title: "Finch approved", detail: "10 Jun 2026 · 09:26 UTC. The review names commit a61e9c2." },
        { tone: "local", label: "Revision at merge", title: "Same head: a61e9c2", detail: "No later push changed the reviewed revision. No one dismissed Finch’s approval." },
        { tone: "local", label: "Push account", title: "Still unknown", detail: "Neither the reviewer nor the commit author tells us which account sent the code." },
      ],
      states: [
        { pick: 0, note: "Before accepting that approval, what could have changed?" },
        { pick: 1, note: "Compare the full commit IDs. The short labels here stand for the same revision." },
        { pick: 2, note: "We need a push record for this repository and revision. How far back can we look?" },
      ],
      sources: [
        ["GitHub Docs · Pull request reviews", "https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request"],
        ["GitHub Docs · Review rules", "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#require-a-pull-request-before-merging"],
      ],
    }),
  }),
});
