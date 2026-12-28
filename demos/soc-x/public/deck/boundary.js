window.CracktroDeck.slide({
  id: "boundary",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Follow a synthetic release service from customer promise to Type 2 opinion.\nWhy: Naming a hosting company does not tell us whether the auditor examined its controls.\nWhen: Ask who checks the host before revealing the two methods.",
    ...caseFile({
      kicker: "SOC 2 · Type 2 report",
      ref: "Synthetic example · Release service",
      title: "Did the auditor test the host’s door controls?",
      lead: "A release service promises to prevent unauthorized deployments. It rents its servers from a host.",
      sceneLabel: "The release service checks the exact build before sending it to a rented server room. Carve-out stops the examination at the handoff. Inclusive brings the host’s relevant controls inside.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, paleGold, white }) {
        const scoped = i >= 2;
        focus(() => {
          box(18, 14, 932, 290, paleBlue);
          box(950, 14, 752, 290, scoped ? paleGold : white);
          if (scoped) {
            path("M950 304 H18 V14 H950", "none", blue, 9);
            path("M950 14 H1702 V304 H950", "none", amber, 9);
            line(950, 14, 950, 304, blue, 9, true);
          }
          text(484, 73, "Release service", 47, blue);
          text(1326, 73, "Rented host", 47, ink);

          path("M136 139 L233 99 L330 139 V229 L233 270 L136 229 Z", blue);
          path("M136 139 L233 181 L330 139 M233 181 V270", "none", white, 7);
          line(330, 184, 1085, 184, ink, 8);
          path("M1076 162 L1121 184 L1076 206 Z", ink);
          dot(616, 184, 79, blue);
          path("M574 182 L605 213 L661 151", "none", white, 15);

          box(1132, 102, 137, 164, ink);
          box(1146, 117, 109, 149, white);
          path("M1146 117 L1230 133 V281 L1146 266 Z", amber);
          dot(1208, 201, 9, white);
          for (const y of [103, 164, 225]) {
            box(1380, y, 229, 49, ink, 6);
            dot(1410, y + 24, 8, white);
            line(1460, y + 24, 1582, y + 24, white, 6);
          }
        });
        text(484, 354, scoped ? "Carve-out: test the service only" : "Check approval for this build", 36, blue);
        text(1326, 354, scoped ? "Inclusive: add relevant host controls" : "Who can enter the server room?", 36, amber);
        text(860, 431, [
          "Commitment: authorized releases only. Requirement: check the exact build.",
          "System description: trace the people, procedures, software, infrastructure and data.",
          "Find the host under “subservice organizations.” Which method did the auditor use?",
          "Management asserts fair presentation, suitable design and effective operation.",
          "Check the opinion on the description, design and operation. Look for qualifications.",
        ][i], 34, ink);
      },
      states: [
        { note: "Which parts of the release path does the report cover?" },
        { note: "The host appears in the description. Does that put its physical access controls in scope?" },
        { note: "With a carve-out, check how the provider monitors the host and seek separate evidence." },
        { note: "Check what management assumes customers do, such as keeping the approver list current." },
        { note: "The opinion offers reasonable assurance within scope. It cannot name a release approver." },
      ],
      sources: [
        ["AICPA · Description criteria DC 200", "https://assets.ctfassets.net/rb9cdnjh59cm/1vCduR1U2OnhIvFFaDBjMv/836050054707e9afb65adeb30d2e95d8/92317096_dc_section_200_clean_version.pdf"],
        ["AICPA · Example Type 2 report", "https://www.aicpa-cima.com/resources/download/illustrative-soc-2-r-report-with-description-and-assertion"],
      ],
    }),
  }),
});
