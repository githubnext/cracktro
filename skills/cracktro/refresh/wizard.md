# Refresh: wizard (W)

**gh-aw-specific example.** Read [Refresh paths and preview](README.md) first for active skill and host paths.

## 1. Scope

The cracktro wizard (`"$DECK_DIR/wizard.js"`, `wz-` classes) replays the public githubnext/gh-aw-wizard flow as a choose-your-own-adventure. `wizard.js` is hand-written; its data and prompt generator live in the generated `"$DECK_DIR/wizard-data.js"` (`window.CracktroWizardData`). Never edit the generated file by hand.

## 2. Source

- Data: `https://githubnext.github.io/gh-aw-wizard/wizard-data.json` (steps, archetypes, engines, prompt templates).
- Generator modules: `src/js/{patterns,engines,summary,workflow}.js` from `githubnext/gh-aw-wizard` (MIT), read with `gh api`. They keep upstream function names (`buildWorkflowSummary`, `generateAgentPrompt`, ...) that `wizard.js` calls.

## 3. Run

**gh-aw-only helper:** run from gh-aw's repository root, with the configured
deck at `docs/public/cracktro`. The helper still writes
`docs/public/cracktro/wizard-data.js` and fetches `githubnext/gh-aw-wizard`;
`DECK_DIR` does not redirect its output. Do not run it in another host layout.
Only the skill installation path in this command is portable.

```bash
node "$SKILL_DIR/refresh/wizard.mjs"
node --check "$DECK_DIR/wizard-data.js"
```

The script drops the upstream assistant, footer links, `top_repos` and `anti_patterns`, strips ESM `import`/`export` and unused network loaders/icon helpers, keeps the MIT notice and fails on any 40-hex SHA.

## 4. Update steps

1. Run the script and diff `wizard-data.js`.
2. If upstream added steps, option fields or generator exports, update `wizard.js` (chapters `CH`, `answers()`, option renderers) to match the upstream `src/js/main.js` flow.
3. Map new archetype or option icons in the `OCTI` table of `wizard.js`; unknown icons fall back to the `tools` octicon.
4. Update the wizard Exception bullet in `content-rules.md` if new URLs or names appear.

## 5. Validation

- Preview loop (SKILL.md): press W, walk every chapter, roll the die (R), open "More companions", copy (C) and restart (N); check the tale reads cleanly and `window.__errs` stays empty.
- gh-aw-only: `npx playwright test tests/talk.spec.ts -g wizard` from `docs/`.

## 6. Pitfalls

- Engine names and companies are copied as published upstream (for example the Pi engine's company); report errors upstream rather than patching the generated file.
- Option text may end with punctuation; the tale strips it before joining sentences.
