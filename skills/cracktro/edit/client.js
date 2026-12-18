import { placeSlide } from "./organize.mjs";

const el = (tag, attrs = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text) node.textContent = text;
  return node;
};
const button = (text, attrs = {}) => el("button", { type: "button", ...attrs }, text);

function init(deck) {
  if (document.body.classList.contains("embed") || document.body.classList.contains("presenter")) return;
  const map = document.querySelector("dialog[data-organize]");
  if (!map) {
    console.warn("Cracktro: refresh the deck runtime to use the slide map organizer.");
    return;
  }
  const bar = map.querySelector(".cr-smp-bar");
  const body = map.querySelector(".cr-smp-body");
  const design = map.querySelector(".cr-smp-d");
  const revision = document.querySelector('meta[name="cracktro-edit-revision"]').content;
  const saved = document.querySelector('meta[name="cracktro-slide-placement"]')?.content;
  const chapters = new Map(saved ? JSON.parse(decodeURIComponent(saved)).chapters : []);
  const label = s => s.el.querySelector("h1, h2, h3")?.textContent.trim() || s.id;
  const titles = new Map(deck.slides.map(s => [s.id, label(s)]));
  const bandTitles = new Map(deck.rows.map(row => [row.group, row.header?.el.querySelector("h2")?.textContent.trim() || row.group]));
  const baseline = deck.rows.map(row => {
    const tops = row.items.filter(s => !s.parent && !s.header);
    const seats = chapters.get(row.group) ?? [...(row.header?.el.querySelectorAll(".bh-chapter") ?? [])].map(chapter =>
      tops.indexOf(deck.slides[Number(chapter.querySelector("li[data-go]")?.getAttribute("data-go"))]));
    return {
      group: row.group,
      ...(row.header && { header: row.header.id }),
      ...(seats.length >= 2 && { chapters: seats }),
      slides: tops.map(s => ({ id: s.id, kids: (s.kids ?? []).map(kid => kid.id) })),
    };
  });
  let draft = baseline, picked = null, dragging = false, busy = false, active = false;
  const toggle = button("Organize slides", { class: "cr-fz-x", "aria-pressed": "false" });
  const save = button("Save", { class: "cr-edit-save" });
  const discard = button("Discard changes");
  const status = el("output", { "aria-live": "polite" });
  const controls = el("div", { class: "cr-edit-controls" });
  const board = el("div", { class: "cr-edit-board" });
  const panel = el("section", { class: "cr-edit-panel", "aria-label": "Organize slides", hidden: "" });
  controls.append(status, discard, save);
  panel.append(el("p", {}, "Drag a tile or select it to pick it up. Drop at a marker to reorder, on a main-line tile to nest, or in a band gap to create a band."), board, controls);
  bar.insertBefore(toggle, bar.lastElementChild);
  map.append(panel);
  const style = el("style");
  style.textContent = `
    .cr-smp.cr-edit-active > :is(.cr-smp-body, .cr-smp-d) { display: none; }
    .cr-edit-panel { flex: 1; min-height: 0; padding: 0 24px 16px; overflow: auto; color: inherit; }
    .cr-edit-panel p { margin: 0 0 12px; }
    .cr-edit-board { display: grid; gap: 6px; }
    .cr-edit-band { padding: 12px; border: 1px solid currentColor; border-radius: 12px; }
    .cr-edit-band h3 { margin: 0 0 8px; }
    .cr-edit-tiles, .cr-edit-kids { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 4px; }
    .cr-edit-column { display: grid; gap: 6px; min-width: 0; }
    .cr-edit-kids { padding-inline-start: 12px; border-inline-start: 1px dashed currentColor; }
    .cr-edit-panel button { border: 1px solid currentColor; border-radius: 8px; padding: 6px 10px; background: transparent; color: inherit; font: inherit; }
    .cr-edit-panel button:not(:disabled) { cursor: pointer; }
    .cr-edit-panel .cr-edit-tile { cursor: grab; max-width: 18rem; text-align: start; }
    .cr-edit-panel .cr-edit-slot { border-style: dashed; }
    .cr-edit-panel .cr-edit-gap { width: 100%; }
    .cr-edit-panel .cr-edit-over, .cr-edit-panel [aria-pressed=true] { outline: 2px solid var(--ui-accent, #58a6ff); outline-offset: -2px; }
    .cr-edit-controls { position: sticky; bottom: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px; background: light-dark(#fff, #161b22); border-radius: 10px; }
    .cr-edit-controls output { flex: 1 1 12rem; }
    .cr-edit-panel .cr-edit-save { background: light-dark(#0969da, #1f6feb); color: #fff; font-weight: 700; border-color: transparent; }
    .cr-edit-panel button:disabled { opacity: .5; }
  `;
  document.head.append(style);

  const changed = () => JSON.stringify(draft) !== JSON.stringify(baseline);
  const nextBand = () => {
    let n = 1;
    while (draft.some(row => row.group === `new-band-${n}`)) n++;
    return `new-band-${n}`;
  };
  const preview = target => picked && !busy ? placeSlide(draft, picked, target) : null;
  const paint = (message = picked ? `Picked up ${titles.get(picked)}.` : changed() ? "Unsaved changes" : "No changes yet") => {
    status.textContent = message;
    save.disabled = discard.disabled = busy || !changed();
    toggle.disabled = busy;
    for (const tile of board.querySelectorAll("[data-slide]")) tile.setAttribute("aria-pressed", String(tile.dataset.slide === picked));
  };
  const focusTile = id => [...board.querySelectorAll("[data-slide]")].find(tile => tile.dataset.slide === id)?.focus();
  const apply = target => {
    const next = preview(target);
    if (!next) return;
    const id = picked;
    draft = next;
    picked = null;
    dragging = false;
    render();
    focusTile(id);
  };
  const drop = (node, target) => {
    node.addEventListener("dragover", event => {
      if (!dragging || !preview(target)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      node.classList.add("cr-edit-over");
    });
    node.addEventListener("dragleave", () => node.classList.remove("cr-edit-over"));
    node.addEventListener("drop", event => {
      if (!dragging || !preview(target)) return;
      event.preventDefault();
      apply(target);
    });
  };
  const slot = (text, name, target, gap = false) => {
    const node = button(text, { class: `cr-edit-slot${gap ? " cr-edit-gap" : ""}`, "aria-label": name });
    node.addEventListener("click", () => {
      if (preview(target)) apply(target);
      else paint(picked ? "That drop is not available for this slide." : "Select a slide first.");
    });
    drop(node, target);
    return node;
  };
  const tile = (id, target) => {
    const node = button(titles.get(id) || id, { class: "cr-edit-tile", "data-slide": id, draggable: "true", title: target ? "Drop here to nest as an example" : "Drag to move this example" });
    if (target) drop(node, target);
    node.addEventListener("click", () => {
      if (busy) return;
      if (picked && picked !== id && target) {
        if (preview(target)) apply(target);
        else paint("A slide with examples cannot be nested.");
        return;
      }
      picked = picked === id ? null : id;
      paint();
    });
    node.addEventListener("dragstart", event => {
      if (busy) return event.preventDefault();
      picked = id;
      dragging = true;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
      paint();
    });
    node.addEventListener("dragend", () => {
      dragging = false;
      picked = null;
      board.querySelectorAll(".cr-edit-over").forEach(target => target.classList.remove("cr-edit-over"));
      paint();
    });
    return node;
  };
  function render() {
    const gap = band => slot("+ New band", `Create a new band ${band === null ? "at the end" : `before ${bandTitles.get(band) ?? band}`}`, { band, newGroup: nextBand() }, true);
    board.replaceChildren(...draft.flatMap(({ group, slides }) => {
      const title = bandTitles.get(group) ?? group.replace(/^new-band-/, "New band ");
      const band = el("section", { class: "cr-edit-band", "aria-label": title });
      const tiles = el("div", { class: "cr-edit-tiles" });
      for (const { id, kids } of slides) {
        tiles.append(slot("+", `Place before ${titles.get(id)}`, { band: group, before: id }));
        const col = el("div", { class: "cr-edit-column" });
        col.append(tile(id, { band: group, parent: id }));
        if (kids.length) {
          const list = el("div", { class: "cr-edit-kids", role: "group", "aria-label": `Examples for ${titles.get(id)}` });
          for (const kid of kids) list.append(slot("+", `Place before example ${titles.get(kid)}`, { band: group, parent: id, before: kid }), tile(kid));
          col.append(list);
        }
        tiles.append(col);
      }
      tiles.append(slot("+", `Place at the end of ${title}`, { band: group }));
      band.append(el("h3", {}, title), tiles);
      return [gap(group), band];
    }), gap(null));
    paint();
  }
  const mode = on => {
    active = on;
    panel.hidden = !on;
    body.hidden = on;
    design.inert = on;
    map.classList.toggle("cr-edit-active", on);
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = on ? "Back to slide map" : changed() ? "Organize slides (unsaved)" : "Organize slides";
    if (on) render();
  };
  toggle.addEventListener("click", () => mode(!active));
  map.addEventListener("close", () => { if (!map.open) mode(false); });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (!picked) return;
      picked = null;
      paint();
      event.preventDefault();
    }
    event.stopPropagation();
  });
  discard.addEventListener("click", () => {
    draft = baseline;
    picked = null;
    render();
    toggle.focus();
  });
  save.addEventListener("click", async () => {
    if (busy || !changed()) return;
    busy = true;
    paint("Saving…");
    try {
      const res = await fetch("/.cracktro/edit/save", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, before: baseline, after: draft }),
      });
      if (!res.ok) throw new Error((await res.text()).replace(/^\d+: /, "").trim() || `HTTP ${res.status}`);
      location.reload();
    } catch (error) {
      busy = false;
      paint(`Not saved: ${error.message}`);
    }
  });
}

const start = () => {
  const deck = window.CracktroDeck?.deck?.();
  if (!deck) return false;
  init(deck);
  return true;
};
// An asynchronous load emits its first slide event before create() returns the controller.
if (!start()) {
  const retry = () => setTimeout(() => {
    if (start()) removeEventListener("cracktro:slide", retry);
  });
  addEventListener("cracktro:slide", retry);
}
