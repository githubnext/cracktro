window.CracktroDeck.slide({
  id: "customer-controls",
  scope: true,
  build: ({ caseFile }) => ({
    group: "github",
    notes: "What: Find the complementary user entity controls in the applicable system description. These are controls the provider assumes customers implement to help achieve the stated objectives or commitments. Map each applicable item to an owner and evidence.\nWhy: Requiring a pull request alone need not require approval. The branch rule and bypass review shown here are local design examples, not quotations from GitHub’s report or universal SOC requirements.\nWhen: Before testing a change, confirm which rules actually applied to the target branch at merge, who was eligible to bypass them and whether anyone did.",
    ...caseFile({
      kicker: "GitHub · Shared responsibility",
      title: "A required pull request can skip approval",
      lead: "Assign an owner to each applicable complementary user entity control in the report.",
      ref: "Local ruleset example",
      sceneLabel: "A pull request with no reviews can reach main if the minimum is zero. Raising the minimum to one blocks it unless a permitted role, team or app bypasses the rule. Check actual use separately.",
      scene({ i, box, line, text, dot, path, focus, ink, amber, paleGold, white }) {
        focus(() => {
          line(268, 238, 1460, 238, ink, 9, i > 0);
          const end = i ? 724 : 1340;
          line(268, 238, end, 238, amber, 16);
          path(`M${end} 207 l51 31 -51 31 Z`, amber);
          if (i === 2) {
            path("M438 238 C540 238 486 91 625 91 H1095 C1220 91 1170 238 1292 238", "none", amber, 13);
            path("M1280 206 l52 32 -52 32 Z", amber);
            text(860, 63, "Bypass", 54, amber);
          }
          box(39, 179, 380, 118, paleGold, 59);
          text(229, 256, "Pull request", 52, amber);
          box(1387, 179, 280, 118, ink, 59);
          text(1527, 258, "main", 59, white);
          box(805, 337, 110, 34, ink);
          box(827, 304, 66, 51, ink);
          line(860, 318, i ? 860 : 1055, i ? 123 : 318, amber, 50);
          for (let d = 56; d < 195; d += 50) {
            if (i) line(835, 331 - d, 885, 305 - d, white, 13);
            else line(847 + d, 293, 873 + d, 343, white, 13);
          }
          dot(860, 318, 38, ink);
          dot(860, 318, 15, white);
          text(860, 434, i ? "1 approval required" : "0 approvals required", 53, amber);
        });
        text(229, 357, "No reviews", 40);
        text(1527, 357, i ? "Gate closed" : "Can merge", 40);
        if (i === 2) {
          text(29, 77, "Roles · teams · apps", 38, amber, "start");
          text(1690, 77, "Was it authorized?", 38, ink, "end");
        } else {
          text(860, 77, i ? "Raise the minimum to one" : "Check the rule on main at merge", 46);
        }
      },
      states: [
        { note: "Use the report’s exact wording. The examples below are local choices." },
        { note: "Requiring a pull request alone can still allow a merge with zero approvals." },
        { note: "Permission to bypass a rule and evidence of using that permission are different records." },
      ],
      sources: [
        ["GitHub Docs · Available rules and bypass permissions", "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets"],
      ],
    }),
  }),
});
