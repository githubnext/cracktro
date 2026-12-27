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
  function slide(options = {}) {
    if (!options.id) throw new Error("CracktroRepotown.slide requires an id");
    const el = root.document.createElement(options.embed ? "div" : "section");
    el.className = options.embed ? "cr-repotown" : "slide cr-repotown";
    el.style.cssText = "position:relative;width:100%;height:100%;";
    let active = false, destroyed = false, mounted = null, pending = null, error = null, layer = null, marker = null, stage = null, playing = false, editing = false;
    function conceal() {
      if (stage) stage.classList.toggle("cr-repotown-hidden", playing || editing);
    }
    for (const type of ["pointerdown", "wheel", "keydown"]) el.addEventListener(type, event => {
      if (!active || (event.type === "keydown" && (["Tab", "Shift", "Control", "Alt", "Meta"].includes(event.key) || event.ctrlKey || event.metaKey || event.altKey))) return;
      playing = true;
      conceal();
    }, { capture: true, passive: true });
    function toBackdrop() {
      stage = options.backdrop && el.closest(".stage");
      if (!stage || layer) return;
      if (!root.document.getElementById("cr-repotown-css")) {
        const style = root.document.createElement("style");
        style.id = "cr-repotown-css";
        style.textContent = `
          .cr-repotown-backdrop + .stage:not([data-overview]),
          .cr-repotown-backdrop + .stage:not([data-overview]) > .slide.active { pointer-events: none; }
          .cr-repotown-hidden:not([data-overview]), .cr-repotown-hidden:not([data-overview]) * { visibility: hidden !important; }`;
        root.document.head.appendChild(style);
      }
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
