window.CracktroDeck.slide({
  id: "replay",
  scope: true,
  build: ({ caseFile }) => ({
    group: "trail",
    notes: "What: Replay the synthetic case with a saved Git events export. Kite pushed from a Git client at 09:12 UTC on 10 June 2026. A retained push webhook supplies the branch and resulting commit. The team exported Git events at 10:00 and checked the match eight days later.\nWhy: The Git export excludes events initiated through the browser or application interfaces. Don’t assume every export includes the revision. Correlate the actor, repository and time with the saved push delivery; leave an ambiguous match unresolved.\nWhen: Test collection before relying on it. Include Git events, monitor delivery gaps, protect the archive and verify that an authorized reviewer can retrieve the original records under your retention policy.",
    ...caseFile({
      kicker: "Synthetic case · Change #418",
      ref: "checkout · June 2026 · UTC",
      title: "Rewind to the morning of the push",
      lead: "This time the team saves the Git events before the window closes.",
      columns: ["Time", "Record", "What it tells us"],
      rows: [
        { tone: "local", label: "10 Jun · 09:12", title: "Saved push webhook", detail: "The fix-tax branch moved to a61e9c2 after a push from a Git client." },
        { tone: "local", label: "10 Jun · 10:00", title: "Git events export", detail: "Kite pushed to checkout at 09:12. The saved delivery matches that account and repository.", from: 1 },
        { tone: "local", label: "18 Jun · 09:12", title: "Archive lookup", detail: "The push ends at a61e9c2. Finch’s approval names that same commit.", from: 2 },
      ],
      states: [
        { pick: 0, note: "Which event should the team export while it can?" },
        { pick: 1, note: "Select Git events explicitly. This export omits pushes initiated through the web or an API." },
        { pick: 2, note: "Without a reliable match, leave the pushing account unknown." },
      ],
      sources: [
        ["GitHub Docs · Exporting Git events", "https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/exporting-audit-log-activity-for-your-enterprise"],
        ["GitHub Docs · Push webhook", "https://docs.github.com/en/webhooks/webhook-events-and-payloads#push"],
      ],
    }),
  }),
});
