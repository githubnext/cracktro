window.CracktroDeck.slide({
  id: "retention",
  scope: true,
  build: ({ caseFile }) => ({
    group: "trail",
    notes: "What: Counting both endpoints, 1 April through 30 September 2024 spans 183 calendar days. On 28 December 2026 GitHub Enterprise Cloud documents 180 days generally in the enterprise audit log and seven for Git events.\nWhy: A hypothetical 183-day lookback exceeds these windows by 3 and 176 days. We compared lengths, not overlapping dates, missing records, historical retention policy or an audit requirement. The seven-day window does not govern the review record.\nWhen: Ask whether the fictional push is still in range eight full days later. Reveal the Git window, then ask for an earlier export or stream. An empty search cannot establish that no push occurred.",
    ...caseFile({
      kind: "bars",
      kicker: "GitHub Enterprise Cloud · Enterprise audit log",
      ref: "Fictional lookup · Change #418",
      title: "Can the log reach back eight days?",
      lead: "Compare durations: how far short would each window fall on a 183-day lookback?",
      rows: [
        { tone: "provider", label: "1 Apr – 30 Sep 2024", title: "Historical report period", days: 183 },
        { tone: "local", label: "3 days short", title: "General log window", days: 180 },
        { tone: "local", label: "176 days short", title: "Git events", days: 7, from: 1 },
      ],
      states: [
        { pick: 1, note: "The push is eight days old. Does the general window apply?" },
        { pick: 2, mark: 100 * 8 / 183, markLabel: "Day 8", note: "Day 8 falls outside the 7-day Git window. That limit does not apply to the review." },
      ],
      sources: [
        ["GitHub · Report dates", "https://github.blog/changelog/2024-12-06-the-latest-github-and-github-copilot-soc-reports-are-now-available/"],
        ["GitHub Docs · Retention as of 28 Dec 2026", "https://docs.github.com/en/enterprise-cloud@latest/admin/concepts/security-and-compliance/audit-log-for-an-enterprise"],
      ],
    }),
  }),
});
