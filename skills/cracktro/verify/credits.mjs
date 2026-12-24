// Runs in the reviewed deck, once per settled step.
export function inspectCredits(direct = {}) {
  const root = document.querySelector(".slide.active");
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const credits = [...root.querySelectorAll(".cr-cite, a[href]")].filter(el =>
    visible(el) && (el.matches(".cr-cite, .cr-bib-credit, a[href^='#'][href*='&ref='], .cr-bib-item a") || direct[el.href]));
  const findings = [];
  const authored = [];
  const seen = new Map();
  const label = el => el.textContent.trim().replace(/\s+/g, " ").slice(0, 70) || el.getAttribute?.("aria-label") || el.localName;
  for (const el of credits) {
    if (!el.matches("a[href]")) continue;
    const item = el.closest(".cr-bib-item");
    const targets = item ? [`${item.dataset.ref}: ${el.href}`] : direct[el.href] ||
      new URLSearchParams(el.hash.slice(1).split("&").slice(1).join("&")).get("ref")?.split(",") || [];
    if (targets.length === 1 && el.matches("a.cr-bib-credit[data-bibliography-refs]") && !el.children.length)
      authored.push({ ref: targets[0], text: el.textContent });
    for (const target of targets) {
      if (seen.has(target)) findings.push(`duplicate ${target}: ${label(seen.get(target))} / ${label(el)}`);
      seen.set(target, el);
    }
  }
  if (!credits.length) return { findings, authored };
  // Inline links can wrap. Compare individual line boxes, not their enclosing rectangle.
  const boxes = credits.map(el => [...el.getClientRects()]);
  function check(node, rects) {
    credits.forEach((el, i) => {
      if (el.contains(node) || node.contains(el)) return;
      if (boxes[i].some(a => rects.some(b =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2)))
        findings.push(`overlap: ${label(el)} / ${label(node)}`);
    });
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim() || node.parentElement.closest("a[href], button") || !visible(node.parentElement)) continue;
    range.selectNodeContents(node);
    check(node, [...range.getClientRects()]);
  }
  for (const el of root.querySelectorAll("button, input, select, textarea, img, a[href]"))
    if (visible(el)) check(el, [...el.getClientRects()]);
  return { findings: [...new Set(findings)], authored };
}
