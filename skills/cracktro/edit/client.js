// Edit mode toolbar for `serve.mjs --edit`: ◀ / ▶ move the current main-line slide within its band. The server
// rewrites slides.md and index.html's slide script tags, then the page reloads on the moved slide. No agent involved.
(() => {
  const API = "/.cracktro/edit/move";
  const el = (tag, attrs = {}, text = "") => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text) node.textContent = text;
    return node;
  };
  const block = s => [s.id, ...(s.kids || []).map(k => k.id)];

  // What ◀ and ▶ would do on the current slide: a { ids, before } move for the server, or the reason it is disabled.
  const plan = deck => {
    const s = deck.slides[deck.current()];
    const none = reason => ({ left: { reason }, right: { reason }, slide: s });
    if (!s) return none("No slide is shown");
    if (s.header) return none("Band headers come from bands in deck.js");
    if (s.parent) return none(`Column examples follow their parent #${s.parent.id}`);
    const row = deck.rows.find(r => r.items.includes(s));
    const tops = row.items.filter(x => !x.parent);
    const i = tops.indexOf(s);
    // A band's chapters must start at its first main-line slide and follow slide order (runtime.js checks on load).
    const chapters = row.header ? [...row.header.el.querySelectorAll(".bh-chapter")]
      .map(c => deck.slides[Number(c.querySelector("li[data-go]")?.getAttribute("data-go"))]?.id).filter(Boolean) : [];
    const side = (j, move) => {
      if (j < 0 || j >= tops.length) return { reason: `#${s.id} is the ${j < 0 ? "first" : "last"} slide in its band` };
      const order = tops.map(x => x.id);
      [order[i], order[j]] = [order[j], order[i]];
      const at = chapters.map(id => order.indexOf(id));
      if (at.length && (at[0] !== 0 || at.some((n, k) => k && n <= at[k - 1]))) return { reason: `Moving would break bands.${row.group}.chapters in deck.js` };
      return { move };
    };
    return {
      slide: s,
      left: side(i - 1, i > 0 && { ids: block(s), before: block(tops[i - 1]) }),
      right: side(i + 1, i < tops.length - 1 && { ids: block(tops[i + 1]), before: block(s) }),
    };
  };

  const init = deck => {
    if (document.body.classList.contains("embed") || document.body.classList.contains("presenter")) return;
    const style = el("style");
    style.textContent = `
      .cr-edit { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 2147483000; display: flex; gap: 8px;
        align-items: center; padding: 6px 10px; border: 1px solid #3d444d; border-radius: 10px; background: #151b23f0; color: #e6edf3;
        font: 500 14px/1.2 -apple-system, "Segoe UI", sans-serif; }
      .cr-edit b { font-weight: 600; color: #79c0ff; }
      .cr-edit button { padding: 4px 10px; border: 1px solid #9198a1; border-radius: 6px; background: #21262d; color: #f0f6fc; font: inherit; cursor: pointer; }
      .cr-edit button:disabled { opacity: .45; cursor: not-allowed; }
      .cr-edit button:focus-visible { outline: 2px solid #79c0ff; outline-offset: 2px; }
      .cr-edit output { max-width: 420px; color: #9198a1; }
    `;
    const left = el("button", { type: "button", "aria-label": "Move slide left" }, "◀");
    const right = el("button", { type: "button", "aria-label": "Move slide right" }, "▶");
    const status = el("output", { "aria-live": "polite" });
    const bar = el("div", { class: "cr-edit", role: "toolbar", "aria-label": "Edit slide order" });
    bar.append(el("b", {}, "Edit"), left, right, status);
    document.head.append(style);
    document.body.append(bar);
    let current = plan(deck), busy = false;
    const paint = () => {
      current = plan(deck);
      for (const [button, side] of [[left, current.left], [right, current.right]]) {
        button.disabled = busy || !side.move;
        button.title = side.reason || `Move #${current.slide.id} ${button === left ? "left" : "right"}`;
      }
      if (!busy) status.textContent = current.slide ? `#${current.slide.id}` : "";
    };
    const send = async side => {
      if (busy || !side.move) return;
      busy = true;
      paint();
      status.textContent = "Saving…";
      try {
        const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(side.move) });
        if (!res.ok) throw new Error((await res.text()).replace(/^\d+: /, "").trim() || `HTTP ${res.status}`);
        location.hash = current.slide.id;
        location.reload();
      } catch (error) {
        busy = false;
        paint();
        status.textContent = `Not moved: ${error instanceof Error ? error.message : String(error)}`;
      }
    };
    left.addEventListener("click", () => send(current.left));
    right.addEventListener("click", () => send(current.right));
    addEventListener("cracktro:slide", paint);
    paint();
  };

  let started = false;
  const start = () => {
    const deck = window.CracktroDeck?.deck?.();
    if (started || !deck) return started;
    started = true;
    init(deck);
    return true;
  };
  // A deck built by CracktroDeck.load() exists only later; its first slide event fires before create() returns.
  if (!start()) {
    const retry = () => setTimeout(() => {
      if (start()) removeEventListener("cracktro:slide", retry);
    });
    addEventListener("cracktro:slide", retry);
  }
})();
