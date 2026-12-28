window.CracktroDeck.slide({
  id: "public-assurance",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-3",
    notes: "What: Read a synthetic SOC 3 example for a hosted file vault. The security commitment concerns access to hosted files; the desktop app is outside the system boundary.\nWhy: Provider management asserts that controls were effective throughout the period based on applicable Trust Services Criteria. The independent auditor gives an opinion on whether that assertion is fairly stated, not a guarantee against incidents.\nWhen: Ask whether this report covers a file copied to a laptop. Reveal the boundary before discussing the opinion. Have the audience name the system, commitment, criteria and dates before repeating the claim.",
    ...caseFile({
      kicker: "SOC 3 · General use",
      ref: "Synthetic · File vault",
      title: "Which files does the opinion cover?",
      lead: "A provider offers a hosted vault and a desktop app. Can you cite the same report for both?",
      sceneLabel: "The SOC 3 boundary includes sign-in and storage in the hosted vault. A copy on a laptop is outside it. The auditor addresses management’s assertion about security controls from January to June.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, paleGold, white }) {
        function file(x, color) {
          path(`M${x} 125 h90 l39 39 v116 h-129 Z`, white, color, 8);
          path(`M${x + 90} 125 v39 h39`, "none", color, 8);
          for (const y of [191, 218, 245]) line(x + 24, y, x + 104, y, color, 7);
        }
        focus(() => {
          if (i) {
            box(12, 7, 852, 378, paleBlue, 30);
            line(864, 9, 864, 386, blue, 8, true);
          }
          box(89, 83, 557, 247, blue, 29);
          box(108, 102, 519, 209, paleBlue, 16);
          for (const y of [121, 248]) box(68, y, 62, 45, ink, 8);
          dot(263, 207, 88, blue);
          for (const degrees of [0, 60, 120]) {
            const angle = degrees * Math.PI / 180;
            const dx = 73 * Math.cos(angle);
            const dy = 73 * Math.sin(angle);
            line(263 - dx, 207 - dy, 263 + dx, 207 + dy, white, 12);
          }
          dot(263, 207, 29, ink);
          file(419, blue);
          line(661, 209, 1101, 209, amber, 13, true);
          path("M1086 175 l55 34 -55 34 Z", amber);
          box(1174, 78, 453, 245, ink, 20);
          box(1192, 96, 417, 210, paleGold, 6);
          path("M1174 323 H1627 L1701 366 H1100 Z", ink);
          path("M1350 333 H1451 L1466 348 H1335 Z", white);
          if (i) file(1336, amber);
          else text(1400, 247, "?", 130, amber);
          text(367, 59, "Hosted vault", 48, blue);
          text(1400, 59, "Desktop app", 48, amber);
        });
        text(367, 371, i ? "In scope: sign-in and storage" : "Authorized users only", 36, blue);
        text(989, 167, "Copy", 39, amber);
        if (i) text(1400, 428, "Local copy outside scope", 41, amber);
        if (i === 2) text(441, 439, "Management: security controls worked Jan–Jun.", 35, blue);
        if (i === 3) text(458, 439, "Auditor: is the Jan–Jun assertion fairly stated?", 36, blue);
      },
      states: [
        { note: "Predict what happens to that promise when someone saves a copy on a laptop." },
        { note: "The report stops at the hosted vault. Look for separate evidence about the desktop app." },
        { note: "Check which Trust Services Criteria apply. Here the claim concerns security, not uptime." },
        { note: "Read the actual opinion. Even a favorable one cannot extend the system boundary or the dates." },
      ],
      sources: [
        ["AICPA · SOC 3", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-3"],
        ["AICPA · General use, pp. iv and vi", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
