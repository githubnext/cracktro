window.CracktroDeck.slide({
  id: "replay",
  scope: true,
  build: ({ caseFile }) => ({
    group: "trail",
    notes: "What: Replay the synthetic case with a saved Git events export. Kite pushed from a Git client at 09:12 UTC on 10 June 2026. A retained push webhook supplies the branch and resulting commit. The team exported Git events at 10:00 and checked the match eight days later.\nWhy: The Git export excludes events initiated through the browser or application interfaces. Don’t assume every export includes the revision. Correlate the actor, repository and time with the saved push delivery; leave an ambiguous match unresolved.\nWhen: Test collection before relying on it. Include Git events, monitor delivery gaps, protect the archive and verify that an authorized reviewer can retrieve the original records under your retention policy.",
    ...caseFile({
      kicker: "Synthetic case · Change #418",
      ref: "checkout · June 2026 · UTC",
      title: "Export Git events before they expire",
      lead: "Rewind to 10 June. Save the push notification, then match it to the exported event.",
      sceneLabel: "The 09:12 webhook records fix-tax moving to a61e9c2. A 10:00 Git events export matches Kite, checkout and 09:12. On 18 June the archived push links to the commit Finch approved.",
      scene({ i, line, text, dot, path, focus, ink, amber, paleGold, white }) {
        focus(() => {
          path("M48 107 H495 C650 107 586 230 736 230", "none", amber, 19);
          path("M48 358 H495 C650 358 586 230 736 230", "none", i ? amber : ink, i ? 19 : 5);
          for (const y of [107, 358]) {
            const tone = y === 107 || i ? amber : ink;
            dot(48, y, 34, tone);
            dot(48, y, 15, white);
          }
          text(49, 65, "Push webhook", 51, amber, "start");
          text(49, 316, i ? "Git events export" : "Export what?", 51, i ? amber : ink, "start");
          line(1120, 230, 1290, 230, i === 2 ? amber : ink, 9, i !== 2);
          path("M1281 205 l45 25 -45 25 Z", i === 2 ? amber : ink);
          dot(916, 230, 208, i ? amber : ink);
          dot(916, 230, 194, paleGold);
          text(916, i ? 215 : 247, i ? "Kite" : "?", i ? 77 : 112, amber);
          path("M1333 120 H1608 L1690 202 V358 H1333 Z", i === 2 ? amber : ink);
          path("M1608 120 V202 H1690 Z", paleGold);
          text(1510, 280, i === 2 ? "a61e9c2" : "Day 8", 65, white);
        });
        text(49, 168, "09:12 · Git client push", 38, ink, "start");
        text(49, 235, "fix-tax → a61e9c2", 42, amber, "start");
        if (i) {
          text(49, 427, "10:00 · Export saved", 38, ink, "start");
          text(916, 112, "BOTH RECORDS", 29, amber);
          text(916, 298, "checkout", 44);
          text(916, 366, "09:12", 43);
        } else {
          text(916, 331, "Push account", 35);
        }
        text(1510, 76, i === 2 ? "18 Jun · 09:12" : "Archive lookup", 40);
        if (i === 2) text(1510, 424, "Finch approved", 42, amber);
      },
      states: [
        { note: "Which event should the team export while it can?" },
        { note: "Select Git events explicitly. This export omits pushes initiated through the web or an API." },
        { note: "Without a reliable match, leave the pushing account unknown." },
      ],
      sources: [
        ["GitHub Docs · Exporting Git events", "https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/exporting-audit-log-activity-for-your-enterprise"],
        ["GitHub Docs · Push webhook", "https://docs.github.com/en/webhooks/webhook-events-and-payloads#push"],
      ],
    }),
  }),
});
