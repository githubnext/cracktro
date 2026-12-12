// slide(): a Cracktro deck slide that mounts a city viewer on enter and parks it on leave.
"use strict";

const { fail } = require("./util.js");
const { view, ui } = require("./view.js");
const { definePlaylist, play: replayHistory } = require("./playlist.js");
const { live: connectLive } = require("./real.js");

function slide(options) {
  // live: true follows the real repository when the deck was opened from the URL serve.mjs printed for --city-read or
  // --city-write, and falls back to data, world or playlist otherwise; a for-real client (CracktroCity.live()) needs none.
  const liveClient = options?.live === true ? connectLive() : options?.live || null;
  const sources = [options?.data, options?.world, options?.playlist].filter(v => v != null).length;
  if (!options?.id || sources > 1 || (!sources && !(options.live && typeof options.live === "object"))) fail("slide requires id and one of data, world or playlist (or a live client)");
  if (options.playlist != null && typeof options.playlist !== "string" && typeof options.playlist !== "object") fail("slide playlist must be a playlist or the URL of a playlist JSON file");
  const { h } = ui();
  const el = h(options.embed ? "div" : "section", { class: options.embed ? "ccity-embed" : "slide ccity-slide", style: "position:relative;width:100%;height:100%;" });
  let viewer = null, player = null, loading = null, failed = null, destroyed = false, waiting = null, note = null;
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
  const mount = (data, client) => {
    viewer = view(el, client ? null : data, { ...options, live: client || undefined, world: client ? undefined : options.world, playlist: undefined, replay: undefined, screen: false, label: options.title,
      onEditor: open => { crafting(open); options.onEditor?.(open); } });
    if (options.screen) viewer.fullscreen(true);
  };
  // playlist: a history playlist (playlist.js), or the URL of its JSON file fetched on the first enter, replayed while
  // the slide is active. options.replay passes play() options (interval, loop, autoplay, onFrame).
  const replay = list => {
    mount(list.state(options.replay?.position ?? 0));
    player = replayHistory(viewer, list, { ...options.replay, autoplay: false });
    if (options.replay?.autoplay !== false) player.play();
  };
  const load = () => {
    if (typeof options.playlist !== "string") return replay(definePlaylist(options.playlist));
    loading ||= fetch(new URL(options.playlist, el.ownerDocument.baseURI).href)
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`${options.playlist}: HTTP ${res.status}`))))
      .then(definePlaylist)
      .then(list => { if (!viewer && !destroyed) { replay(list); if (!active) { player.pause(); viewer.cancel(); } } })
      .catch(e => {
        failed = e;
        el.appendChild(h("p", { class: "ccity-error", role: "status", style: "margin:auto;padding:24px;text-align:center;" }, `City history unavailable: ${e.message}`));
      });
  };
  // Live: mounts once the serve process has loaded the repository, showing why while it cannot.
  const goLive = () => {
    if (liveClient.data) return mount(null, liveClient);
    note ||= el.appendChild(h("p", { class: "ccity-error", role: "status", style: "margin:auto;padding:24px;text-align:center;" }, "Loading the repository from GitHub\u2026"));
    waiting ||= liveClient.on(() => {
      if (liveClient.error && !liveClient.data) note.textContent = `GitHub unavailable: ${liveClient.error}`;
      if (!liveClient.data || viewer || destroyed) return;
      waiting(); waiting = null; note.remove(); note = null;
      mount(null, liveClient);
      if (!active) viewer.cancel();
    });
    liveClient.start();
  };
  return {
    id: options.id, group: options.group || "city", el, notes: options.notes, reading: options.reading,
    get viewer() { return viewer; },
    get player() { return player; },
    get loading() { return loading; },
    get error() { return failed; },
    get backdrop() { return !!layer; },
    get playing() { return playing; },
    /** The for-real client the slide follows, or null when it shows data, a world or a playlist. */
    get live() { return liveClient; },
    enter() {
      active = true;
      const moved = toBackdrop();
      if (viewer) {
        viewer.resume(); if (moved) viewer.fit();
        if (options.screen) viewer.fullscreen(true);
        if (player && options.replay?.autoplay !== false) player.play();
      } else if (liveClient) goLive();
      else if (options.playlist != null) load();
      else mount(typeof options.data === "function" ? options.data() : options.data ?? null);
    },
    leave() { if (!viewer) liveClient?.stop(); player?.pause(); viewer?.closeEditor(); viewer?.fullscreen(false); viewer?.cancel(); active = playing = editing = false; conceal(); fromBackdrop(); },
    destroy() { waiting?.(); waiting = null; liveClient?.stop(); player?.cancel(); player = null; viewer?.destroy(); viewer = null; destroyed = true; active = playing = editing = false; conceal(); fromBackdrop(); },
  };
}

module.exports = { slide };
