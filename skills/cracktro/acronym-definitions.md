---
keywords: acronyms, abbreviations, glossary, inline definitions, tooltips
---

# Inline acronym definitions

- Unfamiliar acronym → highlight first visible use only, deck-wide including reveals. Recheck after reorder.
- Spell out beside trigger and at first reading-view use. Dialog optional.

Use `acronym({ term, expansion, text })` from `build` services or `CracktroDeck.acronym`.
Click/tap/Enter/Space → definition. Close/Escape → return focus.

```js
h("p", {}, acronym({
  term: "CI",
  expansion: "Continuous integration",
  text: "Automated checks run whenever code changes.",
}), " (continuous integration) catches integration problems early.");
```

Plain text. One contextual sentence.

## Skin it

Defaults: `--ui-accent` highlight/border, `--surface` dialog fill. Override in `tokens` and `lightTokens`:

| Token | Sets |
|---|---|
| `--cr-acronym-accent` | Highlight tint and dialog border |
| `--cr-acronym-bg` | Dialog background |
| `--cr-acronym-fg` | Dialog text and controls (default: scheme text color) |

Shape/layout → skin `css` targeting `.cr-acronym` or `.cr-acronym-dialog`.
Preserve underline, contrast and visible focus in both schemes.
