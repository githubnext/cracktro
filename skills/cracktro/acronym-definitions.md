# Inline acronym definitions

- Unfamiliar acronym? Highlight only its first visible use in deck reading order, including
  reveal order. Later uses stay plain, even on the same slide. Recheck after reordering.
- Spell it out on first use in the reading equivalent. Never require the dialog to proceed.

Use `acronym({ term, expansion, text })` from `build` services or `CracktroDeck.acronym`.
It returns an underlined text button. Click, tap, Enter or Space opens the definition.
Close or Escape returns focus. Reopen on demand.

```js
h("p", {}, acronym({
  term: "CI",
  expansion: "Continuous integration",
  text: "Automated checks run whenever code changes.",
}), " catches integration problems early.");
```

Pass plain text. Keep the explanation to one sentence in context. Restyling `.cr-acronym`?
Keep the underline and visible focus in both color schemes.
