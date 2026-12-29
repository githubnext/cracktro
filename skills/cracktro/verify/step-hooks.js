// Self-contained so Playwright and the page-side Rank runner use the same check.
export function stepHookIssue(ids) {
  const deck = window.CracktroDeck.deck();
  for (const { id, index } of deck.list()) {
    if (ids.length && !ids.includes(id)) continue;
    const spec = deck.slides[index];
    if (typeof spec.onNext !== "function" && typeof spec.onPrev !== "function") continue;
    const missing = ["enter", "steps", "onNext", "onPrev"].filter(hook => typeof spec[hook] !== "function");
    if (missing.length) return `Slide id "${id}" has an invalid stepped-slide contract: missing ${missing.join(", ")}().`;
  }
  return null;
}
