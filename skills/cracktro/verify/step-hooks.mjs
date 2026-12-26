export async function checkStepHooks(page, ids) {
  const issue = await page.evaluate(ids => {
    const deck = window.CracktroDeck.deck();
    for (const { id, index } of deck.list()) {
      if (ids.length && !ids.includes(id)) continue;
      const spec = deck.slides[index];
      if (typeof spec.onNext !== "function" && typeof spec.onPrev !== "function") continue;
      const missing = ["enter", "steps", "onNext", "onPrev"].filter(hook => typeof spec[hook] !== "function");
      if (missing.length) return { id, missing };
    }
    return null;
  }, ids);
  if (issue) throw new Error(`Slide id "${issue.id}" has an invalid stepped-slide contract: missing ${issue.missing.join(", ")}().`);
}
