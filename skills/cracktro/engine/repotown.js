// Deck lifecycle adapter. Game implementation and participant controls come from the pinned RepoTown release.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroRepotown = api;
})(globalThis, function (root) {
  "use strict";
  const script = root.document?.currentScript?.src;
  const backdrops = new WeakMap();
  let loading = null;
  function load() {
    if (root.RepoTown) return Promise.resolve(root.RepoTown);
    if (!loading) loading = new Promise((resolve, reject) => {
      const el = root.document.createElement("script");
      el.type = "module";
      el.src = new URL("repotown/load.js", script).href;
      el.onload = () => root.RepoTown ? resolve(root.RepoTown) : reject(new Error("Repotown release did not define RepoTown"));
      el.onerror = () => { el.remove(); reject(new Error(`Could not load Repotown: ${el.src}`)); };
      root.document.head.appendChild(el);
    }).catch(error => { loading = null; throw error; });
    return loading;
  }
  function styles() {
    if (root.document.getElementById("cr-repotown-css")) return;
    const style = root.document.createElement("style");
    style.id = "cr-repotown-css";
    style.textContent = `
      .cr-repotown-backdrop + .stage:not([data-overview]),
      .cr-repotown-backdrop + .stage:not([data-overview]) > .slide.active { pointer-events: none; }
      .cr-repotown-hidden:not([data-overview]), .cr-repotown-hidden:not([data-overview]) * { visibility: hidden !important; }
      .ccity-fs:has(.cr-repotown-zen-button) { background: var(--city-bg, #0d1117); }
      .ccity.cr-repotown-zen :is(.ccity-head, .ccity-foot, .ccity-tip, .ccity-sr),
      .ccity.cr-repotown-zen .ccity-bar > :not(.cr-repotown-zen-button, .ccity-full) { display: none; }
      .cr-repotown-zen .ccity-bar { margin-left: auto; }
      .cr-repotown-zen .ccity-info { position: absolute; clip-path: inset(50%); }
      .cr-repotown-zen .ccity-cover { pointer-events: none; }`;
    root.document.head.appendChild(style);
  }
  function slide(options = {}) {
    if (!options.id) throw new Error("CracktroRepotown.slide requires an id");
    const el = root.document.createElement(options.embed ? "div" : "section");
    el.className = options.embed ? "cr-repotown" : "slide cr-repotown";
    el.style.cssText = "position:relative;width:100%;height:100%;";
    let active = false, destroyed = false, mounted = null, pending = null, error = null, layer = null, marker = null, stage = null, playing = false, editing = false;
    function conceal() {
      if (stage) stage.classList.toggle("cr-repotown-hidden", playing || editing);
    }
    // The release moves the viewer itself into its full-screen dialog. Keep
    // the Zen control and its shortcuts on that same node in both modes.
    function installZen(viewer) {
      const host = viewer.el;
      if (host.classList.contains("ccity-nogl")) return; // The building list is the only view.
      styles();
      const button = root.document.createElement("button");
      button.type = "button";
      button.className = "cr-repotown-zen-button";
      button.setAttribute("aria-keyshortcuts", "Z");
      host.querySelector(".ccity-full").before(button);
      function setZen(on) {
        host.classList.toggle("cr-repotown-zen", on);
        button.textContent = on ? "Exit Zen" : "Zen";
        button.title = on ? "Exit Zen mode (Z)" : "Zen mode (Z)";
        button.setAttribute("aria-pressed", String(on));
      }
      setZen(options.zen === true);
      button.addEventListener("click", () => {
        const enabled = !handle.zen;
        setZen(enabled);
        playing = !enabled;
        if (enabled && host.contains(root.document.activeElement)) button.focus({ preventScroll: true });
        conceal();
      });
      // A click on the read-only map must not send Escape to the spread behind the dialog.
      host.addEventListener("pointerdown", event => {
        if (handle.zen && viewer.isFullscreen() && !event.target.closest("button")) event.preventDefault();
      });
      host.addEventListener("keydown", event => {
        if (!handle.onKey(event)) {
          if (!handle.zen || ["Tab", "f", "F"].includes(event.key) ||
              (event.target.tagName === "BUTTON" && [" ", "Enter"].includes(event.key))) return;
          // The city consumes every keydown. Outside its dialog, Zen is a
          // read-only illustration, so the deck still owns navigation.
          if (!viewer.isFullscreen()) root.CracktroDeck?.deck()?.handleKey(event);
          else if (event.key === "Escape") viewer.fullscreen(false);
          if ((event.ctrlKey || event.metaKey || event.altKey) && !event.defaultPrevented) return;
        }
        event.preventDefault();
        event.stopPropagation();
      }, true);
    }
    for (const type of ["pointerdown", "wheel", "keydown"]) el.addEventListener(type, event => {
      if (!active || handle.zen || event.target.closest?.(".ccity-full, .cr-repotown-zen-button") ||
          (event.type === "keydown" && (["Tab", "Shift", "Control", "Alt", "Meta", "f", "F", "z", "Z"].includes(event.key) || event.ctrlKey || event.metaKey || event.altKey))) return;
      playing = true;
      conceal();
    }, { capture: true, passive: true });
    function toBackdrop() {
      stage = options.backdrop && el.closest(".stage");
      if (!stage || layer) return;
      styles();
      marker = root.document.createElement("div");
      marker.className = "cr-repotown-anchor";
      marker.style.cssText = el.style.cssText;
      el.before(marker);
      backdrops.set(marker, el);
      layer = root.document.createElement("div");
      layer.className = "cr-repotown-backdrop";
      if (stage.classList.contains("cracktro-stage-only")) layer.classList.add("cracktro-stage-only");
      layer.inert = stage.inert;
      layer.style.cssText = "position:fixed;inset:0;";
      layer.appendChild(el);
      stage.before(layer);
    }
    function fromBackdrop() {
      if (!layer) return;
      marker.replaceWith(el);
      layer.remove();
      stage.classList.remove("cr-repotown-hidden");
      layer = marker = null;
      stage = null;
    }
    function showError(reason) {
      error = reason;
      fromBackdrop();
      if (!active || destroyed) return;
      const note = root.document.createElement("p");
      note.setAttribute("role", "alert");
      note.textContent = `Repotown unavailable: ${reason.message}`;
      el.replaceChildren(note);
    }
    const handle = {
      id: options.id, group: options.group ?? "repotown", el, notes: options.notes, reading: options.reading,
      get viewer() { return mounted?.viewer ?? null; },
      get zen() { return !!handle.viewer?.el.classList.contains("cr-repotown-zen"); },
      onKey(event) {
        if (!active || event.key.toLowerCase() !== "z" || event.ctrlKey || event.metaKey || event.altKey ||
            event.target?.closest?.("input, textarea, select, [contenteditable], dialog, [role=dialog]:not(.ccity-fs), [role=menu]")) return false;
        const toggle = handle.viewer?.el.querySelector(".cr-repotown-zen-button");
        if (!toggle || toggle.checkVisibility?.({ visibilityProperty: true }) === false) return false;
        if (!event.repeat) toggle.click();
        return true;
      },
      get player() { return mounted?.player ?? null; },
      get loading() { return pending; },
      get error() { return error ?? mounted?.error ?? null; },
      enter() {
        if (destroyed) throw new Error("Cannot enter a destroyed Repotown slide");
        active = true;
        if (mounted) return Promise.resolve();
        if (pending) return pending;
        error = null;
        pending = load().then(api => {
          if (!active || destroyed) return;
          el.replaceChildren();
          toBackdrop();
          mounted = api.mount(el, { ...options, room: options.room ?? root.CracktroRoom,
            onReady(viewer) { installZen(viewer); options.onReady?.(viewer); },
            onEditor(open) { editing = open; conceal(); options.onEditor?.(open); } });
        }).catch(showError).finally(() => { pending = null; });
        return pending;
      },
      leave() {
        active = false;
        mounted?.destroy();
        mounted = null;
        playing = editing = false;
        fromBackdrop();
      },
      destroy() { handle.leave(); destroyed = true; },
    };
    return handle;
  }
  return {
    load, slide,
    backdropHosts(within) {
      return Array.from(within.querySelectorAll(".cr-repotown-anchor"), marker => backdrops.get(marker)).filter(Boolean);
    },
  };
});
