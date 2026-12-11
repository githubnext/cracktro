/* Hierarchical, canvas-based treemaps. Browser: CracktroTreemap; Node: require().
 * Layout and normalization are dependency-free; the viewer uses CracktroDeck.h.
 * See treemap.md for input, navigation, lifecycle and scaling limits.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroTreemap = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const PALETTE = ["#0072b2", "#a85800", "#007f5c", "#975583", "#176d91", "#b74700", "#655b00", "#666666"];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const fail = message => { throw new Error(`CracktroTreemap: ${message}`); };

  /** Nested node, array of nested roots, or { nodes: [{ id, parent?, value? }] }. Never mutates input. */
  function normalize(input) {
    const nodes = [], byId = new Map();
    const forest = { id: null, label: "Forest", parent: null, children: [], total: 0, leaves: 0 };
    byId.set(null, forest);
    const add = (source, parent) => {
      if (!source || typeof source !== "object" || Array.isArray(source)) fail("every node must be an object");
      const id = source.id == null ? `@node:${nodes.length}` : String(source.id);
      if (!id || byId.has(id)) fail(`empty or duplicate id: ${id}`);
      const value = source.value ?? 1;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) fail(`node ${id}: value must be finite and nonnegative`);
      const node = { id, label: String(source.label ?? source.name ?? id), value, parent, children: [], total: 0, leaves: 0 };
      if (source.color != null) node.color = String(source.color);
      if (source.data !== undefined) node.data = source.data;
      nodes.push(node); byId.set(id, node);
      return node;
    };
    if (input && !Array.isArray(input) && Array.isArray(input.nodes)) {
      for (const source of input.nodes) add(source, source.parent == null ? null : String(source.parent));
      for (const node of nodes) {
        const parent = byId.get(node.parent);
        if (!parent) fail(`node ${node.id}: unknown parent ${node.parent}`);
        parent.children.push(node);
      }
    } else {
      const seen = new WeakSet();
      const roots = Array.isArray(input) ? input : [input];
      const stack = roots.map(source => ({ source, parent: forest })).reverse();
      while (stack.length) {
        const { source, parent } = stack.pop();
        if (source && typeof source === "object") {
          if (seen.has(source)) fail("cyclic or shared nested node");
          seen.add(source);
        }
        const node = add(source, parent.id);
        parent.children.push(node);
        if (source.children != null && !Array.isArray(source.children)) fail(`node ${node.id}: children must be an array`);
        const children = source.children || [];
        for (let i = children.length - 1; i >= 0; i--) stack.push({ source: children[i], parent: node });
      }
    }
    const order = [forest];
    for (let i = 0; i < order.length; i++) for (const child of order[i].children) order.push(child);
    if (order.length !== nodes.length + 1) fail("cyclic parent hierarchy");
    for (let i = order.length - 1; i >= 0; i--) {
      const node = order[i];
      node.total = node.children.length ? node.children.reduce((sum, child) => sum + child.total, 0) : node === forest ? 0 : node.value;
      node.leaves = node.children.length ? node.children.reduce((sum, child) => sum + child.leaves, 0) : node === forest ? 0 : 1;
      if (!Number.isFinite(node.total)) fail(`node ${node.id}: aggregate value overflow`);
      node.children.sort((a, b) => b.total - a.total);
      node.prefix = [0];
      for (const child of node.children) node.prefix.push(node.prefix[node.prefix.length - 1] + child.total);
      node.positive = node.children.findIndex(child => child.total === 0);
      if (node.positive < 0) node.positive = node.children.length;
    }
    return { root: forest, nodes, byId };
  }

  /** Binary weighted tiling, culled before descending. Rectangles are in CSS pixels. */
  function tiles(node, box, options = {}) {
    const { width = box.w, height = box.h, minArea = 36, maxTiles = 4000, maxDepth = 32 } = options;
    const output = [];
    if (!(node.total > 0) || !(box.w > 0 && box.h > 0)) return output;
    const stack = [{ node, ...box, depth: 0, color: node.color || PALETTE[0] }];
    while (stack.length && output.length < maxTiles) {
      const task = stack.pop();
      const { x, y, w, h, depth, color } = task;
      if (x + w <= 0 || y + h <= 0 || x >= width || y >= height || w <= 0 || h <= 0) continue;
      if (task.end !== undefined) {
        const { node: parent, start, end } = task;
        if (end - start === 1) {
          const child = parent.children[start];
          stack.push({ node: child, x, y, w, h, depth, color: child.color || (parent === node ? PALETTE[start % PALETTE.length] : color) });
          continue;
        }
        const prefix = parent.prefix, total = prefix[end] - prefix[start], half = prefix[start] + total / 2;
        if (!(total > 0)) continue;
        if (w * h < minArea || output.length + stack.length >= maxTiles - 2) {
          output.push({ node: parent, x, y, w, h, depth, color, count: end - start });
          continue;
        }
        let lo = start + 1, hi = end - 1;
        while (lo < hi) { const mid = (lo + hi) >>> 1; if (prefix[mid] < half) lo = mid + 1; else hi = mid; }
        let split = lo;
        if (split > start + 1 && Math.abs(prefix[split - 1] - half) < Math.abs(prefix[split] - half)) split--;
        const ratio = (prefix[split] - prefix[start]) / total;
        const a = w >= h ? { x, y, w: w * ratio, h } : { x, y, w, h: h * ratio };
        const b = w >= h ? { x: x + a.w, y, w: w - a.w, h } : { x, y: y + a.h, w, h: h - a.h };
        stack.push({ ...task, ...b, start: split }, { ...task, ...a, end: split });
        continue;
      }
      const current = task.node;
      output.push({ node: current, x, y, w, h, depth, color });
      if (!current.positive || depth >= maxDepth || w * h < minArea || w < 8 || h < 26) continue;
      stack.push({ node: current, x: x + 1, y: y + 20, w: w - 2, h: h - 21, depth: depth + 1, color, start: 0, end: current.positive });
    }
    return output;
  }

  const CSS = `
.ctm{--ctm-bg:var(--ui-bg,#0d1117);--ctm-fg:var(--ui-fg,#f0f6fc);position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:180px;background:var(--ctm-bg);color:var(--ctm-fg);font:13px var(--sans,system-ui,sans-serif);overflow:hidden;box-sizing:border-box}
.ctm *{box-sizing:border-box}.ctm button,.ctm input{font:inherit;color:inherit;background:var(--ctm-bg);border:1px solid var(--ui-border,#768390);border-radius:4px;padding:5px 8px;min-height:32px}
.ctm button{cursor:pointer}.ctm button:disabled{opacity:.45;cursor:default}.ctm :focus-visible{outline:2px solid var(--ui-accent,#58a6ff);outline-offset:-2px}
.ctm-bar{display:flex;flex-wrap:wrap;gap:4px;padding:6px;flex-shrink:0}.ctm-search{flex:1;min-width:100px;width:150px}.ctm-crumbs{display:flex;gap:4px;overflow:auto;padding:0 6px 6px;flex-shrink:0}
.ctm-crumbs button{white-space:nowrap}.ctm-map{position:relative;flex:1;min-height:0;overflow:hidden}.ctm canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.ctm-info{padding:6px;min-height:30px;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctm-results{position:absolute;z-index:2;right:6px;top:44px;max-width:90%;max-height:50%;overflow:auto;background:var(--ctm-bg);padding:6px;border:1px solid var(--ui-border,#768390)}
.ctm-results button{display:block;width:100%;text-align:left}.ctm-results[hidden]{display:none}
.ctm-sr{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ctm-sr:focus-within{z-index:3;inset:auto 6px 36px;width:calc(100% - 12px);height:auto;max-height:50%;overflow:auto;clip-path:none;white-space:normal;padding:6px;background:var(--ctm-bg);border:1px solid var(--ui-border,#768390)}.ctm-sr button{display:block;width:100%;text-align:left}
.ctm-fs{position:fixed;inset:0;z-index:2147483000;background:var(--ctm-bg,#0d1117)}
`;

  function ui() {
    if (typeof root.CracktroDeck?.h !== "function") fail("load engine/runtime.js before creating a viewer");
    return root.CracktroDeck;
  }

  function view(container, input, options = {}) {
    const { h } = ui(), doc = container.ownerDocument;
    const model = normalize(input);
    if (!doc.getElementById("cracktro-treemap-css")) doc.head.appendChild(h("style", { id: "cracktro-treemap-css", textContent: CSS }));
    const canvas = h("canvas", { tabIndex: 0, role: "img", "aria-label": "Treemap. Drag to pan, wheel to zoom. Use the node list to navigate with a keyboard." });
    const ctx = canvas.getContext("2d");
    if (!ctx) fail("Canvas 2D is unavailable");
    const bar = h("div", { class: "ctm-bar", role: "toolbar", "aria-label": "Treemap navigation" });
    const crumbs = h("nav", { class: "ctm-crumbs", "aria-label": "Treemap path" });
    const results = h("div", { class: "ctm-results", hidden: true, "aria-label": "Search results" });
    const info = h("div", { class: "ctm-info", role: "status", "aria-live": "polite" });
    const nodeList = h("div", { class: "ctm-sr", "aria-label": "Nodes in current branch" });
    const host = h("div", { class: "ctm", "aria-label": options.label || "Hierarchical treemap" },
      bar, crumbs, h("div", { class: "ctm-map" }, canvas), results, nodeList, info);
    container.appendChild(host);
    let current = model.root, selected = null, camera = { x: 0, y: 0, k: 1 }, history = [null], cursor = 0;
    let width = 1, height = 1, drawn = [], frame = 0, destroyed = false, overlay = null, marker = null, returnFocus = null;
    const listeners = [];
    const on = (el, event, fn, opts) => { el.addEventListener(event, fn, opts); listeners.push(() => el.removeEventListener(event, fn, opts)); };
    const button = (text, label, action, parent = bar) => {
      const b = h("button", { type: "button", title: label, "aria-label": label }, text);
      on(b, "click", action); parent.appendChild(b); return b;
    };
    const backButton = button("Back", "Back (Alt+Left)", () => travel(-1));
    const forwardButton = button("Forward", "Forward (Alt+Right)", () => travel(1));
    const upButton = button("Up", "Parent branch (Backspace)", () => focus(current.parent));
    button("Home", "Whole forest (Home)", () => focus(null));
    button("-", "Zoom out (-)", () => zoom(1 / 1.5));
    button("+", "Zoom in (+)", () => zoom(1.5));
    button("Fit", "Fit current branch (0)", () => fit());
    const fullButton = button("Full screen", "Toggle full screen (F)", () => fullscreen(!overlay));
    const search = h("input", { class: "ctm-search", type: "search", placeholder: "Find node (/)", "aria-label": "Find a node by label or id", maxLength: 200 });
    bar.appendChild(search);
    const summary = node => `${node.label}: ${node.total.toLocaleString()} (${node.leaves.toLocaleString()} leaves)`;
    const announce = () => { info.textContent = `${summary(selected || current)}${current.total === 0 ? ". No positive values to display." : ""}`; };
    const schedule = () => { if (!frame && !destroyed) frame = root.requestAnimationFrame(draw); };
    function draw() {
      frame = 0;
      if (destroyed) return;
      ctx.clearRect(0, 0, width, height);
      drawn = tiles(current, { x: camera.x, y: camera.y, w: width * camera.k, h: height * camera.k }, { width, height });
      ctx.font = "12px system-ui, sans-serif";
      ctx.textBaseline = "top";
      for (const tile of drawn) {
        const { x, y, w, h: th, node } = tile;
        ctx.fillStyle = tile.color; ctx.fillRect(x, y, w, th);
        ctx.strokeStyle = "#0d1117"; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, Math.max(0, w - 1), Math.max(0, th - 1));
        if (w >= 40 && th >= 18) {
          ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 2, w - 6, Math.min(18, th - 2)); ctx.clip();
          ctx.fillStyle = "#ffffff"; ctx.fillText(tile.count ? `${tile.count} nodes` : node.label, x + 5, y + 4); ctx.restore();
        }
      }
      if (selected) {
        const tile = drawn.find(t => t.node === selected && !t.count);
        if (tile) { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.strokeRect(tile.x + 2, tile.y + 2, Math.max(0, tile.w - 4), Math.max(0, tile.h - 4)); }
      }
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width), hh = Math.max(1, rect.height);
      camera.x *= w / width; camera.y *= hh / height; width = w; height = hh;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); schedule();
    }
    function fit() { camera = { x: 0, y: 0, k: 1 }; schedule(); }
    function zoom(factor, x = width / 2, y = height / 2) {
      const k = clamp(camera.k * factor, 1, 65536), ratio = k / camera.k;
      camera = { x: x - (x - camera.x) * ratio, y: y - (y - camera.y) * ratio, k }; schedule();
    }
    function refresh() {
      backButton.disabled = cursor === 0; forwardButton.disabled = cursor === history.length - 1; upButton.disabled = current === model.root;
      // These short-lived controls do not retain event listeners in the viewer's lifecycle registry.
      crumbs.replaceChildren(); nodeList.replaceChildren();
      const path = [];
      for (let node = current; node; node = node === model.root ? null : model.byId.get(node.parent)) path.push(node);
      const addNodeButton = (parent, node, text) => {
        const b = h("button", { type: "button" }, text);
        b.addEventListener("click", () => focus(node.id)); parent.appendChild(b);
      };
      const ordered = path.reverse();
      const shown = ordered.length > 12 ? [ordered[0], ...ordered.slice(-11)] : ordered;
      for (const node of shown) addNodeButton(crumbs, node, node.label);
      for (const node of current.children.slice(0, 100)) addNodeButton(nodeList, node, summary(node));
      if (current.children.length > 100) nodeList.appendChild(h("p", {}, "First 100 children. Search to reach any other node."));
      announce(); schedule();
    }
    function focus(id, record = true) {
      if (destroyed) return;
      const node = model.byId.get(id == null ? null : String(id));
      if (!node) fail(`unknown node ${id}`);
      if (node !== current && record) { history.splice(cursor + 1); history.push(node.id); cursor++; }
      current = node; selected = null; results.hidden = true; fit(); refresh();
    }
    function travel(delta) {
      const next = cursor + delta;
      if (next < 0 || next >= history.length) return;
      cursor = next; focus(history[cursor], false);
    }
    function find(query, limit = 50) {
      const q = String(query).trim().toLowerCase(), matches = [];
      if (!q) return matches;
      for (const node of model.nodes) {
        if (node.label.toLowerCase().includes(q) || node.id.toLowerCase().includes(q)) matches.push(node);
        if (matches.length >= limit) break;
      }
      return matches;
    }
    on(search, "input", () => {
      const matches = find(search.value);
      results.replaceChildren(); results.hidden = !search.value.trim();
      for (const node of matches) {
        const b = h("button", { type: "button" }, `${node.label} [${node.id}]`);
        b.addEventListener("click", () => { focus(node.id); canvas.focus(); }); results.appendChild(b);
      }
      if (!matches.length) results.appendChild(h("p", {}, "No matching nodes."));
      info.textContent = `${matches.length}${matches.length === 50 ? "+" : ""} matches. Tab to browse results.`;
    });
    const position = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * width / r.width, y: (e.clientY - r.top) * height / r.height };
    };
    const pick = p => {
      for (let i = drawn.length - 1; i >= 0; i--) {
        const t = drawn[i];
        if (p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h) return t;
      }
      return null;
    };
    on(canvas, "wheel", e => {
      e.preventDefault(); const p = position(e);
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -500, 500) * .002), p.x, p.y);
    }, { passive: false });
    const pointers = new Map();
    let gesture = null, moved = false;
    const rebase = () => {
      const ps = [...pointers.values()];
      gesture = ps.length ? { camera: { ...camera }, center: ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0],
        distance: ps.length > 1 ? Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y) : 0 } : null;
    };
    on(canvas, "pointerdown", e => {
      if (e.button !== 0) return;
      canvas.focus(); canvas.setPointerCapture(e.pointerId);
      if (!pointers.size) moved = false; else moved = true;
      pointers.set(e.pointerId, position(e)); rebase();
    });
    on(canvas, "pointermove", e => {
      const p = position(e);
      if (!pointers.has(e.pointerId)) {
        const tile = pick(p);
        canvas.title = tile ? tile.count ? `${tile.count} nodes in ${tile.node.label}. Click to zoom.` : summary(tile.node) : "";
        return;
      }
      pointers.set(e.pointerId, p);
      const ps = [...pointers.values()], center = ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : p;
      const ratio = ps.length > 1 && gesture.distance > 0 ? Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y) / gesture.distance : 1;
      const k = clamp(gesture.camera.k * ratio, 1, 65536), scale = k / gesture.camera.k;
      const dx = center.x - gesture.center.x, dy = center.y - gesture.center.y;
      if (Math.abs(dx) + Math.abs(dy) > 4 || ps.length > 1) moved = true;
      if (!moved) return;
      camera = { x: center.x - (gesture.center.x - gesture.camera.x) * scale, y: center.y - (gesture.center.y - gesture.camera.y) * scale, k }; schedule();
    });
    const endPointer = (e, activate) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId); rebase();
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (activate && !moved) {
        const p = position(e), tile = pick(p), node = tile?.node || null;
        if (tile?.count) zoom(4, p.x, p.y);
        else if (node?.children.length && node !== current) focus(node.id);
        else { selected = node; announce(); schedule(); options.onSelect?.(node); }
      }
    };
    on(canvas, "pointerup", e => endPointer(e, true));
    on(canvas, "dblclick", e => { const p = position(e); zoom(2, p.x, p.y); });
    on(canvas, "pointercancel", e => endPointer(e, false));
    on(canvas, "lostpointercapture", e => { pointers.delete(e.pointerId); rebase(); });
    function fullscreen(on) {
      if (destroyed || !!on === !!overlay) return !!overlay;
      if (on) {
        returnFocus = doc.activeElement;
        const cs = root.getComputedStyle(host);
        overlay = h("div", { class: "ctm-fs", role: "dialog", "aria-modal": "true", "aria-label": "Treemap full screen" });
        for (const token of ["--ui-bg", "--ui-fg", "--ui-border", "--ui-accent", "--sans", "--ctm-bg", "--ctm-fg"]) {
          const value = cs.getPropertyValue(token); if (value) overlay.style.setProperty(token, value);
        }
        marker = doc.createComment("cracktro-treemap"); host.before(marker);
        overlay.appendChild(host); doc.body.appendChild(overlay); canvas.focus();
      } else {
        marker.replaceWith(host); marker = null; overlay.remove(); overlay = null;
        if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
        returnFocus = null;
      }
      fullButton.textContent = overlay ? "Exit full screen" : "Full screen";
      fullButton.setAttribute("aria-pressed", String(!!overlay)); resize(); return !!overlay;
    }
    on(host, "keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        if (!results.hidden) { results.hidden = true; search.focus(); }
        else fullscreen(false);
        return;
      }
      if (overlay && e.key === "Tab") {
        const all = [...host.querySelectorAll("button:not(:disabled),input,canvas")].filter(el => !el.closest("[hidden]"));
        const first = all[0], last = all[all.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
        return;
      }
      if (e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey) return;
      let handled = true;
      if (e.altKey && e.key === "ArrowLeft") travel(-1);
      else if (e.altKey && e.key === "ArrowRight") travel(1);
      else if (e.altKey) handled = false;
      else if (e.key === "+" || e.key === "=") zoom(1.5);
      else if (e.key === "-") zoom(1 / 1.5);
      else if (e.key === "0") fit();
      else if (e.key === "Home") focus(null);
      else if (e.key === "Backspace") focus(current.parent);
      else if (e.key.toLowerCase() === "f") fullscreen(!overlay);
      else if (e.key === "/") search.focus();
      else if (e.key.startsWith("Arrow")) {
        camera.x += e.key === "ArrowLeft" ? 60 : e.key === "ArrowRight" ? -60 : 0;
        camera.y += e.key === "ArrowUp" ? 60 : e.key === "ArrowDown" ? -60 : 0; schedule();
      } else handled = false;
      if (handled) e.preventDefault();
    });
    // Keep wheel and pointer input from becoming deck gestures.
    for (const event of ["wheel", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend"]) on(host, event, e => e.stopPropagation());
    const observer = new root.ResizeObserver(resize); observer.observe(canvas);
    refresh(); resize();
    const api = {
      el: host, model, focus, back: () => travel(-1), forward: () => travel(1), up: () => focus(current.parent),
      home: () => focus(null), fit, zoom, find, fullscreen,
      isFullscreen: () => !!overlay, current: () => current.id, camera: () => ({ ...camera }),
      stats: () => ({ nodes: model.nodes.length, drawn: drawn.length }),
      destroy() {
        if (destroyed) return;
        fullscreen(false); destroyed = true; observer.disconnect();
        root.cancelAnimationFrame(frame); for (const remove of listeners) remove();
        pointers.clear(); host.remove();
      },
    };
    if (options.focus != null) focus(options.focus);
    if (options.screen) fullscreen(true);
    return api;
  }

  function slide(options) {
    if (!options?.id || options.data == null) fail("slide requires id and data");
    const { h } = ui();
    const el = h(options.embed ? "div" : "section", {
      class: options.embed ? "ctm-embed" : "slide ctm-slide",
      style: "position:relative;width:100%;height:100%;",
    });
    let viewer = null;
    return {
      id: options.id, el, notes: options.notes, reading: options.reading,
      get viewer() { return viewer; },
      enter() {
        viewer ||= view(el, options.data, { ...options, screen: false, label: options.title });
        if (options.screen) viewer.fullscreen(true);
      },
      leave() { viewer?.fullscreen(false); },
      destroy() { viewer?.destroy(); viewer = null; },
    };
  }

  return { normalize, tiles, view, slide };
});
