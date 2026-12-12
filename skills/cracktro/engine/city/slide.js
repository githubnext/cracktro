// slide(): a Cracktro deck slide that mounts a city viewer on enter and parks it on leave.
"use strict";

const { fail } = require("./util.js");
const { view, ui } = require("./view.js");

function slide(options) {
  if (!options?.id || (options.data == null) === (options.world == null)) fail("slide requires id and either data or world");
  const { h } = ui();
  const el = h(options.embed ? "div" : "section", { class: options.embed ? "ccity-embed" : "slide ccity-slide", style: "position:relative;width:100%;height:100%;" });
  let viewer = null;
  // backdrop: while the slide is active the city moves to a fixed, window-sized layer just before the deck's stage
  // (above its animated background), so it fills the window behind the slide's own content. The stage and slide let
  // pointer events through to it, and leaving puts it back, so overviews, print and thumbnails keep the in-slide copy.
  let layer = null, mark = null, held = [];
  const toBackdrop = () => {
    const stage = options.backdrop && !layer ? el.closest(".stage") : null;
    if (!stage) return false;
    layer = h("div", { class: `ccity-screen${stage.classList.contains("cracktro-stage-only") ? " cracktro-stage-only" : ""}`, "data-city": options.id });
    mark = h("div", { "aria-hidden": "true", "data-cracktro-city-screen": "", style: el.style.cssText });
    el.before(mark);
    layer.appendChild(el);
    stage.before(layer);
    held = [stage, mark.closest(".slide")].filter(Boolean).map(n => [n, n.style.pointerEvents]);
    for (const [n] of held) n.style.pointerEvents = "none";
    return true;
  };
  const fromBackdrop = () => {
    if (!layer) return;
    mark.replaceWith(el); layer.remove();
    for (const [n, pe] of held) n.style.pointerEvents = pe;
    layer = mark = null; held = [];
  };
  // Once the audience plays (the first pointer, wheel or key on the city) and while the crafting table is open,
  // everything but the city hides: the whole stage behind a backdrop city, or the rest of the slide around an embedded
  // one. The deck's dock lives outside the stage, so its bottom toolbar stays. Visibility keeps the layout, so leaving
  // the slide restores it unmoved.
  let hidden = [], active = false, playing = false, editing = false;
  const conceal = () => {
    for (const [n, v] of hidden) n.style.visibility = v;
    hidden = [];
    if (!playing && !editing) return;
    let nodes = [];
    if (layer) nodes = [layer.nextElementSibling].filter(n => n?.classList.contains("stage"));
    else for (let n = el, top = el.closest(".slide"); n && n !== top && top?.contains(n); n = n.parentElement)
      nodes.push(...[...n.parentElement.children].filter(c => c !== n));
    hidden = nodes.map(n => [n, n.style.visibility]);
    for (const [n] of hidden) n.style.visibility = "hidden";
  };
  const crafting = open => { editing = !!open; conceal(); };
  const IDLE_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta"]);
  const play = e => {
    if (playing || !active || (e.type === "keydown" && (IDLE_KEYS.has(e.key) || e.ctrlKey || e.metaKey || e.altKey))) return;
    playing = true; conceal();
  };
  for (const type of ["pointerdown", "wheel", "keydown"]) el.addEventListener(type, play, { capture: true, passive: true });
  return {
    id: options.id, group: options.group || "city", el, notes: options.notes, reading: options.reading,
    get viewer() { return viewer; },
    get backdrop() { return !!layer; },
    get playing() { return playing; },
    enter() {
      active = true;
      const moved = toBackdrop();
      if (viewer) { viewer.resume(); if (moved) viewer.fit(); }
      else viewer = view(el, typeof options.data === "function" ? options.data() : options.data ?? null, { ...options, screen: false, label: options.title,
        onEditor: open => { crafting(open); options.onEditor?.(open); } });
      if (options.screen) viewer.fullscreen(true);
    },
    leave() { viewer?.closeEditor(); viewer?.fullscreen(false); viewer?.cancel(); active = playing = editing = false; conceal(); fromBackdrop(); },
    destroy() { viewer?.destroy(); viewer = null; active = playing = editing = false; conceal(); fromBackdrop(); },
  };
}

module.exports = { slide };
