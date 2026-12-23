# Inline acronym definitions

- Unfamiliar acronym? Highlight only its first visible use in deck reading order, including
  reveal order. Later uses stay plain, even on the same slide. Recheck after reordering.
- Underlined text button, visible focus in light and dark. No color-only or hover-only cue.
- Click, tap, Enter or Space opens a labeled dialog: full term plus one sentence in context.
  No auto-open. Close or Escape returns focus to the trigger. Reopen on demand, even on revisit.
- Spell it out on first use in the reading equivalent. Never require the dialog to proceed.

Inside the introducing slide's `build`, using `h`, `uid` and the slide root `el`:

```js
const labelId = uid("ci-definition");
const dialog = h("dialog", { "aria-labelledby": labelId, onclose: () => trigger.focus() },
  h("p", { id: labelId }, "CI: Continuous integration"),
  h("p", {}, "Automated checks run whenever code changes."),
  h("button", { type: "button", autofocus: true, onclick: () => dialog.close() }, "Close"),
);
const trigger = h("button", {
  class: "ci-term", type: "button", "aria-haspopup": "dialog",
  onclick: () => dialog.showModal(),
}, "CI");
el.append(h("p", {}, trigger, " catches integration problems early."), dialog);
```
