// slide(): a Cracktro deck slide that mounts a city viewer on enter and parks it on leave.
"use strict";

const { fail } = require("./util.js");
const { view, ui } = require("./view.js");
const { hostPlayers } = require("./net/play.js");
const { definePlaylist, play: replayHistory } = require("./playlist.js");
const { live: connectLive } = require("./real.js");
const { publicRepo, parseRepo, endpoints, HOST, API } = require("./github.js");
const { openSaved, listSaved, dbName } = require("./saved.js");
const { renderPicker, autosave, emptyCity, loadOf } = require("./picker.js");

function slide(options) {
  // live: true follows the real repository when the deck was opened from the URL serve.mjs printed for --city-read or
  // --city-write, and falls back to data, world or playlist otherwise; a for-real client (CracktroCity.live()) needs none.
  // picker: true or { empty, repos, host, api, database, indexedDB, fetch, interval } starts on the repo picker (picker.js) instead; data is
  // then the optional sample repository it offers.
  const picker = options?.picker ? (options.picker === true ? {} : options.picker) : null;
  if (picker && (typeof picker !== "object" || options.world != null || options.playlist != null || options.live)) fail("slide picker takes data at most: not world, playlist or live");
  let liveClient = picker ? null : options?.live === true ? connectLive() : options?.live || null;
  const sources = [options?.data, options?.world, options?.playlist].filter(v => v != null).length;
  if (!options?.id || sources > 1 || (!sources && !picker && !(options.live && typeof options.live === "object"))) fail("slide requires id and one of data, world or playlist (or a live client or picker)");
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
  let players = null;
  function startPlayers() {
    const room = globalThis.CracktroRoom;
    if (!active || players || options.players === false || options.playlist || liveClient || !viewer?.world.createPlayer || viewer.world.live) return;
    if (["connecting", "live", "offline"].includes(room?.status())) players = hostPlayers(viewer.world, room);
  }
  function stopPlayers() { players?.close(); players = null; }
  const conceal = () => {
    for (const n of hidden) n.classList.remove("ccity-concealed");
    hidden = [];
    if (!playing && !editing) return;
    // Active slides and revealed steps explicitly set visibility: visible, overriding a hidden ancestor.
    const doc = el.ownerDocument;
    if (!doc.getElementById("cracktro-city-slide-css")) doc.head.appendChild(h("style", {
      id: "cracktro-city-slide-css", textContent: ".ccity-concealed, .ccity-concealed * { visibility: hidden !important; }",
    }));
    if (layer) hidden = [layer.nextElementSibling].filter(n => n?.classList.contains("stage"));
    else for (let n = el, top = el.closest(".slide"); n && n !== top && top?.contains(n); n = n.parentElement)
      hidden.push(...[...n.parentElement.children].filter(c => c !== n));
    for (const n of hidden) n.classList.add("ccity-concealed");
  };
  const crafting = open => { editing = !!open; conceal(); };
  const IDLE_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta"]);
  const play = e => {
    if (playing || !active || (e.type === "keydown" && (IDLE_KEYS.has(e.key) || e.ctrlKey || e.metaKey || e.altKey))) return;
    playing = true; conceal();
  };
  for (const type of ["pointerdown", "wheel", "keydown"]) el.addEventListener(type, play, { capture: true, passive: true });
  const mount = (data, client, lots) => {
    viewer = view(el, client ? null : data, { ...options, live: client || undefined, world: client ? undefined : options.world, replay: undefined, screen: false, label: options.title,
      lots, onEditor: open => { crafting(open); options.onEditor?.(open); } });
    if (options.screen) viewer.fullscreen(true);
    startPlayers();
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
  const goLive = (lots, onFail) => {
    if (liveClient.data) { mount(null, liveClient, lots); if (picked) afterPick(); return; }
    note ||= el.appendChild(h("p", { class: "ccity-error", role: "status", style: "margin:auto;padding:24px;text-align:center;" }, "Loading the repository from GitHub\u2026"));
    waiting ||= liveClient.on(() => {
      if (liveClient.error && !liveClient.data) {
        if (onFail) { const error = liveClient.error; waiting(); waiting = null; note.remove(); note = null; return onFail(error); }
        note.textContent = `GitHub unavailable: ${liveClient.error}`;
      }
      if (!liveClient.data || viewer || destroyed) return;
      waiting(); waiting = null; note.remove(); note = null;
      mount(null, liveClient, lots);
      if (picked) afterPick();
      if (!active) viewer.cancel();
    });
    liveClient.start();
  };
  // The repo picker: a choice opens the repository's saved city in the deployment's database (saved.js), mounts it,
  // autosaves it, and adds a "Switch repository" button that goes back to the picker.
  let shown = null, picked = null, store = null, saver = null, switcher = null, turn = 0;
  const github = picker && endpoints(picker);
  const savedIn = picker && { indexedDB: picker.indexedDB, database: picker.database ??
    (github.host === HOST && github.api === API ? dbName() : `${dbName()}:${github.host}:${github.api}`) };
  const unload = () => saver?.flush();
  const win = el.ownerDocument.defaultView;
  const showPicker = error => {
    const doc = el.ownerDocument, sample = typeof options.data === "function" ? options.data() : options.data;
    shown = renderPicker(doc, h, { empty: picker.empty, sample: sample?.name || null, repos: picker.repos, github, error,
      saved: listSaved(savedIn) }, choose, forget);
    el.appendChild(shown.el);
    if (active) shown.focus();
  };
  const forget = async repo => {
    const db = await openSaved(repo, savedIn);
    await db?.clear(); db?.close();
  };
  const afterPick = () => {
    switcher = h("button", { type: "button", class: "ccity-switch", title: `Showing ${picked.repo}. Go back to the repo picker` }, "Switch repository");
    switcher.addEventListener("click", () => { unpick(); showPicker(); });
    const bar = viewer.el.querySelector(".ccity-bar");
    if (bar) bar.prepend(switcher); else el.appendChild(switcher);
    if (store) saver = autosave(viewer.world, store, { timer: win, lotsOnly: picked.kind === "github" });
    win?.addEventListener("pagehide", unload);
  };
  const unpick = () => {
    stopPlayers();
    turn++;
    win?.removeEventListener("pagehide", unload);
    saver?.stop(); saver?.flush(); saver = null;
    const db = store; store = null;
    Promise.resolve().then(() => db?.close());
    waiting?.(); waiting = null; note?.remove(); note = null;
    liveClient?.stop(); liveClient = null;
    viewer?.destroy(); viewer = null; picked = null;
    switcher?.remove(); switcher = null;
    active && (playing = editing = false, conceal());
  };
  async function choose(choice) {
    const mine = ++turn;
    shown?.el.remove(); shown = null;
    const db = await openSaved(choice.repo, savedIn);
    const saved = await db?.get("state").catch(() => null) ?? null;
    if (mine !== turn || destroyed) { db?.close(); return; }
    store = db; picked = choice;
    const state = loadOf(saved), lots = saved?.lots && typeof saved.lots === "object" ? saved.lots : undefined;
    if (choice.kind === "github") {
      liveClient = publicRepo(choice.repo, { ...github, store: db, fetch: picker.fetch, interval: picker.interval });
      return goLive(lots, error => { const repo = choice.repo; unpick(); showPicker(`Could not open ${repo}: ${error}`); });
    }
    const sample = choice.sample ? (typeof options.data === "function" ? options.data() : options.data) : null;
    mount(state?.data ?? sample ?? emptyCity(choice.repo), null, state ? lots : undefined);
    afterPick();
    if (!active) viewer.cancel();
  }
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
    /** With picker: the open choice { kind: "synthetic" | "github", repo }, or null while the picker shows. */
    get repo() { return picked ? { kind: picked.kind, repo: picked.repo } : null; },
    /** With picker: opens a choice as if picked ({ kind, repo }); resolves once it is mounted or loading. */
    pick(choice) {
      if (!picker) fail("pick needs a slide with picker");
      if (choice.kind === "github") choice = { ...choice, repo: parseRepo(choice.repo, github) };
      unpick(); shown?.el.remove(); shown = null; return choose(choice);
    },
    /** With picker: writes the open city's save now. */
    save() { return saver?.flush() ?? Promise.resolve(); },
    enter() {
      active = true;
      const moved = toBackdrop();
      if (viewer) {
        startPlayers();
        viewer.resume(); if (moved) viewer.fit();
        if (options.screen) viewer.fullscreen(true);
        if (player && options.replay?.autoplay !== false) player.play();
      } else if (picker) { if (!shown && !picked) showPicker(); else shown?.focus(); }
      else if (liveClient) goLive();
      else if (options.playlist != null) load();
      else mount(typeof options.data === "function" ? options.data() : options.data ?? null);
    },
    leave() { stopPlayers(); saver?.flush(); if (!viewer) liveClient?.stop(); player?.pause(); viewer?.closeEditor(); viewer?.fullscreen(false); viewer?.cancel(); active = playing = editing = false; conceal(); fromBackdrop(); },
    destroy() { stopPlayers(); if (picker) unpick(); shown?.el.remove(); shown = null; waiting?.(); waiting = null; liveClient?.stop(); player?.cancel(); player = null; viewer?.destroy(); viewer = null; destroyed = true; active = playing = editing = false; conceal(); fromBackdrop(); },
  };
}

module.exports = { slide };
