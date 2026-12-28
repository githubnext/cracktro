window.CracktroDeck.slide({
  id: "trust-services",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-2",
    notes: "What: Apply the five Trust Services categories to a synthetic release service.\nWhy: A secure service can still deliver the wrong build or mishandle personal information.\nWhen: Ask which category covers a missing release before revealing processing integrity.",
    ...caseFile({
      kicker: "SOC 2 · Trust Services Criteria",
      ref: "Synthetic example · Release service",
      title: "Which promises does the opinion cover?",
      lead: "Security uses the common criteria. Each other category adds criteria only when the report includes it.",
      sceneLabel: "Security is the common foundation. Four additional promises can be in scope: Availability for operating hours, Processing integrity for completed releases, Confidentiality for private manifests and Privacy for reviewer emails.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, white }) {
        const categories = ["Availability", "Processing integrity", "Confidentiality", "Privacy"];
        const examples = ["Agreed hours", "Missing release", "Private manifest", "Reviewer email"];
        const centers = [195, 637, 1090, 1514];
        const tone = n => i === n ? blue : ink;
        text(860, 52, [
          "Can an outsider trigger a deployment?",
          "Can customers deploy during the agreed hours?",
          "Did each valid, authorized request ship the right build once, on time?",
          "Who can read a private build manifest?",
          "Why keep a reviewer’s email address?",
        ][i], 41, ink);
        focus(() => {
          for (const [n, x] of centers.entries()) {
            box(x - 135, 310, 270, 18, i === n + 1 ? blue : paleBlue);
          }
          dot(195, 162, 82, tone(1));
          dot(195, 162, 69, white);
          path("M195 109 V162 L240 183", "none", tone(1), 12);
          dot(195, 162, 10, tone(1));

          for (const x of [524, 637, 750]) {
            box(x - 38, 82, 76, 52, tone(2), 6);
            line(x, 143, x, 181, tone(2), 6);
            if (x === 637) {
              for (const y of [192, 244]) line(x - 38, y, x + 38, y, amber, 6, true);
              for (const edge of [x - 38, x + 38]) line(edge, 192, edge, 244, amber, 6, true);
            } else {
              box(x - 38, 192, 76, 52, tone(2), 6);
            }
          }

          path("M1002 80 H1110 L1150 120 V244 H1002 Z", tone(3));
          path("M1110 80 V120 H1150", paleBlue);
          for (const y of [119, 154, 189]) line(1022, y, 1090, y, white, 8);
          path("M1110 191 V164 A30 30 0 0 1 1170 164 V191", "none", amber, 13);
          box(1090, 178, 100, 66, amber, 8);
          dot(1140, 210, 10, white);

          box(1397, 99, 234, 139, tone(4), 10);
          path("M1400 106 L1514 189 L1628 106", "none", white, 10);
          dot(1514, 172, 56, white);
          text(1514, 196, "@", 80, tone(4));

          box(12, 327, 1696, 121, blue, 8);
          path("M70 386 V375 A23 23 0 0 1 116 375 V386", "none", white, 10);
          box(55, 379, 76, 47, white, 5);
          dot(93, 401, 8, blue);
          text(161, 383, "Security", 53, white, "start");
          text(161, 425, "Common criteria", 31, white, "start");
        });
        categories.forEach((name, n) => {
          const x = centers[n];
          text(x, 296, n < i ? name : examples[n], 36, tone(n + 1));
        });
        text(507, 401, "Guard against unauthorized access, disclosure or damage.", 35, white, "start");
      },
      states: [
        { note: "Read the categories in the opinion. What if authorized users cannot reach the service?" },
        { note: "The service is reachable, but an accepted request vanishes. Which promise failed?" },
        { note: "Even online services lose requests. Compare accepted requests with completed releases." },
        { note: "Protect information designated confidential through disposal, even if it contains no personal data." },
        { note: "Check collection, use, sharing and disposal of personal data, even if nobody leaked it." },
      ],
      sources: [["AICPA · Trust Services Criteria", "https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022"]],
    }),
  }),
});
