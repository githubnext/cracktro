# Inline acronym definitions

- Unfamiliar acronym? Highlight only its first visible use in deck reading order, including
  reveal order. Later uses stay plain, even on the same slide. Recheck after reordering.
- Spell it out on first use in the reading equivalent. Never require the dialog to proceed.

Use `acronym({ term, expansion, text })` from `build` services or `CracktroDeck.acronym`.
It returns an underlined text button. Click, tap, Enter or Space opens the definition.
Close or Escape returns focus. Reopen on demand.

Put the expansion next to the trigger so the slide makes sense without opening the dialog.

```js
h("p", {}, acronym({
  term: "CI",
  expansion: "Continuous integration",
  text: "Automated checks run whenever code changes.",
}), " (continuous integration) catches integration problems early.");
```

Pass plain text. Keep the explanation to one sentence in context.

## Skin it

Defaults: `--ui-accent` tints the highlight and colors the dialog border; `--surface` fills
the dialog. Override just this feature in a skin's `tokens` and `lightTokens`:

| Token | Sets |
|---|---|
| `--cr-acronym-accent` | Highlight tint and dialog border |
| `--cr-acronym-bg` | Dialog background |
| `--cr-acronym-fg` | Dialog text and controls (default: scheme text color) |

For shape or layout, use skin `css` with `.cr-acronym` or `.cr-acronym-dialog`. Keep the
underline, readable contrast and visible focus in both schemes.
