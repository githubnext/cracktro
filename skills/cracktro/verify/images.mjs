// Runs in the loaded deck, after image decode, at each settled position.
export function inspectImages() {
  const assets = window.CracktroImages?.assets;
  if (!assets?.length && !window.document?.querySelector(".stage .slide.active [data-ct-image]")) return [];
  const stage = document.querySelector(".stage");
  const slide = stage.querySelector(".slide.active");
  const bounds = stage.getBoundingClientRect();
  const scale = bounds.width / stage.offsetWidth;
  const path = value => {
    try {
      const url = new URL(value, document.baseURI);
      if (url.origin === location.origin && url.protocol === location.protocol)
        return decodeURI(url.pathname);
    } catch { /* Invalid URLs are unregistered. */ }
    return null;
  };
  const paths = new Map((assets || []).map(a => [path(a.path), a]).filter(([key]) => key));
  const findings = [];
  const issue = (id, message, code = "missing-provenance") => findings.push({ id, code, message: `${code}: ${message}`, selector: `[data-ct-image="${id}"]` });
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const expected = "Made by AI";

  // An asset painted outside the helper still needs attribution. Do not apply
  // the overflow/decoration opt-outs to disclosure checks.
  for (const el of [slide, ...slide.querySelectorAll("*")]) {
    const src = el.localName === "img" ? el.currentSrc || el.src :
      el.localName === "image" ? el.href.baseVal : el.localName === "video" ? el.poster : null;
    const asset = src && paths.get(path(src));
    if (src && !asset) issue("unknown", `Remote or unregistered ${el.localName}`);
    else if (asset && (el.localName !== "img" || el.closest("[data-ct-image]")?.dataset.ctImage !== asset.id))
      issue(asset.id, `Unwrapped ${el.localName}; use the image helper`);
    for (const pseudo of [null, "::before", "::after"]) {
      const css = getComputedStyle(el, pseudo);
      if (pseudo && css.content === "none") continue;
      for (const match of `${css.backgroundImage} ${css.content}`.matchAll(/url\("([^"]+)"\)/g)) {
        const local = path(match[1]);
        const bg = paths.get(local);
        if (bg || !local || /\.(png|jpe?g|webp)$/i.test(local))
          issue(bg?.id ?? "unknown", "Remote or unwrapped CSS image; use the image helper");
      }
    }
  }

  // Hit testing normally misses pointer-events:none overlays (and labels).
  // Restore the original styles immediately, including priority.
  function exposed(label, rect) {
    const changed = [];
    try {
      for (const el of document.querySelectorAll("body *")) {
        if (getComputedStyle(el).pointerEvents !== "none") continue;
        changed.push([el, el.getAttribute("style")]);
        el.style.setProperty("pointer-events", "auto", "important");
      }
      for (const y of [.2, .5, .8]) for (const x of [.05, .25, .5, .75, .95]) {
        const stack = document.elementsFromPoint(rect.left + rect.width * x, rect.top + rect.height * y);
        const at = stack.indexOf(label);
        if (at < 0) return false;
        for (const el of stack.slice(0, at)) {
          if (label.contains(el) || !visible(el)) continue;
          const s = getComputedStyle(el);
          if (s.backgroundColor !== "rgba(0, 0, 0, 0)" || s.backgroundImage !== "none" ||
              el.matches("img,video,canvas,svg,svg *") || el.textContent.trim()) return false;
        }
      }
      return true;
    } finally {
      for (const [el, before] of changed) {
        if (before === null) el.removeAttribute("style");
        else el.setAttribute("style", before);
      }
    }
  }
  for (const wrapper of slide.querySelectorAll("[data-ct-image]")) {
    const id = wrapper.dataset.ctImage;
    const asset = assets?.find(a => a.id === id);
    if (!asset || !["generated", "ai-edited", "authentic"].includes(asset.source)) {
      issue(id, "Unknown image id or source");
      continue;
    }
    const imgs = wrapper.querySelectorAll(":scope > div:not([data-ct-image]) > img");
    const img = imgs[0];
    if (imgs.length !== 1 || paths.get(path(img.currentSrc || img.src)) !== asset) {
      issue(id, "Image does not match manifest path");
      continue;
    }
    if (!visible(img)) continue;
    if (!img.complete || !img.naturalWidth) issue(id, "Image not decoded", "malformed-subject");
    if (img.naturalWidth !== asset.width || img.naturalHeight !== asset.height)
      issue(id, "Decoded dimensions do not match manifest", "bad-crop");
    if (!img.alt.trim() || img.alt !== asset.alt || img.closest('[aria-hidden="true"]'))
      issue(id, "Missing or mismatched image alternative", "missing-alt");
    const scene = wrapper.closest("[data-ct-scene]") ?? wrapper;
    const badges = scene.querySelectorAll(":scope > [data-ct-disclosure]");
    if (asset.source === "authentic") {
      if (badges.length) issue(id, "Unexpected AI disclosure for authentic image");
      continue;
    }
    const badge = badges[0];
    if (badges.length !== 1 || badge.innerText?.trim() !== expected || !visible(badge)) {
      issue(id, `Missing or hidden ${expected} disclosure`, "missing-ai-disclosure");
      continue;
    }
    const style = getComputedStyle(badge);
    let opacity = 1;
    for (let node = badge; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      opacity *= Number(css.opacity);
      if (/\b(?:blur|opacity)\(/.test(css.filter)) opacity = 0;
    }
    if (opacity < .9 || style.webkitTextFillColor !== "rgb(255, 255, 255)" ||
        style.backgroundColor !== "rgb(17, 17, 17)" || style.backgroundImage !== "none")
      issue(id, `Low visibility or altered ${expected} disclosure colors`, "missing-ai-disclosure");
    const range = document.createRange();
    range.selectNodeContents(badge);
    const rect = range.getBoundingClientRect();
    const box = scene.getBoundingClientRect();
    const inside = r => rect.left >= r.left && rect.right <= r.right && rect.top >= r.top && rect.bottom <= r.bottom;
    if (!inside(bounds) || !inside(box) || rect.height < 14 * scale || rect.width < 40 * scale || !exposed(badge, rect))
      issue(id, `Clipped, undersized or covered ${expected} disclosure`, "missing-ai-disclosure");
  }
  return findings;
}
