// cracktro-runtime: cracktro-d3.js
// D3-shaped authoring over CracktroViz. Author code runs on a retained virtual SVG tree, one draw per state;
// each settled tree compiles to a portable scene that CracktroViz animates on the slide's step clock.
// No D3 code is bundled: selections, scales, shapes, axes and layouts below are small reimplementations.
(() => {
  "use strict";

  class CracktroD3Error extends Error {}
  const fail = message => { throw new CracktroD3Error(`CracktroD3: ${message}`); };
  let ctx = null; // the active compile: { uid, warnings, timings, ends, born }
  const warn = message => { if (ctx) ctx.warnings.add(message); };

  // ---------- Virtual SVG nodes ----------
  const NS = "http://www.w3.org/2000/svg";
  class VNode {
    constructor(tag, owner) {
      this.localName = this.tagName = this.nodeName = tag;
      this.namespaceURI = NS;
      this.ownerDocument = owner ?? null;
      this.attrs = new Map();
      this.styles = new Map();
      this.children = [];
      this.parentNode = null;
      this._text = "";
      this.uid = ctx ? ++ctx.uid : 0;
      if (ctx) ctx.born.add(this);
    }
    get childNodes() { return this.children; }
    get firstChild() { return this.children[0] ?? null; }
    get lastChild() { return this.children.at(-1) ?? null; }
    get nextSibling() { const s = this.parentNode?.children; return s ? s[s.indexOf(this) + 1] ?? null : null; }
    get previousSibling() { const s = this.parentNode?.children; return s ? s[s.indexOf(this) - 1] ?? null : null; }
    get parentElement() { return this.parentNode; }
    get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this._text; }
    set textContent(value) {
      for (const child of this.children) child.parentNode = null;
      this.children = [];
      this._text = value == null ? "" : String(value);
    }
    get style() {
      const node = this;
      return {
        setProperty(name, value) { node.styles.set(name, String(value)); },
        removeProperty(name) { node.styles.delete(name); },
        getPropertyValue(name) { return node.styles.get(name) ?? ""; },
      };
    }
    get classList() {
      const node = this, list = () => (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
      const write = names => names.length ? node.setAttribute("class", names.join(" ")) : node.removeAttribute("class");
      return {
        contains: name => list().includes(name),
        add: (...names) => write([...new Set([...list(), ...names])]),
        remove: (...names) => write(list().filter(n => !names.includes(n))),
        toggle(name, force) { const on = force ?? !list().includes(name); on ? this.add(name) : this.remove(name); return on; },
      };
    }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    hasAttribute(name) { return this.attrs.has(name); }
    setAttribute(name, value) {
      name = String(name).replace(/^xlink:/, "");
      if (/^on/i.test(name)) fail(`event handler attribute "${name}" is not allowed; slides are not interactive through markup`);
      value = String(value);
      if ((name === "href" || name === "src") && !/^#[\w-]+$/.test(value)) fail(`${name} must be a #fragment`);
      this.attrs.set(name, value);
    }
    removeAttribute(name) { this.attrs.delete(name); }
    setAttributeNS(_, name, value) { this.setAttribute(name, value); }
    removeAttributeNS(_, name) { this.removeAttribute(name); }
    appendChild(child) { return this.insertBefore(child, null); }
    append(...children) { for (const c of children) this.appendChild(c); }
    insertBefore(child, before) {
      child.parentNode?.removeChild(child);
      const i = before ? this.children.indexOf(before) : -1;
      if (i < 0) this.children.push(child); else this.children.splice(i, 0, child);
      child.parentNode = this;
      this._text = "";
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
      return child;
    }
    remove() { this.parentNode?.removeChild(this); }
    contains(node) { for (let n = node; n; n = n.parentNode) if (n === this) return true; return false; }
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
    querySelectorAll(selector) {
      const match = compile(selector), out = [];
      const walk = node => { for (const c of node.children) { if (match(c, this)) out.push(c); walk(c); } };
      walk(this);
      return out;
    }
    matches(selector) { return compile(selector)(this, null); }
    cloneNode(deep) {
      const copy = new VNode(this.localName, this.ownerDocument);
      copy.attrs = new Map(this.attrs);
      copy.styles = new Map(this.styles);
      copy._text = this._text;
      if (deep) for (const c of this.children) copy.appendChild(c.cloneNode(true));
      return copy;
    }
    // Text metrics are estimates: CracktroD3 never measures a live font.
    getComputedTextLength() {
      warn("getComputedTextLength() and getBBox() are estimates (0.6em per character); avoid layout that depends on them");
      return this.textContent.length * 0.6 * fontSizeOf(this);
    }
    getBBox() {
      const w = this.getComputedTextLength(), h = fontSizeOf(this);
      return { x: num(this.getAttribute("x")), y: num(this.getAttribute("y")) - h, width: w, height: h };
    }
    getTotalLength() { warn("getTotalLength() is not available; animate paths by morphing their data instead"); return 0; }
    addEventListener() { warn("event listeners are ignored; use the slide's step, keys or controls instead"); }
    removeEventListener() {}
    dispatchEvent() { return true; }
  }
  const num = (v, fallback = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fallback; };
  function fontSizeOf(node) {
    for (let n = node; n; n = n.parentNode) {
      const size = n.styles?.get("font-size") ?? n.getAttribute?.("font-size") ?? fontShorthand(n.styles?.get("font"))?.size;
      if (size != null) return num(size, 14);
    }
    return 14;
  }

  // Simple CSS selectors: tag, .class, #id, [attr], [attr=value], *, compound, descendant, child (>), lists (,).
  const selectorCache = new Map();
  function compile(selector) {
    if (typeof selector !== "string") fail("selectors must be strings");
    if (selectorCache.has(selector)) return selectorCache.get(selector);
    const alternatives = selector.split(",").map(part => {
      const tokens = part.trim().replace(/\s*>\s*/g, " > ").split(/\s+/).filter(Boolean);
      if (!tokens.length) fail(`empty selector "${selector}"`);
      const steps = [];
      let relation = " ";
      for (const token of tokens) {
        if (token === ">") { relation = ">"; continue; }
        steps.push({ relation, test: simple(token, selector) });
        relation = " ";
      }
      return steps;
    });
    const fn = (node, scope) => alternatives.some(steps => matchSteps(node, steps, steps.length - 1, scope));
    selectorCache.set(selector, fn);
    return fn;
  }
  function simple(token, selector) {
    const re = /([.#]?[\w-]+|\*|\[[\w-]+(?:[~|^$*]?=["']?[^\]"']*["']?)?\]|:[\w-]+(?:\([^)]*\))?)/gy;
    const parts = [];
    let m, at = 0;
    while (at < token.length && (re.lastIndex = at, m = re.exec(token))) { parts.push(m[0]); at = re.lastIndex; }
    if (at !== token.length) fail(`unsupported selector "${selector}"; use tag, .class, #id, [attr] and > or descendant combinators`);
    const tests = parts.map(p => {
      if (p === "*") return () => true;
      if (p[0] === ".") return n => (n.getAttribute("class") ?? "").split(/\s+/).includes(p.slice(1));
      if (p[0] === "#") return n => n.getAttribute("id") === p.slice(1);
      if (p[0] === "[") {
        const [, name, value] = /^\[([\w-]+)(?:=["']?([^"']*)["']?)?\]$/.exec(p) ?? fail(`unsupported attribute selector ${p}`);
        return n => value === undefined ? n.hasAttribute(name) : n.getAttribute(name) === value;
      }
      if (p === ":first-child") return n => n.parentNode?.children[0] === n;
      if (p === ":last-child") return n => n.parentNode?.children.at(-1) === n;
      if (p[0] === ":") fail(`unsupported pseudo-class ${p}`);
      return n => n.localName === p;
    });
    return node => tests.every(t => t(node));
  }
  function matchSteps(node, steps, i, scope) {
    if (!steps[i].test(node)) return false;
    if (i === 0) return true;
    if (steps[i].relation === ">") {
      const parent = node.parentNode;
      return !!parent && parent !== scope && matchSteps(parent, steps, i - 1, scope);
    }
    for (let n = node.parentNode; n && n !== scope; n = n.parentNode) if (matchSteps(n, steps, i - 1, scope)) return true;
    return false;
  }

  // ---------- Selection (d3-selection semantics on virtual nodes) ----------
  class EnterNode {
    constructor(parent, datum, key) {
      this.ownerDocument = parent.ownerDocument;
      this._next = null;
      this._parent = parent;
      this.__data__ = datum;
      if (key !== undefined) this.__key__ = key;
    }
    appendChild(child) { return this._parent.insertBefore(child, this._next); }
    insertBefore(child, next) { return this._parent.insertBefore(child, next); }
    querySelector(s) { return this._parent.querySelector(s); }
    querySelectorAll(s) { return this._parent.querySelectorAll(s); }
  }
  const constant = v => () => v;
  const valueOf = (value, node, i, group) => typeof value === "function" ? value.call(node, node.__data__, i, group) : value;
  const isNode = n => n instanceof VNode;

  class Selection {
    constructor(groups, parents) { this._groups = groups; this._parents = parents; }
    select(selector) {
      const pick = typeof selector === "function" ? selector : function () { return this.querySelector(selector); };
      return new Selection(this._groups.map(group => group.map((node, i) => {
        if (!node) return undefined;
        const sub = pick.call(node, node.__data__, i, group);
        if (sub && "__data__" in node) sub.__data__ = node.__data__;
        // The join key becomes the appended node's identity (see markId).
        if (sub && node instanceof EnterNode && node.__key__ !== undefined) sub.__key__ = node.__key__;
        return sub ?? undefined;
      })), this._parents);
    }
    selectAll(selector) {
      const pick = typeof selector === "function" ? selector : function () { return this.querySelectorAll(selector); };
      const groups = [], parents = [];
      for (const group of this._groups) group.forEach((node, i) => {
        if (!node) return;
        groups.push([...(pick.call(node, node.__data__, i, group) ?? [])]);
        parents.push(node);
      });
      return new Selection(groups, parents);
    }
    selectChild(selector) {
      const match = selector === undefined ? () => true : typeof selector === "function" ? selector : n => n.matches(selector);
      return this.select(function () { return this.children.find(match) ?? null; });
    }
    selectChildren(selector) {
      const match = selector === undefined ? () => true : typeof selector === "function" ? selector : n => n.matches(selector);
      return this.selectAll(function () { return this.children.filter(match); });
    }
    filter(test) {
      const keep = typeof test === "function" ? test : function () { return this.matches(test); };
      return new Selection(this._groups.map(group => group.filter((node, i) => node && keep.call(node, node.__data__, i, group))), this._parents);
    }
    data(value, key) {
      if (value === undefined) return this.nodes().map(n => n.__data__);
      const enterGroups = [], updateGroups = [], exitGroups = [];
      this._groups.forEach((group, j) => {
        const parent = this._parents[j];
        const data = [...(valueOf(value, parent, j, this._parents) ?? [])];
        const n = group.length, m = data.length;
        const enter = new Array(m), update = new Array(m), exit = new Array(n);
        if (key) {
          const byKey = new Map(), keys = new Array(n);
          for (let i = 0; i < n; i++) {
            const node = group[i];
            if (!node) continue;
            keys[i] = String(key.call(node, node.__data__, i, group));
            if (byKey.has(keys[i])) exit[i] = node; else byKey.set(keys[i], node);
          }
          for (let i = 0; i < m; i++) {
            const k = String(key.call(parent, data[i], i, data));
            const node = byKey.get(k);
            if (node) { update[i] = node; node.__data__ = data[i]; node.__key__ = k; byKey.delete(k); }
            else enter[i] = new EnterNode(parent, data[i], k);
          }
          for (let i = 0; i < n; i++) if (group[i] && byKey.get(keys[i]) === group[i]) exit[i] = group[i];
        } else {
          if (m > 1 && data.some(d => d !== null && typeof d === "object"))
            warn("data() without a key joins by index, so marks swap identities when rows reorder, enter or exit; pass a key such as d => d.id");
          for (let i = 0; i < m; i++) {
            if (i < n && group[i]) { update[i] = group[i]; group[i].__data__ = data[i]; }
            else enter[i] = new EnterNode(parent, data[i]);
          }
          for (let i = m; i < n; i++) if (group[i]) exit[i] = group[i];
        }
        // Enter nodes insert before the next updating node, as in D3.
        for (let i0 = 0, i1 = 0; i0 < m; i0++) {
          const previous = enter[i0];
          if (!previous) continue;
          if (i0 >= i1) i1 = i0 + 1;
          let next;
          while (!(next = update[i1]) && ++i1 < m);
          previous._next = next ?? null;
        }
        enterGroups.push(enter); updateGroups.push(update); exitGroups.push(exit);
      });
      const update = new Selection(updateGroups, this._parents);
      update._enter = new Selection(enterGroups, this._parents);
      update._exit = new Selection(exitGroups, this._parents);
      return update;
    }
    enter() { return this._enter ?? new Selection(this._groups.map(g => new Array(g.length)), this._parents); }
    exit() { return this._exit ?? new Selection(this._groups.map(g => new Array(g.length)), this._parents); }
    join(onenter, onupdate, onexit) {
      let enter = this.enter(), update = this;
      const exit = this.exit();
      if (typeof onenter === "function") { enter = onenter(enter); if (enter) enter = enter.selection?.() ?? enter; }
      else enter = enter.append(String(onenter));
      if (onupdate != null) { update = onupdate(update); if (update) update = update.selection?.() ?? update; }
      if (onexit == null) exit.remove(); else onexit(exit);
      return enter && update ? enter.merge(update).order() : update;
    }
    merge(other) {
      other = other.selection?.() ?? other;
      return new Selection(this._groups.map((group, j) => {
        const o = other._groups[j] ?? [];
        return Array.from({ length: Math.max(group.length, o.length) }, (_, i) => group[i] ?? o[i]);
      }), this._parents);
    }
    order() {
      for (const group of this._groups) {
        let next;
        for (let i = group.length - 1; i >= 0; i--) {
          const node = group[i];
          if (!node || !isNode(node)) continue;
          if (next && node.nextSibling !== next) next.parentNode.insertBefore(node, next);
          next = node;
        }
      }
      return this;
    }
    sort(compare = (a, b) => a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN) {
      const by = (a, b) => a && b ? compare(a.__data__, b.__data__) : !a - !b;
      return new Selection(this._groups.map(group => group.filter(Boolean).sort(by)), this._parents).order();
    }
    call(fn, ...args) { fn(this, ...args); return this; }
    nodes() { return this._groups.flat().filter(Boolean); }
    node() { return this.nodes()[0] ?? null; }
    size() { return this.nodes().length; }
    empty() { return !this.node(); }
    each(fn) { for (const group of this._groups) group.forEach((node, i) => node && fn.call(node, node.__data__, i, group)); return this; }
    attr(name, value) {
      if (value === undefined && typeof name === "string") return this.node()?.getAttribute(name);
      if (typeof name === "object") { for (const [k, v] of Object.entries(name)) this.attr(k, v); return this; }
      return this.each(function (d, i, g) {
        const v = valueOf(value, this, i, g);
        if (v == null) this.removeAttribute(name); else this.setAttribute(name, v);
      });
    }
    style(name, value, priority) {
      if (value === undefined && typeof name === "string") return this.node()?.styles.get(name) ?? "";
      if (typeof name === "object") { for (const [k, v] of Object.entries(name)) this.style(k, v, priority); return this; }
      return this.each(function (d, i, g) {
        const v = valueOf(value, this, i, g);
        if (v == null) this.styles.delete(name); else this.styles.set(name, String(v));
      });
    }
    property(name, value) {
      if (/^(?:innerHTML|outerHTML|srcdoc|insertAdjacentHTML)$/.test(name)) fail(`.property("${name}") is not allowed; build nodes with append() and text()`);
      if (value === undefined) return this.node()?.[name];
      return this.each(function (d, i, g) {
        const v = valueOf(value, this, i, g);
        if (name === "textContent") this.textContent = v; else if (v == null) delete this[name]; else this[name] = v;
      });
    }
    classed(names, value) {
      const list = String(names).trim().split(/\s+/);
      if (value === undefined) { const n = this.node(); return !!n && list.every(c => n.classList.contains(c)); }
      return this.each(function (d, i, g) {
        const on = valueOf(value, this, i, g);
        for (const c of list) this.classList.toggle(c, !!on);
      });
    }
    text(value) {
      if (value === undefined) return this.node()?.textContent;
      return this.each(function (d, i, g) { const v = valueOf(value, this, i, g); this.textContent = v == null ? "" : v; });
    }
    html() { fail(".html() is not allowed; use .text() or append() elements"); }
    raise() { return this.each(function () { const p = this.parentNode; if (p && p.lastChild !== this) p.appendChild(this); }); }
    lower() { return this.each(function () { const p = this.parentNode; if (p && p.firstChild !== this) p.insertBefore(this, p.firstChild); }); }
    append(name) {
      const create = creator(name);
      return this.select(function () { return this.appendChild(create.apply(this, arguments)); });
    }
    insert(name, before) {
      const create = creator(name);
      const where = before == null ? () => null : typeof before === "function" ? before : function () { return this.querySelector(before); };
      return this.select(function () { return this.insertBefore(create.apply(this, arguments), where.apply(this, arguments) || null); });
    }
    remove() { return this.each(function () { if (isNode(this)) this.remove(); }); }
    clone(deep) { return this.select(function () { const c = this.cloneNode(deep); this.parentNode.insertBefore(c, this.nextSibling); return c; }); }
    datum(value) {
      if (value === undefined) return this.node()?.__data__;
      return this.each(function (d, i, g) { this.__data__ = valueOf(value, this, i, g); });
    }
    on(type, listener) {
      if (listener === undefined) return undefined;
      warn(`.on("${type}") listeners are ignored; slides advance by steps, not pointer events`);
      return this;
    }
    dispatch() { return this; }
    interrupt() { return this; }
    transition(name) { return new Transition(this, name); }
    selection() { return this; }
    *[Symbol.iterator]() { yield* this.nodes(); }
  }
  function creator(name) {
    if (typeof name === "function") return name;
    const tag = String(name).replace(/^svg:/, "");
    if (!/^[a-zA-Z][\w-]*$/.test(tag)) fail(`append() takes an element name, not markup: "${String(name).slice(0, 40)}"`);
    return function () { return new VNode(tag, this.ownerDocument); };
  }

  // ---------- Transitions: timed targets, not a clock ----------
  // Writes queue until the draw ends (D3 starts transitions after the current task), then apply in order.
  // Each touched node records [delay, delay + duration] in ms; the compiler turns that into a per-mark window
  // inside the step, so staggers and "after the lines move" sequencing survive without a timer.
  const DEFAULT_DURATION = 250;
  class Transition {
    constructor(selection, name, after) {
      this._sel = selection.selection?.() ?? selection;
      this._ops = [];
      this._delay = undefined;
      this._duration = undefined;
      this._after = after;
      this._listeners = { start: [], end: [] };
      this._parent = name instanceof Transition ? name : undefined;
      ctx?.transitions.push(this);
      if (!ctx) fail("transitions only run inside draw()");
    }
    timing(node, i, group) {
      const own = (value, fallback) => value === undefined ? fallback : num(valueOf(value, node, i, group), fallback);
      let base = { delay: 0, duration: DEFAULT_DURATION };
      if (this._parent) for (let n = node; n; n = n.parentNode) {
        const t = this._parent._resolved?.get(n);
        if (t) { base = t; break; }
      }
      if (this._after) {
        const t = this._after._resolved?.get(node) ?? { delay: 0, duration: DEFAULT_DURATION };
        base = { delay: t.delay + t.duration, duration: t.duration };
      }
      return { delay: own(this._delay, this._after ? base.delay : base.delay), duration: own(this._duration, base.duration) };
    }
    selection() { return this._sel; }
    transition() { return new Transition(this._sel, undefined, this); }
    duration(value) { if (value === undefined) return DEFAULT_DURATION; this._duration = value; return this; }
    delay(value) { if (value === undefined) return 0; this._delay = value; return this; }
    ease() { return this; }
    easeVarying() { return this; }
    attr(name, value) { this._ops.push(["attr", name, value]); return this; }
    style(name, value) { this._ops.push(["style", name, value]); return this; }
    text(value) { this._ops.push(["text", value]); return this; }
    attrTween(name, factory) { if (factory === undefined) return undefined; this._ops.push(["attrTween", name, factory]); return this; }
    styleTween(name, factory) { if (factory === undefined) return undefined; this._ops.push(["styleTween", name, factory]); return this; }
    textTween(factory) { if (factory === undefined) return undefined; this._ops.push(["textTween", factory]); return this; }
    tween(name, factory) { if (factory === undefined) return undefined; this._ops.push(["tween", name, factory]); return this; }
    remove() { this._ops.push(["remove"]); return this; }
    on(type, listener) {
      const kind = String(type).split(".")[0];
      if (listener === undefined) return undefined;
      if (kind === "start" || kind === "end") this._listeners[kind].push(listener);
      return this;
    }
    end() { return Promise.resolve(); }
    interrupt() { return this; }
    each(fn) { this._sel.each(fn); return this; }
    call(fn, ...args) { fn(this, ...args); return this; }
    nodes() { return this._sel.nodes(); }
    node() { return this._sel.node(); }
    size() { return this._sel.size(); }
    empty() { return this._sel.empty(); }
    select(s) { return new Transition(this._sel.select(s), this); }
    selectAll(s) { return new Transition(this._sel.selectAll(s), this); }
    selectChild(s) { return new Transition(this._sel.selectChild(s), this); }
    selectChildren(s) { return new Transition(this._sel.selectChildren(s), this); }
    filter(test) { return new Transition(this._sel.filter(test), this); }
    merge(other) { return new Transition(this._sel.merge(other.selection?.() ?? other), this); }
    // Called once per draw, in creation order, after author code returns.
    _run() {
      this._resolved = new Map();
      const groups = this._sel._groups;
      for (const group of groups) group.forEach((node, i) => {
        if (!isNode(node)) return;
        const t = this.timing(node, i, group);
        this._resolved.set(node, t);
        const span = ctx.timings.get(node);
        ctx.timings.set(node, span ? [Math.min(span[0], t.delay), Math.max(span[1], t.delay + t.duration)] : [t.delay, t.delay + t.duration]);
        if (ctx.born.has(node) && !node.__enterState && this._ops.some(op => op[0] !== "remove")) node.__enterState = snapshot(node);
      });
      for (const fn of this._listeners.start) this._sel.each(fn);
      for (const group of groups) group.forEach((node, i) => {
        if (!isNode(node)) return;
        const d = node.__data__;
        for (const [op, a, b] of this._ops) {
          if (op === "attr") { const v = valueOf(b, node, i, group); v == null ? node.removeAttribute(a) : node.setAttribute(a, v); }
          else if (op === "style") { const v = valueOf(b, node, i, group); v == null ? node.styles.delete(a) : node.styles.set(a, String(v)); }
          else if (op === "text") { const v = valueOf(a, node, i, group); node.textContent = v == null ? "" : v; }
          else if (op === "attrTween") node.setAttribute(a, b.call(node, d, i, group)?.(1));
          else if (op === "styleTween") node.styles.set(a, String(b.call(node, d, i, group)?.(1)));
          else if (op === "textTween") { node.textContent = a.call(node, d, i, group)?.(1); node.__count = true; }
          else if (op === "tween") {
            const before = node.textContent, step = b.call(node, d, i, group);
            step?.call(node, 1);
            if (node.textContent !== before) node.__count = true;
          } else if (op === "remove") node.__exiting = true;
        }
      });
      // Transitions started from an end listener settle in the same state; their own end listeners would loop.
      if (!ctx.settling) for (const fn of this._listeners.end) ctx.ends.push(() => this._sel.each(fn));
    }
  }
  function snapshot(node) {
    const seen = new Map();
    const take = n => { seen.set(n, { attrs: new Map(n.attrs), styles: new Map(n.styles), text: n._text }); n.children.forEach(take); };
    take(node);
    return seen.get(node);
  }

  // ---------- Settled tree -> CracktroViz marks ----------
  const INHERITED = ["fill", "stroke", "stroke-width", "font-size", "font-family", "font-weight", "text-anchor", "dominant-baseline",
    "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "fill-opacity", "stroke-opacity", "color"];
  const QUIET = new Set(["id", "class", "transform", "style", "role", "focusable", "pointer-events", "cursor", "shape-rendering",
    "text-rendering", "font-variant-numeric", "vector-effect", "xmlns", "version", "preserveAspectRatio", "width", "height",
    "viewBox", "display", "visibility", "opacity", "tabindex", "ry", "lengthAdjust", "textLength", "font-style",
    "alignment-baseline", "paint-order", "letter-spacing", ...INHERITED]);
  const GEOMETRY = { rect: ["x", "y", "width", "height", "rx"], circle: ["cx", "cy", "r"], ellipse: ["cx", "cy", "rx", "ry"],
    line: ["x1", "y1", "x2", "y2"], polyline: ["points"], polygon: ["points"], path: ["d"], text: ["x", "y", "dx", "dy"],
    tspan: ["x", "y", "dx", "dy"], g: [], svg: ["x", "y"], a: ["href"] };
  const SKIPPED = new Set(["defs", "clipPath", "mask", "marker", "linearGradient", "radialGradient", "pattern", "filter", "symbol",
    "style", "title", "desc", "metadata"]);
  const PAINT = /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]+|(?:rgb|hsl)a?\([0-9.,% /+-]+\)|var\(--[\w-]+\))$/i;

  function fontShorthand(font) {
    if (!font) return undefined;
    const m = /^\s*(?:(normal|italic|oblique)\s+)?(?:(normal|small-caps)\s+)?(?:(normal|bold|bolder|lighter|\d{3})\s+)?(\d+(?:\.\d+)?)px(?:\/[\d.]+\w*)?\s+(.+)$/.exec(font);
    return m ? { weight: m[3], size: m[4], family: m[5].trim() } : undefined;
  }
  function presentation(node, state) {
    const attrs = state?.attrs ?? node.attrs, styles = state?.styles ?? node.styles;
    const out = {};
    const font = fontShorthand(styles.get("font"));
    if (styles.has("font") && !font) warn(`style("font", "${styles.get("font")}") was not understood; use font-size, font-weight and font-family`);
    if (font) Object.assign(out, { "font-size": font.size, "font-family": font.family, ...(font.weight ? { "font-weight": font.weight } : {}) });
    for (const key of INHERITED) {
      const v = styles.get(key) ?? attrs.get(key);
      if (v != null && v !== "inherit") out[key] = v;
    }
    return out;
  }
  const multiply = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const IDENTITY = [1, 0, 0, 1, 0, 0];
  function parseTransform(value) {
    let m = IDENTITY;
    if (!value) return m;
    const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
    let match, consumed = "";
    while ((match = re.exec(value))) {
      consumed += match[0];
      const a = match[2].trim().split(/[\s,]+/).filter(Boolean).map(Number);
      if (a.some(v => !Number.isFinite(v))) fail(`invalid transform "${value}"`);
      const [x = 0, y] = a;
      let t;
      switch (match[1]) {
        case "matrix": t = a; break;
        case "translate": t = [1, 0, 0, 1, x, y ?? 0]; break;
        case "scale": t = [x, 0, 0, y ?? x, 0, 0]; break;
        case "rotate": {
          const r = x * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), [, cx = 0, cy = 0] = a;
          t = multiply(multiply([1, 0, 0, 1, cx, cy], [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
          break;
        }
        case "skewX": t = [1, 0, Math.tan(x * Math.PI / 180), 1, 0, 0]; break;
        case "skewY": t = [1, Math.tan(x * Math.PI / 180), 0, 1, 0, 0]; break;
      }
      m = multiply(m, t);
    }
    if (!consumed && value.trim()) fail(`invalid transform "${value}"`);
    return m;
  }
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const scaleOf = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  const aligned = m => Math.abs(m[1]) < 1e-9 && Math.abs(m[2]) < 1e-9;

  // Curves and arcs sample at fixed counts so equal path structure keeps equal point counts across states.
  const CURVE_SAMPLES = 8, ARC_SAMPLES = 16;
  function parsePath(d) {
    const tokens = String(d).match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) ?? [];
    const paths = [];
    let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, current = null;
    const next = () => { const v = Number(tokens[i++]); if (!Number.isFinite(v)) fail(`malformed path data "${String(d).slice(0, 60)}"`); return v; };
    const push = (px, py) => { current.points.push([px, py]); x = px; y = py; };
    const cubic = (x1, y1, x2, y2, px, py) => {
      const x0 = x, y0 = y;
      for (let k = 1; k <= CURVE_SAMPLES; k++) {
        const t = k / CURVE_SAMPLES, u = 1 - t;
        push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * px,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * py);
      }
      cx = x2; cy = y2;
    };
    while (i < tokens.length) {
      if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
      else if (!cmd) fail(`malformed path data "${String(d).slice(0, 60)}"`);
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === "Z") { if (current) { current.closed = true; x = sx; y = sy; current = null; } cmd = ""; continue; }
      if (C === "M") {
        current = { points: [], closed: false }; paths.push(current);
        push(ox + next(), oy + next()); sx = x; sy = y; cx = x; cy = y;
        cmd = rel ? "l" : "L";
        continue;
      }
      if (!current) { current = { points: [[x, y]], closed: false }; paths.push(current); }
      if (C === "L") { push(ox + next(), oy + next()); cx = x; cy = y; }
      else if (C === "H") { push(ox + next(), y); cx = x; cy = y; }
      else if (C === "V") { push(x, oy + next()); cx = x; cy = y; }
      else if (C === "C") { const a = [next(), next(), next(), next(), next(), next()]; cubic(ox + a[0], oy + a[1], ox + a[2], oy + a[3], ox + a[4], oy + a[5]); }
      else if (C === "S") { const a = [next(), next(), next(), next()]; cubic(2 * x - cx, 2 * y - cy, ox + a[0], oy + a[1], ox + a[2], oy + a[3]); }
      else if (C === "Q" || C === "T") {
        const [qx, qy] = C === "Q" ? [ox + next(), oy + next()] : [2 * x - cx, 2 * y - cy];
        const px = ox + next(), py = oy + next();
        cubic(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), px + 2 / 3 * (qx - px), py + 2 / 3 * (qy - py), px, py);
        cx = qx; cy = qy;
      } else if (C === "A") {
        const rx0 = Math.abs(next()), ry0 = Math.abs(next()), phi = next() * Math.PI / 180, large = next(), sweep = next();
        const px = ox + next(), py = oy + next();
        arc(x, y, rx0, ry0, phi, large, sweep, px, py).forEach(p => push(...p));
        cx = x; cy = y;
      } else fail(`unsupported path command ${cmd}`);
    }
    return paths.filter(p => p.points.length > 1);
  }
  function arc(x1, y1, rx, ry, phi, large, sweep, x2, y2) {
    if (!rx || !ry || (x1 === x2 && y1 === y2)) return Array.from({ length: ARC_SAMPLES }, (_, k) => [x1 + (x2 - x1) * (k + 1) / ARC_SAMPLES, y1 + (y2 - y1) * (k + 1) / ARC_SAMPLES]);
    const c = Math.cos(phi), s = Math.sin(phi);
    const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = c * dx + s * dy, yp = -s * dx + c * dy;
    const lambda = xp * xp / (rx * rx) + yp * yp / (ry * ry);
    if (lambda > 1) { rx *= Math.sqrt(lambda); ry *= Math.sqrt(lambda); }
    const sign = large === sweep ? -1 : 1;
    const co = sign * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp)));
    const cxp = co * rx * yp / ry, cyp = -co * ry * xp / rx;
    const cxx = c * cxp - s * cyp + (x1 + x2) / 2, cyy = s * cxp + c * cyp + (y1 + y2) / 2;
    const angle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const t1 = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
    let dt = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
    if (!sweep && dt > 0) dt -= 2 * Math.PI; else if (sweep && dt < 0) dt += 2 * Math.PI;
    return Array.from({ length: ARC_SAMPLES }, (_, k) => {
      const t = t1 + dt * (k + 1) / ARC_SAMPLES;
      return [cxx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cyy + rx * Math.cos(t) * s + ry * Math.sin(t) * c];
    });
  }
  const points = value => {
    const n = String(value ?? "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
    const out = [];
    for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  };
  const em = (value, size) => {
    if (value == null || value === "") return 0;
    const m = /^(-?[\d.]+(?:e[-+]?\d+)?)(em|px)?$/.exec(String(value).trim().split(/[\s,]+/)[0]);
    if (!m) return 0;
    return Number(m[1]) * (m[2] === "em" ? size : 1);
  };

  // Mark identity is the D3 join key, made observable: a mark id is the path of tag.class segments from the
  // chart root, with [key] where data() bound one and :n for later unkeyed twins, e.g. "g.bars/g.bar[thu]/rect".
  // CracktroViz morphs marks whose ids match, so the key an author passes to data() is exactly what decides
  // whether a mark moves or fades, and it reads back in scenes, tests and the painted data-viz-id attributes.
  // Ids are fixed when a node is first compiled; a node re-created later under the same path reuses the id
  // (clear-and-redraw still morphs) unless the previous owner is still attached.
  const segmentOf = node => {
    const cls = String(node.getAttribute("class") ?? "").trim().split(/\s+/)[0];
    const base = node.localName + (cls ? `.${cls}` : "");
    if (node.__key__ !== undefined) return `${base}[${node.__key__}]`;
    let twins = 0;
    for (const sibling of node.parentNode?.children ?? []) {
      if (sibling === node) break;
      if (sibling.__key__ === undefined && sibling.localName === node.localName &&
          String(sibling.getAttribute("class") ?? "").trim().split(/\s+/)[0] === cls) twins++;
    }
    return twins ? `${base}:${twins}` : base;
  };
  const attached = node => { for (let n = node; n; n = n.parentNode) if (n === ctx.root) return true; return false; };
  function markId(node) {
    if (node === ctx.root || !node.parentNode) return "";
    if (node.__id !== undefined) return node.__id;
    const parent = markId(node.parentNode);
    let id = parent ? `${parent}/${segmentOf(node)}` : segmentOf(node);
    const owner = ctx.ids.get(id);
    if (owner && owner !== node && attached(owner)) {
      if (node.__key__ !== undefined) warn(`duplicate join key "${node.__key__}" under ${parent || "the root"}; keys must be unique within a data() call`);
      id += `~${node.uid}`;
    }
    ctx.ids.set(id, node);
    return node.__id = id;
  }

  function flatten(root, mode) {
    const marks = [], exits = [];
    const stateOf = n => mode === "enter" ? n.__enterState : undefined;
    const attrOf = (n, name) => { const s = stateOf(n); return s ? s.attrs.get(name) ?? null : n.getAttribute(name); };
    const styleOf = (n, name) => { const s = stateOf(n); return s ? s.styles.get(name) : n.styles.get(name); };
    function emit(node, mark, scope) {
      const id = mark.part ? `${markId(node)}#${mark.part}` : markId(node);
      delete mark.part;
      const out = { id, ...mark };
      const cls = attrOf(node, "class") ?? scope.className;
      if (cls && /^-?[_a-zA-Z][\w-]*(?: -?[_a-zA-Z][\w-]*)*$/.test(cls.trim().replace(/\s+/g, " "))) {
        out.className = cls.trim().replace(/\s+/g, " ");
        out.group = out.className.split(" ")[0];
      }
      const explicitGroup = attrOf(node, "data-viz-group")?.trim() || scope.vizGroup;
      if (explicitGroup) out.group = explicitGroup;
      const topology = attrOf(node, "data-topology")?.trim();
      if (topology) out.topology = topology;
      const viaAttr = attrOf(node, "data-via")?.trim();
      if (viaAttr && ["circle", "rect", "text"].includes(out.kind)) {
        const via = points(viaAttr).map(([u, v]) => apply(scope.matrix, u, v));
        if (via.length) out.via = via;
      }
      const pointIdsAttr = attrOf(node, "data-point-ids")?.trim();
      if (pointIdsAttr && out.points) {
        const pids = pointIdsAttr.split(/[\s,]+/).filter(Boolean);
        if (pids.length === out.points.length && new Set(pids).size === pids.length) out.pointIds = pids;
      }
      const p = scope.paint, size = scope.scale;
      const paint = key => {
        let v = p[key];
        if (v == null) return undefined;
        if (v === "currentColor" && p.color) v = p.color;
        if (v === "none" || PAINT.test(v)) return v;
        warn(`${key} "${v}" is not rendered (gradients, patterns and url() paints are unsupported); using the default`);
        return undefined;
      };
      const fill = paint("fill"), stroke = paint("stroke");
      if (fill !== undefined) out.fill = fill;
      if (stroke !== undefined) out.stroke = stroke;
      if (p["stroke-width"] != null) out.strokeWidth = Math.max(0, num(p["stroke-width"], 1) * size);
      const dash = p["stroke-dasharray"];
      if (dash && dash !== "none") {
        const parts = dash.split(/[\s,]+/).map(v => num(v, NaN) * size);
        if (parts.every(v => Number.isFinite(v) && v >= 0)) out.dash = parts.map(v => +v.toFixed(3)).join(" ");
      }
      if (/^(?:butt|round|square)$/.test(p["stroke-linecap"] ?? "")) out.lineCap = p["stroke-linecap"];
      if (/^(?:miter|round|bevel)$/.test(p["stroke-linejoin"] ?? "")) out.lineJoin = p["stroke-linejoin"];
      for (const [key, name] of [["fillOpacity", "fill-opacity"], ["strokeOpacity", "stroke-opacity"]])
        if (p[name] != null) out[key] = Math.max(0, Math.min(1, num(p[name], 1)));
      if (scope.opacity !== 1) out.opacity = Math.max(0, Math.min(1, scope.opacity));
      const title = node.children.find(c => c.localName === "title")?.textContent.trim();
      if (title) out.label = title;
      out.node = node;
      (scope.exiting ? exits : marks).push(out);
    }
    function textMarks(node, scope, x0, y0) {
      const p = scope.paint, m = scope.matrix;
      const size = num(p["font-size"], 14);
      const baseline = p["dominant-baseline"];
      const shift = /^(?:middle|central)$/.test(baseline ?? "") ? 0 : /hanging|text-before-edge/.test(baseline ?? "") ? 0.4 * size : -0.35 * size;
      const anchor = /^(?:start|middle|end)$/.test(p["text-anchor"] ?? "") ? p["text-anchor"] : undefined;
      const extra = {};
      if (p["font-weight"]) {
        const w = p["font-weight"] === "bolder" ? "bold" : p["font-weight"] === "lighter" ? "normal" : p["font-weight"];
        extra.fontWeight = /^\d+$/.test(w) ? Number(w) : w;
        if (!(extra.fontWeight === "bold" || extra.fontWeight === "normal" || Number.isInteger(extra.fontWeight))) delete extra.fontWeight;
      }
      if (p["font-family"] && /^[\w ,'"-]{1,120}$/.test(p["font-family"])) extra.fontFamily = p["font-family"];
      const rotate = aligned(m) ? 0 : Math.atan2(m[1], m[0]) * 180 / Math.PI;
      const at = (x, y, text, part) => {
        const [px, py] = apply(m, x, y + shift);
        const mark = { part, kind: "text", x: px, y: py, text, fontSize: size * scope.scale, ...extra };
        if (anchor) mark.anchor = anchor;
        if (Math.abs(rotate) > 1e-6) mark.rotate = rotate;
        if (node.__count) mark.count = true;
        return mark;
      };
      const spans = node.children.filter(c => c.localName === "tspan");
      if (!spans.length) {
        const text = node.textContent;
        if (text.trim()) emit(node, at(x0, y0, text), scope);
        return;
      }
      let y = y0;
      spans.forEach((span, k) => {
        const sx = attrOf(span, "x") != null ? num(attrOf(span, "x")) : x0;
        if (attrOf(span, "y") != null) y = num(attrOf(span, "y"));
        y += em(attrOf(span, "dy"), size);
        if (span.textContent.trim()) emit(node, at(sx + em(attrOf(span, "dx"), size), y, span.textContent, k ? String(k) : undefined), scope);
      });
    }
    function walk(node, scope) {
      const tag = node.localName;
      if (SKIPPED.has(tag)) {
        if (tag !== "title" && tag !== "desc" && tag !== "defs") warn(`<${tag}> is not rendered; clip with geometry and color with fill/stroke`);
        return;
      }
      if (["foreignObject", "image", "use", "script", "iframe", "video", "audio", "canvas"].includes(tag)) {
        warn(`<${tag}> is not rendered in CracktroD3; use SVG shapes and text`);
        return;
      }
      const display = styleOf(node, "display") ?? attrOf(node, "display");
      if (display === "none") return;
      for (const name of (stateOf(node)?.attrs ?? node.attrs).keys())
        if (!QUIET.has(name) && !(GEOMETRY[tag] ?? []).includes(name) && !/^(?:aria|data)-/.test(name))
          warn(`attribute "${name}" on <${tag}> is not rendered`);
      for (const name of (stateOf(node)?.styles ?? node.styles).keys())
        if (!QUIET.has(name) && name !== "font") warn(`style "${name}" is not rendered`);
      const local = presentation(node, stateOf(node));
      let matrix = multiply(scope.matrix, parseTransform(attrOf(node, "transform")));
      if (tag === "svg" && node !== root) matrix = multiply(matrix, [1, 0, 0, 1, num(attrOf(node, "x")), num(attrOf(node, "y"))]);
      const opacity = num(styleOf(node, "opacity") ?? attrOf(node, "opacity"), 1);
      const hidden = (styleOf(node, "visibility") ?? attrOf(node, "visibility")) === "hidden";
      const vizGroup = attrOf(node, "data-viz-group")?.trim() || scope.vizGroup;
      const inner = { ...scope, vizGroup, matrix, scale: scaleOf(matrix), paint: { ...scope.paint, ...local }, opacity: scope.opacity * opacity,
        exiting: scope.exiting || !!node.__exiting };
      const a = name => num(attrOf(node, name));
      const m = matrix, s = inner.scale;
      if (!hidden) switch (tag) {
        case "rect": {
          const w = Math.max(0, a("width")), h = Math.max(0, a("height")), x = a("x"), y = a("y");
          const rx = attrOf(node, "rx") ?? attrOf(node, "ry");
          if (aligned(m)) {
            const [px, py] = apply(m, x, y), [qx, qy] = apply(m, x + w, y + h);
            const mark = { kind: "rect", x: Math.min(px, qx), y: Math.min(py, qy), width: Math.abs(qx - px), height: Math.abs(qy - py) };
            if (rx != null) mark.rx = Math.max(0, num(rx) * s);
            emit(node, mark, inner);
          } else emit(node, { kind: "polygon", points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => apply(m, u, v)) }, inner);
          break;
        }
        case "circle": {
          const [x, y] = apply(m, a("cx"), a("cy"));
          emit(node, { kind: "circle", x, y, r: Math.max(0, a("r") * s) }, inner);
          break;
        }
        case "ellipse": {
          const cx = a("cx"), cy = a("cy"), rx = a("rx"), ry = a("ry");
          emit(node, { kind: "polygon", points: Array.from({ length: 48 }, (_, k) =>
            apply(m, cx + rx * Math.cos(k * Math.PI / 24), cy + ry * Math.sin(k * Math.PI / 24))) }, inner);
          break;
        }
        case "line": {
          const [x1, y1] = apply(m, a("x1"), a("y1")), [x2, y2] = apply(m, a("x2"), a("y2"));
          emit(node, { kind: "line", x1, y1, x2, y2 }, inner);
          break;
        }
        case "polyline": case "polygon": {
          const pts = points(attrOf(node, "points")).map(([u, v]) => apply(m, u, v));
          if (pts.length >= (tag === "polygon" ? 3 : 2)) emit(node, { kind: tag, points: pts }, inner);
          break;
        }
        case "path": {
          const d = attrOf(node, "d");
          if (!d) break;
          const filled = (inner.paint.fill ?? "black") !== "none";
          parsePath(d).forEach((sub, k) => {
            const pts = sub.points.map(([u, v]) => apply(m, u, v));
            const closed = sub.closed || filled;
            if (closed && pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-9) pts.pop();
            if (pts.length >= (closed ? 3 : 2)) emit(node, { part: k ? String(k) : undefined, kind: closed ? "polygon" : "polyline", points: pts }, inner);
          });
          break;
        }
        case "text": {
          const size = num(inner.paint["font-size"], 14);
          textMarks(node, inner, a("x") + em(attrOf(node, "dx"), size), a("y") + em(attrOf(node, "dy"), size));
          return;
        }
      }
      for (const child of node.children) walk(child, inner);
    }
    const rootPaint = presentation(root, stateOf(root));
    walk({ ...root, localName: "g", attrs: new Map([...root.attrs].filter(([k]) => k !== "transform" && !GEOMETRY.svg.includes(k))),
      styles: root.styles, children: root.children, uid: root.uid, getAttribute: k => k === "class" ? null : root.getAttribute(k), __exiting: false },
    { matrix: IDENTITY, scale: 1, paint: rootPaint, opacity: 1, exiting: false });
    return { marks, exits };
  }

  // ---------- d3-compatible helpers (reimplemented; algorithms follow D3's published behavior, ISC) ----------
  const ascending = (a, b) => a == null || b == null ? NaN : a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
  const descending = (a, b) => a == null || b == null ? NaN : b < a ? -1 : b > a ? 1 : b >= a ? 0 : NaN;
  const values = (data, f) => { const out = []; let i = -1; for (const d of data ?? []) { let v = f ? f(d, ++i, data) : d; if (v != null && (v = +v) >= v) out.push(v); } return out; };
  const raw = (data, f) => { const out = []; let i = -1; for (const d of data ?? []) { const v = f ? f(d, ++i, data) : d; if (v != null && v >= v) out.push(v); } return out; };
  const min = (d, f) => { let m; for (const v of raw(d, f)) if (m === undefined || v < m) m = v; return m; };
  const max = (d, f) => { let m; for (const v of raw(d, f)) if (m === undefined || v > m) m = v; return m; };
  const extent = (d, f) => [min(d, f), max(d, f)];
  const sum = (d, f) => values(d, f).reduce((a, b) => a + b, 0);
  const mean = (d, f) => { const v = values(d, f); return v.length ? sum(v) / v.length : undefined; };
  const quantileSorted = (v, p) => { if (!v.length) return undefined; const i = (v.length - 1) * p, i0 = Math.floor(i); return v[i0] + (v[Math.min(i0 + 1, v.length - 1)] - v[i0]) * (i - i0); };
  const quantile = (d, p, f) => quantileSorted(values(d, f).sort((a, b) => a - b), p);
  const median = (d, f) => quantile(d, 0.5, f);
  const variance = (d, f) => { const v = values(d, f); if (v.length < 2) return undefined; const m = sum(v) / v.length; return sum(v.map(x => (x - m) ** 2)) / (v.length - 1); };
  const deviation = (d, f) => { const v = variance(d, f); return v === undefined ? v : Math.sqrt(v); };
  function range(start, stop, step = 1) {
    if (stop === undefined) { stop = start; start = 0; }
    const n = Math.max(0, Math.ceil((stop - start) / step)) | 0;
    return Array.from({ length: n }, (_, i) => start + i * step);
  }
  function sort(data, ...fs) {
    const list = Array.from(data);
    if (!fs.length) return list.sort(ascending);
    if (fs.length === 1 && fs[0].length !== 1) return list.sort(fs[0]);
    return list.sort((a, b) => { for (const f of fs) { const c = ascending(f(a), f(b)); if (c) return c; } return 0; });
  }
  function nest(data, reduce, keys) {
    const go = (items, i) => {
      if (i >= keys.length) return reduce(items);
      const groups = new Map();
      items.forEach((d, j) => { const k = keys[i](d, j, items); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(d); });
      for (const [k, v] of groups) groups.set(k, go(v, i + 1));
      return groups;
    };
    return go(Array.from(data), 0);
  }
  const unnest = m => m instanceof Map ? [...m].map(([k, v]) => [k, unnest(v)]) : m;
  const group = (data, ...keys) => nest(data, v => v, keys);
  const groups = (data, ...keys) => unnest(group(data, ...keys));
  const rollup = (data, reduce, ...keys) => nest(data, reduce, keys);
  const rollups = (data, reduce, ...keys) => unnest(rollup(data, reduce, ...keys));
  const index = (data, ...keys) => nest(data, v => { if (v.length > 1) fail("d3.index: duplicate key"); return v[0]; }, keys);
  const cumsum = (data, f) => { let s = 0; return Float64Array.from(raw(data, f), v => (s += +v || 0)); };
  const count = (data, f) => values(data, f).length;
  const least = (data, cmp = ascending) => sort(data, cmp.length === 1 ? (a, b) => ascending(cmp(a), cmp(b)) : cmp)[0];
  const greatest = (data, cmp = ascending) => sort(data, cmp.length === 1 ? (a, b) => ascending(cmp(a), cmp(b)) : cmp).at(-1);
  const pairs = (data, f = (a, b) => [a, b]) => { const a = Array.from(data), out = []; for (let i = 1; i < a.length; i++) out.push(f(a[i - 1], a[i])); return out; };
  function bisector(f) {
    const cmp = f.length === 1 ? (d, x) => ascending(f(d), x) : f;
    const left = (a, x, lo = 0, hi = a.length) => { while (lo < hi) { const mid = (lo + hi) >>> 1; if (cmp(a[mid], x) < 0) lo = mid + 1; else hi = mid; } return lo; };
    const right = (a, x, lo = 0, hi = a.length) => { while (lo < hi) { const mid = (lo + hi) >>> 1; if (cmp(a[mid], x) <= 0) lo = mid + 1; else hi = mid; } return lo; };
    const center = (a, x, lo = 0, hi = a.length) => { const i = left(a, x, lo, hi - 1); return i > lo && f.length === 1 && Math.abs(f(a[i - 1]) - x) <= Math.abs(f(a[i]) - x) ? i - 1 : i; };
    return { left, right, center };
  }
  const bisectLeft = bisector(ascending).left, bisectRight = bisector(ascending).right;

  const e10 = Math.sqrt(50), e5 = Math.sqrt(10), e2 = Math.sqrt(2);
  function tickSpec(start, stop, count) {
    const step = (stop - start) / Math.max(0, count), power = Math.floor(Math.log10(step)), error = step / 10 ** power;
    const factor = error >= e10 ? 10 : error >= e5 ? 5 : error >= e2 ? 2 : 1;
    let i1, i2, inc;
    if (power < 0) {
      inc = 10 ** -power / factor; i1 = Math.round(start * inc); i2 = Math.round(stop * inc);
      if (i1 / inc < start) ++i1; if (i2 / inc > stop) --i2; inc = -inc;
    } else {
      inc = 10 ** power * factor; i1 = Math.round(start / inc); i2 = Math.round(stop / inc);
      if (i1 * inc < start) ++i1; if (i2 * inc > stop) --i2;
    }
    if (i2 < i1 && 0.5 <= count && count < 2) return tickSpec(start, stop, count * 2);
    return [i1, i2, inc];
  }
  function ticks(start, stop, count) {
    start = +start; stop = +stop; count = +count;
    if (!(count > 0)) return [];
    if (start === stop) return [start];
    const reverse = stop < start, [i1, i2, inc] = reverse ? tickSpec(stop, start, count) : tickSpec(start, stop, count);
    if (!(i2 >= i1)) return [];
    const n = i2 - i1 + 1, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const k = reverse ? i2 - i : i1 + i;
      out[i] = inc < 0 ? k / -inc : k * inc;
    }
    return out;
  }
  const tickIncrement = (start, stop, count) => tickSpec(+start, +stop, +count)[2];
  function tickStep(start, stop, count) {
    const reverse = +stop < +start, inc = reverse ? tickIncrement(stop, start, count) : tickIncrement(start, stop, count);
    return (reverse ? -1 : 1) * (inc < 0 ? 1 / -inc : inc);
  }

  // d3-format specifiers: [[fill]align][sign][symbol][0][width][,][.precision][~][type]
  const MINUS = "\u2212";
  const SI = ["y", "z", "a", "f", "p", "n", "\u00b5", "m", "", "k", "M", "G", "T", "P", "E", "Z", "Y"];
  function format(specifier) {
    const m = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i.exec(String(specifier));
    if (!m) fail(`invalid format "${specifier}"`);
    let [, fill = " ", align = ">", sign = "-", symbol, zero, width, comma, precision, trim, type = ""] = m;
    if (zero) { fill = "0"; align = "="; }
    precision = precision === undefined ? undefined : Number(precision.slice(1));
    if (!/^[%bcdeEfgGnoprsxX]?$/.test(type)) fail(`unsupported format type "${type}"`);
    return value => {
      let v = +value;
      let negative = v < 0 || Object.is(v, -0), body, suffix = "";
      v = Math.abs(v);
      if (!Number.isFinite(v)) body = Number.isNaN(v) ? "NaN" : "Infinity";
      else switch (type) {
        case "%": body = (v * 100).toFixed(precision ?? 6); suffix = "%"; break;
        case "f": body = v.toFixed(precision ?? 6); break;
        case "d": body = Math.round(v).toString(); break;
        case "e": body = v.toExponential(precision ?? 6); break;
        case "g": body = v.toPrecision(Math.max(1, precision ?? 6)); break;
        case "r": body = Number(v.toPrecision(Math.max(1, precision ?? 6))).toFixed(Math.max(0, (precision ?? 6) - 1 - Math.floor(Math.log10(v || 1)))); break;
        case "s": {
          const e = v ? Math.max(-8, Math.min(8, Math.floor(Math.log10(v) / 3))) : 0;
          body = (v / 10 ** (e * 3)).toPrecision(Math.max(1, precision ?? 6));
          suffix = SI[e + 8];
          break;
        }
        case "x": case "X": body = Math.round(v).toString(16); if (type === "X") body = body.toUpperCase(); break;
        case "o": body = Math.round(v).toString(8); break;
        case "b": body = Math.round(v).toString(2); break;
        case "c": body = String(value); negative = false; break;
        default: body = precision === undefined ? String(v) : v.toPrecision(Math.max(1, precision)); trim = trim || precision === undefined;
      }
      if (trim && /\./.test(body) && !/e/.test(body)) body = body.replace(/\.?0+$/, "");
      if (negative && Number(body.replace(/[^\d.]/g, "")) === 0 && sign !== "+") negative = false;
      if (comma) { const [int, frac] = body.split("."); body = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac !== undefined ? "." + frac : ""); }
      const prefix = (negative ? (sign === "(" ? "(" : MINUS) : sign === "+" ? "+" : sign === " " ? " " : "") + (symbol === "$" ? "$" : "");
      const end = suffix + (negative && sign === "(" ? ")" : "");
      let out = prefix + body + end;
      const pad = width ? Math.max(0, Number(width) - out.length) : 0;
      if (pad) {
        const fillers = fill.repeat(pad);
        out = align === "<" ? out + fillers : align === "^" ? fillers.slice(0, pad >> 1) + out + fillers.slice(pad >> 1)
          : align === "=" ? prefix + fillers + body + end : fillers + out;
      }
      return out;
    };
  }
  const precisionFixed = step => Math.max(0, -Math.floor(Math.log10(Math.abs(step))));

  // Colors: hex, rgb() and CSS named colors interpolate in RGB; other paints switch at the midpoint.
  const NAMED = Object.fromEntries("aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32"
    .split(" ").reduce((pairs, v, i, a) => (i % 2 ? pairs : [...pairs, [v, a[i + 1]]]), []));
  class Rgb {
    constructor(r, g, b, opacity = 1) { Object.assign(this, { r, g, b, opacity }); }
    brighter(k = 1) { const f = 1 / 0.7 ** k; return new Rgb(this.r * f, this.g * f, this.b * f, this.opacity); }
    darker(k = 1) { const f = 0.7 ** k; return new Rgb(this.r * f, this.g * f, this.b * f, this.opacity); }
    copy(o = {}) { return Object.assign(new Rgb(this.r, this.g, this.b, this.opacity), o); }
    rgb() { return this; }
    displayable() { return [this.r, this.g, this.b].every(c => c >= -0.5 && c < 255.5) && this.opacity >= 0 && this.opacity <= 1; }
    formatHex() { return "#" + [this.r, this.g, this.b].map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join(""); }
    formatRgb() { return this.toString(); }
    toString() {
      const c = [this.r, this.g, this.b].map(v => Math.max(0, Math.min(255, Math.round(v))));
      return this.opacity === 1 ? `rgb(${c.join(", ")})` : `rgba(${c.join(", ")}, ${Math.max(0, Math.min(1, this.opacity))})`;
    }
  }
  function color(spec) {
    if (spec instanceof Rgb) return spec.copy();
    const s = String(spec ?? "").trim().toLowerCase();
    let hex = /^#([\da-f]{3,8})$/.exec(s)?.[1] ?? NAMED[s];
    if (hex) {
      if (hex.length <= 4) hex = [...hex].map(c => c + c).join("");
      const n = hex.match(/../g).map(h => parseInt(h, 16));
      return new Rgb(n[0], n[1], n[2], n.length > 3 ? n[3] / 255 : 1);
    }
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(s);
    if (m) return new Rgb(+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]);
    const h = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+))?\s*\)$/.exec(s);
    if (h) {
      const hue = (+h[1] % 360) / 360, sat = +h[2] / 100, light = +h[3] / 100;
      const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat, p = 2 * light - q;
      const f = t => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); };
      return new Rgb(f(hue + 1 / 3), f(hue), f(hue - 1 / 3), h[4] === undefined ? 1 : +h[4]);
    }
    return null;
  }
  const rgb = (r, g, b, opacity) => g === undefined ? color(r) : new Rgb(+r, +g, +b, opacity ?? 1);
  const interpolateNumber = (a, b) => t => a * (1 - t) + b * t;
  const interpolateRound = (a, b) => t => Math.round(a * (1 - t) + b * t);
  const interpolateRgb = (a, b) => {
    const p = color(a), q = color(b);
    if (!p || !q) return t => t < 1 ? a : b;
    return t => new Rgb(p.r + (q.r - p.r) * t, p.g + (q.g - p.g) * t, p.b + (q.b - p.b) * t, p.opacity + (q.opacity - p.opacity) * t).toString();
  };
  const NUMBER = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
  function interpolateString(a, b) {
    a = String(a); b = String(b);
    const an = a.match(NUMBER) ?? [], parts = b.split(NUMBER), bn = b.match(NUMBER) ?? [];
    return t => parts.reduce((out, s, i) => out + s + (i < bn.length ? (i < an.length ? +an[i] * (1 - t) + +bn[i] * t : bn[i]) : ""), "");
  }
  function interpolate(a, b) {
    if (typeof b === "number") return interpolateNumber(+a, b);
    if (b instanceof Date) { const x = +a, y = +b; return t => new Date(x * (1 - t) + y * t); }
    if (typeof b === "string") return color(b) ? interpolateRgb(a, b) : interpolateString(a, b);
    if (b instanceof Rgb) return interpolateRgb(a, b);
    if (Array.isArray(b)) { const fs = b.map((v, i) => interpolate(a?.[i], v)); return t => fs.map(f => f(t)); }
    if (b && typeof b === "object") { const fs = Object.entries(b).map(([k, v]) => [k, interpolate(a?.[k], v)]); return t => Object.fromEntries(fs.map(([k, f]) => [k, f(t)])); }
    return () => b;
  }
  const piecewise = (fn, list) => { const fs = list.slice(1).map((v, i) => fn(list[i], v)), n = fs.length; return t => { const i = Math.max(0, Math.min(n - 1, Math.floor(t * n))); return fs[i](t * n - i); }; };
  const VIRIDIS = "440154 482878 3e4989 31688e 26828e 1f9e89 35b779 6ece58 b5de2b fde725".split(" ").map(h => "#" + h);
  const RDBU = "67001f b2182b d6604d f4a582 fddbc7 f7f7f7 d1e5f0 92c5de 4393c3 2166ac 053061".split(" ").map(h => "#" + h);
  const interpolateViridis = piecewise(interpolateRgb, VIRIDIS);
  const interpolateRdBu = piecewise(interpolateRgb, RDBU);
  const interpolateBlues = interpolateRgb("#f7fbff", "#08306b");
  const interpolateGreys = interpolateRgb("#ffffff", "#000000");
  const schemeCategory10 = "1f77b4 ff7f0e 2ca02c d62728 9467bd 8c564b e377c2 7f7f7f bcbd22 17becf".split(" ").map(h => "#" + h);
  const schemeTableau10 = "4e79a7 f28e2c e15759 76b7b2 59a14f edc949 af7aa1 ff9da7 9c755f bab0ab".split(" ").map(h => "#" + h);
  const schemeOkabeIto = "0072b2 e69f00 009e73 cc79a7 56b4e9 d55e00 f0e442 999999".split(" ").map(h => "#" + h);

  // ---------- Scales ----------
  const keyOf = v => v instanceof Date ? +v : v;
  function continuous(transform = x => x, untransform = x => x, kind = "linear") {
    let domain = [0, 1], rangeValues = [0, 1], clampOn = false, unknown, interp = interpolate, rounded = false;
    function bisect(x) {
      const d = domain.map(v => transform(+v));
      const n = Math.min(d.length, rangeValues.length) - 1;
      const reverse = d[n] < d[0];
      const dd = reverse ? d.slice().reverse() : d, rr = reverse ? rangeValues.slice().reverse() : rangeValues;
      let i = bisectRight(dd, x, 1, n) - 1;
      i = Math.max(0, Math.min(n - 1, i));
      return [dd[i], dd[i + 1], rr[i], rr[i + 1]];
    }
    function scale(x) {
      if (x == null || Number.isNaN(+x)) return unknown;
      let t = transform(+x);
      if (clampOn) { const d = domain.map(v => transform(+v)); t = Math.max(Math.min(...d), Math.min(Math.max(...d), t)); }
      const [d0, d1, r0, r1] = bisect(t);
      const u = d1 === d0 ? 0.5 : (t - d0) / (d1 - d0);
      const out = (rounded ? interpolateRound : interp)(r0, r1)(u);
      return out;
    }
    scale.invert = y => {
      const r = rangeValues.map(Number), d = domain.map(v => transform(+v));
      const n = Math.min(d.length, r.length) - 1, reverse = r[n] < r[0];
      const rr = reverse ? r.slice().reverse() : r, dd = reverse ? d.slice().reverse() : d;
      let i = Math.max(0, Math.min(n - 1, bisectRight(rr, +y, 1, n) - 1));
      let u = rr[i + 1] === rr[i] ? 0.5 : (+y - rr[i]) / (rr[i + 1] - rr[i]);
      if (clampOn) u = Math.max(0, Math.min(1, u));
      const v = untransform(dd[i] + (dd[i + 1] - dd[i]) * u);
      return kind === "time" ? new Date(v) : v;
    };
    scale.domain = d => d === undefined ? domain.slice() : (domain = Array.from(d, v => kind === "time" ? new Date(+v) : +v), scale);
    scale.range = r => r === undefined ? rangeValues.slice() : (rangeValues = Array.from(r), scale);
    scale.rangeRound = r => (rangeValues = Array.from(r), rounded = true, scale);
    scale.clamp = c => c === undefined ? clampOn : (clampOn = !!c, scale);
    scale.interpolate = f => f === undefined ? interp : (interp = f, scale);
    scale.unknown = (...u) => u.length ? (unknown = u[0], scale) : unknown;
    scale.copy = () => continuous(transform, untransform, kind).domain(domain).range(rangeValues).clamp(clampOn).interpolate(interp).unknown(unknown);
    if (kind === "time") Object.assign(scale, timeMethods(scale));
    else {
      scale.ticks = (count = 10) => { const d = domain; return ticks(+d[0], +d.at(-1), count); };
      scale.tickFormat = (count = 10, spec) => {
        const step = tickStep(+domain[0], +domain.at(-1), count);
        if (spec == null || spec === "") return format(`,.${precisionFixed(step)}f`);
        const m = /^(.*?)(\.\d+)?([a-z%])?$/i.exec(spec) ?? [];
        if (m[2] !== undefined) return format(spec);
        const p = m[3] === "%" ? precisionFixed(step * 100) : m[3] === "s" ? undefined : /^[ef]$/.test(m[3] ?? "") ? precisionFixed(step) : undefined;
        return format(p === undefined ? spec : `${m[1]}.${p}${m[3] ?? ""}`);
      };
      scale.nice = (count = 10) => {
        const d = domain.slice();
        let i0 = 0, i1 = d.length - 1, start = +d[i0], stop = +d[i1], prestep;
        if (stop < start) { [start, stop] = [stop, start]; [i0, i1] = [i1, i0]; }
        for (let k = 0; k < 10; k++) {
          const step = tickIncrement(start, stop, count);
          if (step === prestep) { d[i0] = start; d[i1] = stop; domain = d; return scale; }
          if (step > 0) { start = Math.floor(start / step) * step; stop = Math.ceil(stop / step) * step; }
          else if (step < 0) { start = Math.ceil(start * step) / step; stop = Math.floor(stop * step) / step; }
          else break;
          prestep = step;
        }
        return scale;
      };
    }
    return scale;
  }
  const withArgs = (scale, args) => {
    if (args.length === 1) scale.range(args[0]);
    else if (args.length >= 2) scale.domain(args[0]).range(args[1]);
    return scale;
  };
  const scaleLinear = (...args) => withArgs(continuous(), args);
  const scalePow = (...args) => {
    let k = 1;
    const make = () => continuous(x => Math.sign(x) * Math.abs(x) ** k, x => Math.sign(x) * Math.abs(x) ** (1 / k));
    let s = make();
    const wrap = inner => { const f = x => inner(x); Object.assign(f, inner); f.exponent = e => e === undefined ? k : (k = e, wrap(make().domain(inner.domain()).range(inner.range()))); f.copy = () => wrap(inner.copy()); return f; };
    return withArgs(wrap(s), args);
  };
  const scaleSqrt = (...args) => withArgs(scalePow().exponent(0.5), args);
  function scaleLog(...args) {
    const s = continuous(x => Math.log10(x), x => 10 ** x);
    s.base = () => 10;
    s.ticks = () => {
      const [a, b] = extent(s.domain()), out = [];
      for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++)
        for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= a && v <= b) out.push(v); }
      return out;
    };
    s.tickFormat = (count, spec) => format(spec ?? "~s");
    s.nice = () => { const [a, b] = s.domain(); s.domain([10 ** Math.floor(Math.log10(a)), 10 ** Math.ceil(Math.log10(b))]); return s; };
    return withArgs(s, args);
  }

  // Time scales use UTC so every build and every viewer gets the same ticks.
  const MS = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 };
  const INTERVALS = [["second", 1], ["second", 5], ["second", 15], ["second", 30], ["minute", 1], ["minute", 5], ["minute", 15],
    ["minute", 30], ["hour", 1], ["hour", 3], ["hour", 6], ["hour", 12], ["day", 1], ["day", 2], ["week", 1], ["month", 1], ["month", 3], ["year", 1]];
  function floorTo(t, unit, n) {
    const d = new Date(t);
    if (unit === "year") return Date.UTC(Math.floor(d.getUTCFullYear() / n) * n, 0, 1);
    if (unit === "month") return Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / n) * n, 1);
    if (unit === "week") { const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); return day - d.getUTCDay() * MS.day; }
    const size = MS[unit] * n;
    return Math.floor(t / size) * size;
  }
  function offsetBy(t, unit, n) {
    const d = new Date(t);
    if (unit === "year") return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate());
    if (unit === "month") return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, d.getUTCDate());
    return t + MS[unit] * n;
  }
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function utcFormat(spec) {
    const pad = (n, w = 2, c = "0") => String(n).padStart(w, c);
    return date => {
      const d = new Date(+date);
      return String(spec).replace(/%([a-zA-Z%])/g, (_, c) => {
        switch (c) {
          case "Y": return String(d.getUTCFullYear());
          case "y": return pad(d.getUTCFullYear() % 100);
          case "m": return pad(d.getUTCMonth() + 1);
          case "d": return pad(d.getUTCDate());
          case "e": return pad(d.getUTCDate(), 2, " ");
          case "b": return MONTHS[d.getUTCMonth()].slice(0, 3);
          case "B": return MONTHS[d.getUTCMonth()];
          case "a": return DAYS[d.getUTCDay()].slice(0, 3);
          case "A": return DAYS[d.getUTCDay()];
          case "H": return pad(d.getUTCHours());
          case "I": return pad(d.getUTCHours() % 12 || 12);
          case "M": return pad(d.getUTCMinutes());
          case "S": return pad(d.getUTCSeconds());
          case "L": return pad(d.getUTCMilliseconds(), 3);
          case "p": return d.getUTCHours() < 12 ? "AM" : "PM";
          case "j": return pad(Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / MS.day) + 1, 3);
          case "%": return "%";
          default: fail(`unsupported time format directive %${c}`);
        }
      });
    };
  }
  function timeMethods(scale) {
    const choose = count => {
      const [a, b] = extent(scale.domain().map(Number)), target = (b - a) / count;
      let best = INTERVALS[0];
      for (const iv of INTERVALS) if (Math.abs(Math.log(MS[iv[0]] * iv[1] / target)) < Math.abs(Math.log(MS[best[0]] * best[1] / target))) best = iv;
      return best;
    };
    return {
      ticks(count = 10) {
        const [a, b] = extent(scale.domain().map(Number)), [unit, n] = typeof count === "object" ? count : choose(count), out = [];
        for (let t = floorTo(a, unit, n); t <= b && out.length < 1000; t = unit === "week" ? t + MS.week * n : offsetBy(t, unit, n)) if (t >= a) out.push(new Date(t));
        return out;
      },
      tickFormat(count = 10, spec) {
        if (spec) return utcFormat(spec);
        return d => {
          const t = new Date(+d);
          if (t.getUTCMilliseconds()) return utcFormat(".%L")(t);
          if (t.getUTCSeconds()) return utcFormat(":%S")(t);
          if (t.getUTCMinutes()) return utcFormat("%H:%M")(t);
          if (t.getUTCHours()) return utcFormat("%H:00")(t);
          if (t.getUTCDate() !== 1) return utcFormat("%b %d")(t);
          if (t.getUTCMonth()) return utcFormat("%B")(t);
          return utcFormat("%Y")(t);
        };
      },
      nice(count = 10) {
        const d = scale.domain().map(Number), [unit, n] = choose(count);
        const a = floorTo(Math.min(...d), unit, n), f = floorTo(Math.max(...d), unit, n), b = f === Math.max(...d) ? f : offsetBy(f, unit, n);
        scale.domain(d[0] <= d.at(-1) ? [a, b] : [b, a]);
        return scale;
      },
    };
  }
  const scaleTime = (...args) => { warn("scaleTime uses UTC so ticks are identical for every viewer"); return withArgs(continuous(x => x, x => x, "time").domain([Date.UTC(2000, 0, 1), Date.UTC(2000, 0, 2)]), args); };
  const scaleUtc = (...args) => withArgs(continuous(x => x, x => x, "time").domain([Date.UTC(2000, 0, 1), Date.UTC(2000, 0, 2)]), args);

  function scaleOrdinal(...args) {
    let index = new Map(), domain = [], rangeValues = [], unknown = undefined, implicit = true;
    function scale(d) {
      const k = keyOf(d);
      let i = index.get(k);
      if (i === undefined) {
        if (!implicit) return unknown;
        domain.push(d); index.set(k, i = domain.length - 1);
      }
      return rangeValues.length ? rangeValues[i % rangeValues.length] : unknown;
    }
    scale.domain = d => {
      if (d === undefined) return domain.slice();
      domain = []; index = new Map();
      for (const v of d) if (!index.has(keyOf(v))) { index.set(keyOf(v), domain.length); domain.push(v); }
      return scale;
    };
    scale.range = r => r === undefined ? rangeValues.slice() : (rangeValues = Array.from(r), scale);
    scale.unknown = (...u) => u.length ? (unknown = u[0], implicit = false, scale) : unknown;
    scale.copy = () => { const c = scaleOrdinal(domain, rangeValues); if (!implicit) c.unknown(unknown); return c; };
    return withArgs(scale, args);
  }
  function scaleBand(...args) {
    const ordinal = scaleOrdinal().unknown(undefined);
    let r0 = 0, r1 = 1, step, bandwidth, round = false, paddingInner = 0, paddingOuter = 0, align = 0.5;
    const scale = d => ordinal(d);
    function rescale() {
      const n = ordinal.domain().length, reverse = r1 < r0;
      let start = reverse ? r1 : r0, stop = reverse ? r0 : r1;
      step = (stop - start) / Math.max(1, n - paddingInner + paddingOuter * 2);
      if (round) step = Math.floor(step);
      start += (stop - start - step * (n - paddingInner)) * align;
      bandwidth = step * (1 - paddingInner);
      if (round) { start = Math.round(start); bandwidth = Math.round(bandwidth); }
      const vals = range(n).map(i => start + step * i);
      ordinal.range(reverse ? vals.reverse() : vals);
      return scale;
    }
    scale.domain = d => d === undefined ? ordinal.domain() : (ordinal.domain(d), rescale());
    scale.range = r => r === undefined ? [r0, r1] : ([r0, r1] = Array.from(r, Number), rescale());
    scale.rangeRound = r => ([r0, r1] = Array.from(r, Number), round = true, rescale());
    scale.bandwidth = () => bandwidth;
    scale.step = () => step;
    scale.round = v => v === undefined ? round : (round = !!v, rescale());
    scale.padding = v => v === undefined ? paddingInner : (paddingInner = Math.min(1, v), paddingOuter = +v, rescale());
    scale.paddingInner = v => v === undefined ? paddingInner : (paddingInner = Math.min(1, v), rescale());
    scale.paddingOuter = v => v === undefined ? paddingOuter : (paddingOuter = +v, rescale());
    scale.align = v => v === undefined ? align : (align = Math.max(0, Math.min(1, v)), rescale());
    scale.copy = () => scaleBand(ordinal.domain(), [r0, r1]).round(round).paddingInner(paddingInner).paddingOuter(paddingOuter).align(align);
    rescale();
    return withArgs(scale, args);
  }
  function scalePoint(...args) {
    const s = scaleBand().paddingInner(1);
    const padding = s.paddingOuter;
    s.padding = padding;
    delete s.paddingInner; delete s.paddingOuter;
    const copy = s.copy;
    s.copy = () => { const c = copy(); return scalePoint(c.domain(), c.range()).padding(padding()).align(s.align()).round(s.round()); };
    return withArgs(s, args);
  }
  function scaleSequential(...args) {
    let interpolator = args.find(a => typeof a === "function") ?? (t => t), domain = Array.isArray(args[0]) ? args[0] : [0, 1], clampOn = false;
    const scale = x => { let t = (+x - domain[0]) / (domain[1] - domain[0] || 1); if (clampOn) t = Math.max(0, Math.min(1, t)); return interpolator(t); };
    scale.domain = d => d === undefined ? domain.slice() : (domain = Array.from(d, Number), scale);
    scale.interpolator = f => f === undefined ? interpolator : (interpolator = f, scale);
    scale.clamp = c => c === undefined ? clampOn : (clampOn = !!c, scale);
    scale.copy = () => scaleSequential(domain, interpolator).clamp(clampOn);
    scale.ticks = (n = 10) => ticks(domain[0], domain[1], n);
    scale.tickFormat = (n = 10, spec) => scaleLinear(domain, [0, 1]).tickFormat(n, spec);
    return scale;
  }
  function scaleQuantize(...args) {
    let domain = [0, 1], rangeValues = [0, 1];
    const scale = x => { const n = rangeValues.length, i = Math.floor((+x - domain[0]) / (domain[1] - domain[0]) * n); return rangeValues[Math.max(0, Math.min(n - 1, i))]; };
    scale.domain = d => d === undefined ? domain.slice() : (domain = Array.from(d, Number), scale);
    scale.range = r => r === undefined ? rangeValues.slice() : (rangeValues = Array.from(r), scale);
    scale.thresholds = () => range(1, rangeValues.length).map(i => domain[0] + (domain[1] - domain[0]) * i / rangeValues.length);
    scale.copy = () => scaleQuantize(domain, rangeValues);
    return withArgs(scale, args);
  }
  function scaleThreshold(...args) {
    let domain = [0.5], rangeValues = [0, 1];
    const scale = x => rangeValues[bisectRight(domain, +x, 0, Math.min(domain.length, rangeValues.length - 1))];
    scale.domain = d => d === undefined ? domain.slice() : (domain = Array.from(d), scale);
    scale.range = r => r === undefined ? rangeValues.slice() : (rangeValues = Array.from(r), scale);
    scale.copy = () => scaleThreshold(domain, rangeValues);
    return withArgs(scale, args);
  }
  function scaleSymlog(...args) {
    let c = 1;
    const make = () => continuous(x => Math.sign(x) * Math.log1p(Math.abs(x) / c), x => Math.sign(x) * Math.expm1(Math.abs(x)) * c);
    const wrap = inner => {
      const f = x => inner(x);
      Object.assign(f, inner);
      f.constant = v => {
        if (v === undefined) return c;
        if (!(+v > 0)) fail("scaleSymlog.constant() must be positive");
        c = +v;
        return wrap(make().domain(inner.domain()).range(inner.range()).clamp(inner.clamp()).interpolate(inner.interpolate()).unknown(inner.unknown()));
      };
      f.copy = () => wrap(inner.copy());
      return f;
    };
    return withArgs(wrap(make()), args);
  }
  function scaleDiverging(...args) {
    let interpolator = args.find(a => typeof a === "function") ?? interpolateRdBu;
    let domain = Array.isArray(args[0]) ? Array.from(args[0], Number) : [0, 0.5, 1];
    let clampOn = false;
    const scale = x => {
      const [d0, d1, d2] = domain, v = +x;
      let t = v <= d1 ? (d1 === d0 ? 0.5 : 0.5 * (v - d0) / (d1 - d0)) : (d2 === d1 ? 0.5 : 0.5 + 0.5 * (v - d1) / (d2 - d1));
      if (clampOn) t = Math.max(0, Math.min(1, t));
      return interpolator(t);
    };
    scale.domain = d => {
      if (d === undefined) return domain.slice();
      const next = Array.from(d, Number);
      if (next.length !== 3) fail("scaleDiverging.domain() expects [min, center, max]");
      domain = next;
      return scale;
    };
    scale.interpolator = f => f === undefined ? interpolator : (interpolator = f, scale);
    scale.clamp = c => c === undefined ? clampOn : (clampOn = !!c, scale);
    scale.ticks = (n = 10) => ticks(domain[0], domain[2], n);
    scale.tickFormat = (n = 10, spec) => scaleLinear([domain[0], domain[2]], [0, 1]).tickFormat(n, spec);
    scale.copy = () => scaleDiverging(domain, interpolator).clamp(clampOn);
    return scale;
  }
  function scaleQuantile(...args) {
    let domain = [], rangeValues = [], thresholds = [];
    function rescale() {
      const n = Math.max(1, rangeValues.length);
      thresholds = domain.length ? range(1, n).map(i => quantileSorted(domain, i / n)) : [];
      return scale;
    }
    const scale = x => x == null || Number.isNaN(+x) || !rangeValues.length || !domain.length
      ? undefined : rangeValues[bisectRight(thresholds, +x)];
    scale.domain = d => {
      if (d === undefined) return domain.slice();
      domain = values(d).sort(ascending);
      return rescale();
    };
    scale.range = r => r === undefined ? rangeValues.slice() : (rangeValues = Array.from(r), rescale());
    scale.quantiles = () => thresholds.slice();
    scale.invertExtent = y => {
      const i = rangeValues.indexOf(y);
      return i < 0 ? [NaN, NaN] : [i > 0 ? thresholds[i - 1] : domain[0], i < thresholds.length ? thresholds[i] : domain.at(-1)];
    };
    scale.copy = () => scaleQuantile().domain(domain).range(rangeValues);
    return withArgs(scale, args);
  }

  // ---------- Axes: keyed by tick value; defaults never overwrite author styling ----------
  const [TOP, RIGHT, BOTTOM, LEFT] = [1, 2, 3, 4];
  const EPSILON = 1e-6;
  function axis(orient, scale) {
    let tickArguments = [], tickValues = null, tickFormat = null, tickSizeInner = 6, tickSizeOuter = 6, tickPadding = 3;
    const offset = 0.5, k = orient === TOP || orient === LEFT ? -1 : 1, x = orient === LEFT || orient === RIGHT ? "x" : "y";
    const transform = orient === TOP || orient === BOTTOM ? v => `translate(${v},0)` : v => `translate(0,${v})`;
    function draw(context) {
      const vals = tickValues ?? (scale.ticks ? scale.ticks(...tickArguments) : scale.domain());
      const fmt = tickFormat ?? (scale.tickFormat ? scale.tickFormat(...tickArguments) : v => String(v));
      const spacing = Math.max(tickSizeInner, 0) + tickPadding;
      const r = scale.range(), r0 = +r[0] + offset, r1 = +r.at(-1) + offset;
      const copy = scale.copy();
      const position = scale.bandwidth
        ? (b => { let o = Math.max(0, scale.bandwidth() - offset * 2) / 2; if (scale.round?.()) o = Math.round(o); return d => +copy(d) + o; })()
        : d => +copy(d);
      const selection = context.selection ? context.selection() : context;
      const animated = context !== selection;
      let path = selection.selectAll(".domain").data([null]);
      let tick = selection.selectAll(".tick").data(vals, d => String(keyOf(d))).order();
      let tickExit = tick.exit();
      const tickEnter = tick.enter().append("g").attr("class", "tick");
      let line = tick.select("line"), text = tick.select("text");
      path = path.merge(path.enter().insert("path", ".tick").attr("class", "domain").attr("stroke", "currentColor"));
      tick = tick.merge(tickEnter);
      line = line.merge(tickEnter.append("line").attr("stroke", "currentColor").attr(x + "2", k * tickSizeInner));
      text = text.merge(tickEnter.append("text").attr("fill", "currentColor").attr(x, k * spacing)
        .attr("dy", orient === TOP ? "0em" : orient === BOTTOM ? "0.71em" : "0.32em"));
      if (animated) {
        path = path.transition(context); tick = tick.transition(context); line = line.transition(context); text = text.transition(context);
        tickExit = tickExit.transition(context).attr("opacity", EPSILON).attr("transform", function (d) {
          const p = position(d);
          return Number.isFinite(p) ? transform(p + offset) : this.getAttribute("transform");
        });
        tickEnter.attr("opacity", EPSILON).attr("transform", function (d) {
          const old = this.parentNode.__axis;
          const p = old && Number.isFinite(old(d)) ? old(d) : position(d);
          return transform(p + offset);
        });
      }
      tickExit.remove();
      path.attr("d", orient === LEFT || orient === RIGHT
        ? (tickSizeOuter ? `M${k * tickSizeOuter},${r0}H${offset}V${r1}H${k * tickSizeOuter}` : `M${offset},${r0}V${r1}`)
        : (tickSizeOuter ? `M${r0},${k * tickSizeOuter}V${offset}H${r1}V${k * tickSizeOuter}` : `M${r0},${offset}H${r1}`));
      tick.attr("opacity", 1).attr("transform", d => transform(position(d) + offset));
      line.attr(x + "2", k * tickSizeInner);
      text.attr(x, k * spacing).text(fmt);
      const defaults = { fill: "none", "font-size": 10, "font-family": "sans-serif", "text-anchor": orient === RIGHT ? "start" : orient === LEFT ? "end" : "middle" };
      selection.each(function () {
        for (const [name, value] of Object.entries(defaults)) if (!this.hasAttribute(name) && !this.styles.has(name)) this.setAttribute(name, value);
        this.__axis = position;
      });
    }
    draw.scale = s => s === undefined ? scale : (scale = s, draw);
    draw.ticks = (...a) => (tickArguments = a, draw);
    draw.tickArguments = a => a === undefined ? tickArguments.slice() : (tickArguments = a == null ? [] : Array.from(a), draw);
    draw.tickValues = v => v === undefined ? tickValues?.slice() : (tickValues = v == null ? null : Array.from(v), draw);
    draw.tickFormat = f => f === undefined ? tickFormat : (tickFormat = f, draw);
    draw.tickSize = s => s === undefined ? tickSizeInner : (tickSizeInner = tickSizeOuter = +s, draw);
    draw.tickSizeInner = s => s === undefined ? tickSizeInner : (tickSizeInner = +s, draw);
    draw.tickSizeOuter = s => s === undefined ? tickSizeOuter : (tickSizeOuter = +s, draw);
    draw.tickPadding = p => p === undefined ? tickPadding : (tickPadding = +p, draw);
    draw.offset = () => draw;
    return draw;
  }

  // ---------- Shapes: SVG path strings; Viz samples curves at fixed counts ----------
  const f2 = v => +(+v).toFixed(6);
  const fnOf = v => typeof v === "function" ? v : () => v;
  const curves = {
    linear: (p, move) => p.map(([x, y], i) => `${i || !move ? "L" : "M"}${f2(x)},${f2(y)}`).join(""),
    linearClosed: (p, move) => curves.linear(p, move) + "Z",
    step: t => (p, move) => {
      let s = curves.linear(p.slice(0, 1), move);
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1], [x1, y1] = p[i];
        if (t <= 0) s += `L${f2(x0)},${f2(y1)}L${f2(x1)},${f2(y1)}`;
        else if (t >= 1) s += `L${f2(x1)},${f2(y0)}L${f2(x1)},${f2(y1)}`;
        else { const xm = x0 * (1 - t) + x1 * t; s += `L${f2(xm)},${f2(y0)}L${f2(xm)},${f2(y1)}L${f2(x1)},${f2(y1)}`; }
      }
      return s;
    },
    cardinal: tension => (p, move) => {
      if (p.length < 3) return curves.linear(p, move);
      const k = (1 - tension) / 6;
      let s = curves.linear(p.slice(0, 1), move);
      for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
        s += `C${f2(p1[0] + k * (p2[0] - p0[0]))},${f2(p1[1] + k * (p2[1] - p0[1]))},${f2(p2[0] - k * (p3[0] - p1[0]))},${f2(p2[1] - k * (p3[1] - p1[1]))},${f2(p2[0])},${f2(p2[1])}`;
      }
      return s;
    },
    basis: (p, move) => {
      if (p.length < 3) return curves.linear(p, move);
      const q = [p[0], p[0], ...p, p.at(-1), p.at(-1)];
      let s = curves.linear([[(q[0][0] + 4 * q[1][0] + q[2][0]) / 6, (q[0][1] + 4 * q[1][1] + q[2][1]) / 6]], move);
      for (let i = 1; i < q.length - 2; i++) {
        const [a, b, c] = [q[i], q[i + 1], q[i + 2]];
        s += `C${f2((2 * a[0] + b[0]) / 3)},${f2((2 * a[1] + b[1]) / 3)},${f2((a[0] + 2 * b[0]) / 3)},${f2((a[1] + 2 * b[1]) / 3)},${f2((a[0] + 4 * b[0] + c[0]) / 6)},${f2((a[1] + 4 * b[1] + c[1]) / 6)}`;
      }
      return s;
    },
    monotoneX: (p, move) => {
      const n = p.length;
      if (n < 3) return curves.linear(p, move);
      const dx = [], m = [], t = new Array(n);
      for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = dx[i] ? (p[i + 1][1] - p[i][1]) / dx[i] : 0; }
      t[0] = m[0]; t[n - 1] = m[n - 2];
      for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (Math.sign(m[i - 1]) + Math.sign(m[i])) *
        Math.min(Math.abs(m[i - 1]), Math.abs(m[i]), 0.5 * Math.abs((dx[i - 1] * m[i] + dx[i] * m[i - 1]) / (dx[i - 1] + dx[i] || 1)));
      let s = curves.linear(p.slice(0, 1), move);
      for (let i = 0; i < n - 1; i++) {
        const h = dx[i] / 3;
        s += `C${f2(p[i][0] + h)},${f2(p[i][1] + h * t[i])},${f2(p[i + 1][0] - h)},${f2(p[i + 1][1] - h * t[i + 1])},${f2(p[i + 1][0])},${f2(p[i + 1][1])}`;
      }
      return s;
    },
    bump: horizontal => (p, move) => {
      let s = curves.linear(p.slice(0, 1), move);
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1], [x1, y1] = p[i];
        s += horizontal ? `C${f2((x0 + x1) / 2)},${f2(y0)},${f2((x0 + x1) / 2)},${f2(y1)},${f2(x1)},${f2(y1)}`
          : `C${f2(x0)},${f2((y0 + y1) / 2)},${f2(x1)},${f2((y0 + y1) / 2)},${f2(x1)},${f2(y1)}`;
      }
      return s;
    },
  };
  const curveFactory = (draw, extra = {}) => Object.assign({ _draw: draw }, extra);
  const curveCardinal = Object.assign(curveFactory(curves.cardinal(0)), { tension: t => curveFactory(curves.cardinal(+t)) });
  const curveCatmullRom = Object.assign(curveFactory(curves.cardinal(0)), { alpha: () => curveCatmullRom });
  const CURVES = {
    curveLinear: curveFactory(curves.linear), curveLinearClosed: curveFactory(curves.linearClosed),
    curveStep: curveFactory(curves.step(0.5)), curveStepBefore: curveFactory(curves.step(0)), curveStepAfter: curveFactory(curves.step(1)),
    curveMonotoneX: curveFactory(curves.monotoneX), curveBasis: curveFactory(curves.basis), curveCardinal, curveCatmullRom,
    curveNatural: curveFactory(curves.monotoneX), curveBumpX: curveFactory(curves.bump(true)), curveBumpY: curveFactory(curves.bump(false)),
  };
  const curveOf = c => c?._draw ?? (typeof c === "function" ? fail("custom curve factories are not supported; use a named d3.curve*") : curves.linear);
  function segments(data, defined, point) {
    const out = [];
    let current = null;
    Array.from(data ?? []).forEach((d, i, a) => {
      if (defined(d, i, a)) { (current ??= (out.push([]), out.at(-1))).push(point(d, i, a)); }
      else current = null;
    });
    return out;
  }
  function line(xs, ys) {
    let x = xs ?? (d => d[0]), y = ys ?? (d => d[1]), defined = () => true, curve = CURVES.curveLinear;
    const gen = data => {
      const segs = segments(data, defined, (d, i, a) => [+x(d, i, a), +y(d, i, a)]);
      return segs.length ? segs.map(s => curveOf(curve)(s, true)).join("") : null;
    };
    gen.x = v => v === undefined ? x : (x = fnOf(v), gen);
    gen.y = v => v === undefined ? y : (y = fnOf(v), gen);
    gen.defined = v => v === undefined ? defined : (defined = fnOf(v), gen);
    gen.curve = c => c === undefined ? curve : (curve = c, gen);
    gen.context = c => { if (c != null) fail("line().context(canvas) is not supported; draw SVG paths"); return gen; };
    return gen;
  }
  function area(x0s, y0s, y1s) {
    let x0 = x0s ?? (d => d[0]), x1 = null, y0 = y0s ?? 0, y1 = y1s ?? (d => d[1]), defined = () => true, curve = CURVES.curveLinear;
    y0 = fnOf(y0);
    const gen = data => {
      const segs = segments(data, defined, (d, i, a) => [+x0(d, i, a), +y0(d, i, a), +(x1 ?? x0)(d, i, a), +(y1 ?? y0)(d, i, a)]);
      if (!segs.length) return null;
      const draw = curveOf(curve);
      return segs.map(s => draw(s.map(p => [p[2], p[3]]), true) + draw(s.map(p => [p[0], p[1]]).reverse(), false) + "Z").join("");
    };
    gen.x = v => v === undefined ? x0 : (x0 = fnOf(v), x1 = null, gen);
    gen.x0 = v => v === undefined ? x0 : (x0 = fnOf(v), gen);
    gen.x1 = v => v === undefined ? x1 : (x1 = v == null ? null : fnOf(v), gen);
    gen.y = v => v === undefined ? y0 : (y0 = fnOf(v), y1 = null, gen);
    gen.y0 = v => v === undefined ? y0 : (y0 = fnOf(v), gen);
    gen.y1 = v => v === undefined ? y1 : (y1 = v == null ? null : fnOf(v), gen);
    gen.defined = v => v === undefined ? defined : (defined = fnOf(v), gen);
    gen.curve = c => c === undefined ? curve : (curve = c, gen);
    gen.lineY1 = () => line(x0, y1 ?? y0).curve(curve).defined(defined);
    gen.lineY0 = () => line(x0, y0).curve(curve).defined(defined);
    return gen;
  }
  function arcShape() {
    let inner = d => d.innerRadius, outer = d => d.outerRadius, start = d => d.startAngle, end = d => d.endAngle, pad = d => d?.padAngle ?? 0;
    const at = (r, a) => `${f2(r * Math.sin(a))},${f2(-r * Math.cos(a))}`;
    const gen = (d, ...rest) => {
      let r0 = +inner(d, ...rest) || 0, r1 = +outer(d, ...rest) || 0, a0 = +start(d, ...rest) || 0, a1 = +end(d, ...rest) || 0;
      if (r1 < r0) [r0, r1] = [r1, r0];
      const p = +pad(d, ...rest) || 0, span = Math.abs(a1 - a0), dir = a1 >= a0 ? 1 : -1;
      if (span >= 2 * Math.PI - 1e-6) {
        const ring = r => `M${at(r, a0)}A${f2(r)},${f2(r)},0,1,1,${at(r, a0 + Math.PI)}A${f2(r)},${f2(r)},0,1,1,${at(r, a0)}`;
        return ring(r1) + "Z" + (r0 > 0 ? ring(r0) + "Z" : "");
      }
      if (p) { const shrink = Math.min(span / 2, p / 2); a0 += dir * shrink; a1 -= dir * shrink; }
      const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0, sweep = dir > 0 ? 1 : 0;
      let s = `M${at(r1, a0)}A${f2(r1)},${f2(r1)},0,${large},${sweep},${at(r1, a1)}`;
      s += r0 > 0 ? `L${at(r0, a1)}A${f2(r0)},${f2(r0)},0,${large},${1 - sweep},${at(r0, a0)}Z` : "L0,0Z";
      return s;
    };
    gen.innerRadius = v => v === undefined ? inner : (inner = fnOf(v), gen);
    gen.outerRadius = v => v === undefined ? outer : (outer = fnOf(v), gen);
    gen.startAngle = v => v === undefined ? start : (start = fnOf(v), gen);
    gen.endAngle = v => v === undefined ? end : (end = fnOf(v), gen);
    gen.padAngle = v => v === undefined ? pad : (pad = fnOf(v), gen);
    gen.cornerRadius = v => { if (v && +fnOf(v)()) warn("arc().cornerRadius() is ignored"); return gen; };
    gen.padRadius = () => gen;
    gen.centroid = (d, ...rest) => {
      const r = ((+inner(d, ...rest) || 0) + (+outer(d, ...rest) || 0)) / 2, a = ((+start(d, ...rest) || 0) + (+end(d, ...rest) || 0)) / 2;
      return [r * Math.sin(a), -r * Math.cos(a)];
    };
    return gen;
  }
  function pie() {
    let value = d => d, sortBy = null, sortValues = descending, startAngle = 0, endAngle = 2 * Math.PI, padAngle = 0;
    const gen = data => {
      const list = Array.from(data), n = list.length, v = list.map((d, i) => +value(d, i, list)), index = range(n);
      const a0 = +fnOf(startAngle)(list), da = Math.min(2 * Math.PI, Math.max(-2 * Math.PI, +fnOf(endAngle)(list) - a0));
      const total = sum(v.filter(x => x > 0)), p = Math.min(Math.abs(da) / n, +fnOf(padAngle)(list)), pa = p * (da < 0 ? -1 : 1);
      const k = total ? (da - n * pa) / total : 0;
      if (sortBy) index.sort((i, j) => sortBy(list[i], list[j])); else if (sortValues) index.sort((i, j) => sortValues(v[i], v[j]));
      const arcs = new Array(n);
      let a = a0;
      for (const i of index) {
        const step = v[i] > 0 ? v[i] * k : 0;
        arcs[i] = { data: list[i], index: index.indexOf(i), value: v[i], startAngle: a, endAngle: (a += step + pa), padAngle: p };
      }
      return arcs;
    };
    gen.value = f => f === undefined ? value : (value = fnOf(f), gen);
    gen.sort = f => f === undefined ? sortBy : (sortBy = f, sortValues = null, gen);
    gen.sortValues = f => f === undefined ? sortValues : (sortValues = f, sortBy = null, gen);
    gen.startAngle = f => f === undefined ? startAngle : (startAngle = f, gen);
    gen.endAngle = f => f === undefined ? endAngle : (endAngle = f, gen);
    gen.padAngle = f => f === undefined ? padAngle : (padAngle = f, gen);
    return gen;
  }
  const stackOrderNone = series => range(series.length);
  const stackOrderReverse = series => range(series.length).reverse();
  const stackSums = s => s.map(series => sum(series, p => p[1] - p[0]));
  const stackOrderAscending = series => { const sums = stackSums(series); return range(series.length).sort((a, b) => sums[a] - sums[b]); };
  const stackOrderDescending = series => stackOrderAscending(series).reverse();
  const stackOffsetNone = (series, order) => {
    for (let i = 1; i < order.length; i++) {
      const s0 = series[order[i - 1]], s1 = series[order[i]];
      for (let j = 0; j < s1.length; j++) { s1[j][0] = s0[j][1]; s1[j][1] += s1[j][0]; }
    }
  };
  const stackOffsetExpand = (series, order) => {
    const n = series[0]?.length ?? 0;
    for (let j = 0; j < n; j++) {
      let y = 0;
      for (const s of series) y += s[j][1] || 0;
      if (y) for (const s of series) s[j][1] /= y;
    }
    stackOffsetNone(series, order);
  };
  const stackOffsetDiverging = series => {
    const n = series[0]?.length ?? 0;
    for (let j = 0; j < n; j++) {
      let pos = 0, neg = 0;
      for (const s of series) {
        const d = s[j][1] - s[j][0];
        if (d > 0) { s[j][0] = pos; s[j][1] = pos += d; } else if (d < 0) { s[j][1] = neg; s[j][0] = neg += d; } else { s[j][0] = 0; s[j][1] = d; }
      }
    }
  };
  function stack() {
    let keys = () => [], value = (d, key) => d[key], order = stackOrderNone, offset = stackOffsetNone;
    const gen = (data, ...rest) => {
      const list = Array.from(data), ks = Array.from(keys(list, ...rest));
      const series = ks.map((key, i) => Object.assign(list.map((d, j) => Object.assign([0, +value(d, key, j, list)], { data: d })), { key, index: i }));
      const o = order(series);
      o.forEach((s, i) => { series[s].index = i; });
      offset(series, o);
      return series;
    };
    gen.keys = k => k === undefined ? keys : (keys = fnOf(k), gen);
    gen.value = v => v === undefined ? value : (value = fnOf(v), gen);
    gen.order = o => o === undefined ? order : (order = o == null ? stackOrderNone : typeof o === "function" ? o : () => Array.from(o), gen);
    gen.offset = o => o === undefined ? offset : (offset = o ?? stackOffsetNone, gen);
    return gen;
  }
  function link(horizontal) {
    let source = d => d.source, target = d => d.target, x = d => d[horizontal ? 1 : 0], y = d => d[horizontal ? 0 : 1];
    if (horizontal) { x = d => d.y; y = d => d.x; } else { x = d => d.x; y = d => d.y; }
    const gen = d => {
      const s = source(d), t = target(d), x0 = +x(s), y0 = +y(s), x1 = +x(t), y1 = +y(t);
      return horizontal ? `M${f2(x0)},${f2(y0)}C${f2((x0 + x1) / 2)},${f2(y0)},${f2((x0 + x1) / 2)},${f2(y1)},${f2(x1)},${f2(y1)}`
        : `M${f2(x0)},${f2(y0)}C${f2(x0)},${f2((y0 + y1) / 2)},${f2(x1)},${f2((y0 + y1) / 2)},${f2(x1)},${f2(y1)}`;
    };
    gen.source = f => f === undefined ? source : (source = f, gen);
    gen.target = f => f === undefined ? target : (target = f, gen);
    gen.x = f => f === undefined ? x : (x = f, gen);
    gen.y = f => f === undefined ? y : (y = f, gen);
    return gen;
  }
  function linkDirected() {
    let source = d => d.source, target = d => d.target, x = d => d.x ?? d[0], y = d => d.y ?? d[1];
    let sourceRadius = () => 0, targetRadius = () => 0, headSize = () => 9, width = () => 0, bend = () => 0;
    const gen = (d, ...rest) => {
      const s = source(d, ...rest), t = target(d, ...rest);
      const x0 = +x(s, ...rest), y0 = +y(s, ...rest), x1 = +x(t, ...rest), y1 = +y(t, ...rest);
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      if (!(len > 1e-6)) return null;
      const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      const r0 = Math.min(len * 0.45, Math.max(0, +sourceRadius(d, ...rest) || 0));
      const r1 = Math.min(len * 0.45, Math.max(0, +targetRadius(d, ...rest) || 0));
      const off = +bend(d, ...rest) || 0;
      const sx = x0 + ux * r0 + nx * off, sy = y0 + uy * r0 + ny * off;
      const tx = x1 - ux * r1 + nx * off, ty = y1 - uy * r1 + ny * off;
      const eff = Math.hypot(tx - sx, ty - sy);
      const hs = Math.min(eff * 0.65, Math.max(2, +headSize(d, ...rest) || 9));
      const w = Math.max(0, +width(d, ...rest) || 0);
      const bx = tx - ux * hs, by = ty - uy * hs;
      if (w > 0) {
        const sw = w / 2, hw = Math.max(hs * 0.55, sw * 1.6);
        return curves.linearClosed([
          [sx + nx * sw, sy + ny * sw],
          [bx + nx * sw, by + ny * sw],
          [bx + nx * hw, by + ny * hw],
          [tx, ty],
          [bx - nx * hw, by - ny * hw],
          [bx - nx * sw, by - ny * sw],
          [sx - nx * sw, sy - ny * sw],
        ], true);
      }
      const hw = hs * 0.52;
      return curves.linear([
        [sx, sy], [tx, ty], [bx + nx * hw, by + ny * hw], [tx, ty], [bx - nx * hw, by - ny * hw],
      ], true);
    };
    gen.source = f => f === undefined ? source : (source = fnOf(f), gen);
    gen.target = f => f === undefined ? target : (target = fnOf(f), gen);
    gen.x = f => f === undefined ? x : (x = fnOf(f), gen);
    gen.y = f => f === undefined ? y : (y = fnOf(f), gen);
    gen.sourceRadius = f => f === undefined ? sourceRadius : (sourceRadius = fnOf(f), gen);
    gen.targetRadius = f => f === undefined ? targetRadius : (targetRadius = fnOf(f), gen);
    gen.headSize = f => f === undefined ? headSize : (headSize = fnOf(f), gen);
    gen.width = f => f === undefined ? width : (width = fnOf(f), gen);
    gen.bend = f => f === undefined ? bend : (bend = fnOf(f), gen);
    return gen;
  }

  // ---------- Polygons, barycentric simplex, small multiples, and annotations ----------
  function polygonArea(polygon) {
    const n = polygon?.length ?? 0;
    if (n < 3) return 0;
    let area = 0, a = polygon[n - 1];
    for (let i = 0; i < n; i++) {
      const b = polygon[i];
      area += a[1] * b[0] - a[0] * b[1];
      a = b;
    }
    return area / 2;
  }
  function polygonCentroid(polygon) {
    const n = polygon?.length ?? 0;
    if (!n) return [NaN, NaN];
    let x = 0, y = 0, kSum = 0, a = polygon[n - 1];
    for (let i = 0; i < n; i++) {
      const b = polygon[i], k = a[1] * b[0] - a[0] * b[1];
      kSum += k;
      x += (a[0] + b[0]) * k;
      y += (a[1] + b[1]) * k;
      a = b;
    }
    const k3 = kSum * 3;
    return Math.abs(k3) > 1e-12 ? [x / k3, y / k3] : [mean(polygon, p => p[0]), mean(polygon, p => p[1])];
  }
  function polygonLength(polygon) {
    const n = polygon?.length ?? 0;
    if (n < 2) return 0;
    let total = 0, a = polygon[n - 1];
    for (let i = 0; i < n; i++) {
      const b = polygon[i];
      total += Math.hypot(b[0] - a[0], b[1] - a[1]);
      a = b;
    }
    return total;
  }
  function polygonContains(polygon, point) {
    const n = polygon?.length ?? 0, [px, py] = point;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function polygonHull(pts) {
    const list = Array.from(pts ?? [], p => [+p[0], +p[1]]);
    if (list.length < 3) return null;
    const sorted = list.map((p, i) => [p[0], p[1], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const p of sorted) {
      while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop();
      lower.push(p);
    }
    for (let i = sorted.length - 1; i >= 0; i--) {
      const p = sorted[i];
      while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop();
      upper.push(p);
    }
    if (lower.length + upper.length - 2 < 3) return null;
    lower.pop(); upper.pop();
    return [...lower, ...upper].reverse().map(p => list[p[2]]);
  }
  function barycentric(initialVertices) {
    let verts = initialVertices
      ? initialVertices.map(p => [+p[0], +p[1]])
      : [[0.5, 0], [0, Math.sqrt(3) / 2], [1, Math.sqrt(3) / 2]];
    const checkVerts = v => {
      if (!Array.isArray(v) || v.length !== 3 || v.some(p => !Array.isArray(p) || p.length !== 2 || !Number.isFinite(+p[0]) || !Number.isFinite(+p[1])))
        fail("barycentric.vertices() expects three finite [x, y] points");
      const [[x0, y0], [x1, y1], [x2, y2]] = v.map(p => [+p[0], +p[1]]);
      if (Math.abs((y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)) <= 1e-12)
        fail("barycentric simplex vertices must not be collinear");
      return [[x0, y0], [x1, y1], [x2, y2]];
    };
    verts = checkVerts(verts);
    function project(weights) {
      if (!Array.isArray(weights) || weights.length !== 3) fail("barycentric(weights) expects [b0, b1, b2]");
      const [w0, w1, w2] = weights.map(Number);
      if (![w0, w1, w2].every(Number.isFinite)) fail("barycentric weights must be finite");
      const s = w0 + w1 + w2;
      if (!(s > 0)) fail("barycentric weights must have positive sum");
      const b0 = w0 / s, b1 = w1 / s, b2 = w2 / s;
      const [[x0, y0], [x1, y1], [x2, y2]] = verts;
      return [b0 * x0 + b1 * x1 + b2 * x2, b0 * y0 + b1 * y1 + b2 * y2];
    }
    project.invert = point => {
      const [px, py] = point.map(Number);
      const [[x0, y0], [x1, y1], [x2, y2]] = verts;
      const det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      const b0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / det;
      const b1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / det;
      return [b0, b1, 1 - b0 - b1];
    };
    project.vertices = v => v === undefined ? verts.map(p => p.slice()) : (verts = checkVerts(v), project);
    project.extent = box => {
      const [[x0, y0], [x1, y1]] = box;
      const w = x1 - x0, h = y1 - y0, ratio = Math.sqrt(3) / 2;
      const side = Math.min(w, h / ratio), th = side * ratio;
      const cx = (x0 + x1) / 2, top = y0 + (h - th) / 2;
      verts = checkVerts([[cx, top], [cx - side / 2, top + th], [cx + side / 2, top + th]]);
      return project;
    };
    project.outline = () => curves.linearClosed(verts, true);
    project.ticks = (steps = 4) => {
      const n = Math.max(1, Math.min(32, Math.floor(+steps || 4))), lines = [];
      for (let i = 1; i < n; i++) {
        const v = i / n, u = 1 - v;
        lines.push(
          { axis: 0, value: v, a: project([v, u, 0]), b: project([v, 0, u]) },
          { axis: 1, value: v, a: project([u, v, 0]), b: project([0, v, u]) },
          { axis: 2, value: v, a: project([u, 0, v]), b: project([0, u, v]) },
        );
      }
      return lines;
    };
    return project;
  }
  function facetGrid(items, options = {}) {
    const list = Array.from(items ?? []);
    const { x = 0, y = 0, width = 640, height = 360, gap = 16, key = (d, i) => d?.id ?? String(i) } = options;
    const cols = Math.max(1, Math.floor(options.columns ?? Math.ceil(Math.sqrt(Math.max(1, list.length)))));
    const rows = Math.max(1, Math.ceil(Math.max(1, list.length) / cols));
    const cellW = (width - (cols - 1) * gap) / cols, cellH = (height - (rows - 1) * gap) / rows;
    if (!(cellW > 0 && cellH > 0)) fail("facetGrid cell dimensions must be positive");
    return list.map((item, idx) => {
      const col = idx % cols, row = Math.floor(idx / cols);
      return {
        key: String(key(item, idx)), item, index: idx, row, column: col,
        x: x + col * (cellW + gap), y: y + row * (cellH + gap), width: cellW, height: cellH,
      };
    });
  }
  function callout(selection, spec) {
    const target = selection.selection ? selection.selection() : selection;
    const animated = target !== selection;
    target.each(function (d, i) {
      const cfg = typeof spec === "function" ? spec(d, i) : (spec ?? d ?? {});
      const { x = 0, y = 0, dx = 24, dy = -24, label = "", detail = "", color: stroke = "currentColor", r = 3.5 } = cfg;
      const g = new Selection([[this]], [this.parentNode]);
      const anchor = dx >= 0 ? "start" : "end", pad = dx >= 0 ? 6 : -6;
      const elbow = [x + dx * 0.55, y + dy], tip = [x + dx, y + dy];
      const pts = `${f2(x)},${f2(y)} ${f2(elbow[0])},${f2(elbow[1])} ${f2(tip[0])},${f2(tip[1])}`;
      const leader = g.selectAll("polyline.callout-leader").data([null]).join("polyline")
        .attr("class", "callout-leader").attr("fill", "none").attr("stroke", stroke).attr("stroke-width", 1.5);
      const dot = g.selectAll("circle.callout-anchor").data([null]).join("circle")
        .attr("class", "callout-anchor").attr("fill", stroke);
      const head = g.selectAll("text.callout-label").data(label ? [label] : []).join("text")
        .attr("class", "callout-label").attr("fill", stroke).attr("font-weight", 700).attr("text-anchor", anchor);
      const sub = g.selectAll("text.callout-detail").data(detail ? [detail] : []).join("text")
        .attr("class", "callout-detail").attr("fill", stroke).attr("opacity", 0.78).attr("text-anchor", anchor);
      const wrap = sel => animated ? sel.transition(selection) : sel;
      wrap(leader).attr("points", pts);
      wrap(dot).attr("cx", x).attr("cy", y).attr("r", r);
      wrap(head).attr("x", tip[0] + pad).attr("y", tip[1] - (detail ? 4 : 0)).text(d0 => d0);
      wrap(sub).attr("x", tip[0] + pad).attr("y", tip[1] + 13).text(d0 => d0);
    });
    return selection;
  }

  // ---------- Hierarchy ----------
  class HNode {
    constructor(data) { this.data = data; this.depth = this.height = 0; this.parent = null; }
    eachBefore(fn) { const stack = [this]; let i = -1; while (stack.length) { const n = stack.pop(); fn.call(this, n, ++i, this); if (n.children) for (let j = n.children.length - 1; j >= 0; j--) stack.push(n.children[j]); } return this; }
    eachAfter(fn) { const out = []; this.eachBefore(n => out.push(n)); const order = []; const visit = n => { n.children?.forEach(visit); order.push(n); }; visit(this); order.forEach((n, i) => fn.call(this, n, i, this)); return this; }
    each(fn) { let i = -1; const queue = [this]; while (queue.length) { const n = queue.shift(); fn.call(this, n, ++i, this); if (n.children) queue.push(...n.children); } return this; }
    sum(value) { return this.eachAfter(n => { let s = +value(n.data) || 0; if (n.children) for (const c of n.children) s += c.value; n.value = s; }); }
    count() { return this.eachAfter(n => { n.value = n.children ? sum(n.children, c => c.value) : 1; }); }
    sort(compare) { return this.eachBefore(n => { if (n.children) n.children.sort(compare); }); }
    descendants() { const out = []; this.each(n => out.push(n)); return out; }
    leaves() { const out = []; this.eachBefore(n => { if (!n.children) out.push(n); }); return out; }
    ancestors() { const out = []; for (let n = this; n; n = n.parent) out.push(n); return out; }
    links() { const out = []; this.each(n => { if (n !== this) out.push({ source: n.parent, target: n }); }); return out; }
    path(end) { const a = this.ancestors(), b = end.ancestors(), common = a.find(n => b.includes(n)); return [...a.slice(0, a.indexOf(common) + 1), ...b.slice(0, b.indexOf(common)).reverse()]; }
    find(fn) { let found; this.each(n => { if (found === undefined && fn(n)) found = n; }); return found; }
    copy() { return hierarchy(this).eachBefore(n => { n.data = n.data.data; }); }
    *[Symbol.iterator]() { yield* this.descendants(); }
  }
  function hierarchy(data, children = d => Array.isArray(d) ? d : d.children) {
    if (data instanceof Map) children = d => d instanceof Map ? [...d] : Array.isArray(d) && d[1] instanceof Map ? [...d[1]] : undefined;
    const root = new HNode(data), stack = [root];
    while (stack.length) {
      const node = stack.pop();
      let kids = node.data != null ? children(node.data) : undefined;
      if (kids && (kids = Array.from(kids)).length) {
        node.children = kids.map(c => { const n = new HNode(c); n.parent = node; n.depth = node.depth + 1; return n; });
        for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
      }
    }
    return root.eachAfter(n => { if (n.children) n.height = 1 + Math.max(...n.children.map(c => c.height)); });
  }
  function stratify() {
    let id = d => d.id, parentId = d => d.parentId;
    const gen = data => {
      const nodes = Array.from(data, (d, i) => { const n = new HNode(d); const k = id(d, i, data); if (k != null) n.id = String(k); return n; });
      const byId = new Map();
      for (const n of nodes) if (n.id !== undefined) { if (byId.has(n.id)) fail(`stratify: duplicate id ${n.id}`); byId.set(n.id, n); }
      let root;
      nodes.forEach((n, i) => {
        const p = parentId(n.data, i, data);
        if (p == null || p === "") { if (root) fail("stratify: multiple roots"); root = n; return; }
        const parent = byId.get(String(p)) ?? fail(`stratify: missing parent ${p}`);
        n.parent = parent;
        (parent.children ??= []).push(n);
      });
      if (!root) fail("stratify: no root");
      root.eachBefore(n => { n.depth = n.parent ? n.parent.depth + 1 : 0; });
      return root.eachAfter(n => { n.height = n.children ? 1 + Math.max(...n.children.map(c => c.height)) : 0; });
    };
    gen.id = f => f === undefined ? id : (id = f, gen);
    gen.parentId = f => f === undefined ? parentId : (parentId = f, gen);
    return gen;
  }
  function treemapDice(parent, x0, y0, x1, y1) {
    const k = parent.value && (x1 - x0) / parent.value;
    for (const n of parent.children) { n.y0 = y0; n.y1 = y1; n.x0 = x0; n.x1 = x0 += n.value * k; }
  }
  function treemapSlice(parent, x0, y0, x1, y1) {
    const k = parent.value && (y1 - y0) / parent.value;
    for (const n of parent.children) { n.x0 = x0; n.x1 = x1; n.y0 = y0; n.y1 = y0 += n.value * k; }
  }
  const PHI = (1 + Math.sqrt(5)) / 2;
  function squarifyRatio(ratio, parent, x0, y0, x1, y1) {
    const nodes = parent.children, n = nodes.length;
    let i0 = 0, i1 = 0, value = parent.value;
    while (i0 < n) {
      const dx = x1 - x0, dy = y1 - y0;
      let sumValue, nodeValue;
      do sumValue = nodes[i1++].value; while (!sumValue && i1 < n);
      let minValue = sumValue, maxValue = sumValue;
      const alpha = Math.max(dy / dx, dx / dy) / (value * ratio);
      let beta = sumValue * sumValue * alpha, minRatio = Math.max(maxValue / beta, beta / minValue);
      for (; i1 < n; ++i1) {
        sumValue += nodeValue = nodes[i1].value;
        if (nodeValue < minValue) minValue = nodeValue;
        if (nodeValue > maxValue) maxValue = nodeValue;
        beta = sumValue * sumValue * alpha;
        const newRatio = Math.max(maxValue / beta, beta / minValue);
        if (newRatio > minRatio) { sumValue -= nodeValue; break; }
        minRatio = newRatio;
      }
      const row = { value: sumValue, children: nodes.slice(i0, i1) };
      if (dx < dy) treemapDice(row, x0, y0, x1, dy ? (y0 += dy * sumValue / value) : y1);
      else treemapSlice(row, x0, y0, dx ? (x0 += dx * sumValue / value) : x1, y1);
      value -= sumValue; i0 = i1;
    }
  }
  const treemapSquarify = Object.assign((p, ...b) => squarifyRatio(PHI, p, ...b), { ratio: r => Object.assign((p, ...b) => squarifyRatio(r > 1 ? r : 1, p, ...b), { ratio: treemapSquarify.ratio }) });
  function treemapBinary(parent, x0, y0, x1, y1) {
    const nodes = parent.children, n = nodes.length, sums = [0];
    for (let i = 0; i < n; i++) sums.push(sums[i] + nodes[i].value);
    (function partition(i, j, value, x0, y0, x1, y1) {
      if (i >= j - 1) { const node = nodes[i]; Object.assign(node, { x0, y0, x1, y1 }); return; }
      const valueOffset = sums[i], valueTarget = value / 2 + valueOffset;
      let k = i + 1, hi = j - 1;
      while (k < hi) { const mid = (k + hi) >>> 1; if (sums[mid] < valueTarget) k = mid + 1; else hi = mid; }
      if (valueTarget - sums[k - 1] < sums[k] - valueTarget && i + 1 < k) --k;
      const valueLeft = sums[k] - valueOffset, valueRight = value - valueLeft;
      if (x1 - x0 > y1 - y0) {
        const xk = value ? (x0 * valueRight + x1 * valueLeft) / value : x1;
        partition(i, k, valueLeft, x0, y0, xk, y1); partition(k, j, valueRight, xk, y0, x1, y1);
      } else {
        const yk = value ? (y0 * valueRight + y1 * valueLeft) / value : y1;
        partition(i, k, valueLeft, x0, y0, x1, yk); partition(k, j, valueRight, x0, yk, x1, y1);
      }
    })(0, n, parent.value, x0, y0, x1, y1);
  }
  const treemapSliceDice = (parent, ...b) => (parent.depth & 1 ? treemapSlice : treemapDice)(parent, ...b);
  const roundNode = n => { n.x0 = Math.round(n.x0); n.y0 = Math.round(n.y0); n.x1 = Math.round(n.x1); n.y1 = Math.round(n.y1); };
  function treemap() {
    let tile = treemapSquarify, round = false, dx = 1, dy = 1, inner = () => 0, top = () => 0, right = () => 0, bottom = () => 0, left = () => 0;
    const gen = root => {
      const stack = [0];
      root.x0 = root.y0 = 0; root.x1 = dx; root.y1 = dy;
      root.eachBefore(node => {
        let p = stack[node.depth], x0 = node.x0 + p, y0 = node.y0 + p, x1 = node.x1 - p, y1 = node.y1 - p;
        if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
        if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
        Object.assign(node, { x0, y0, x1, y1 });
        if (node.children) {
          p = stack[node.depth + 1] = +inner(node) / 2;
          x0 += +left(node) - p; y0 += +top(node) - p; x1 -= +right(node) - p; y1 -= +bottom(node) - p;
          if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
          if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
          tile(node, x0, y0, x1, y1);
        }
      });
      if (round) root.eachBefore(roundNode);
      return root;
    };
    gen.size = s => s === undefined ? [dx, dy] : ([dx, dy] = s.map(Number), gen);
    gen.round = r => r === undefined ? round : (round = !!r, gen);
    gen.tile = t => t === undefined ? tile : (tile = t, gen);
    gen.padding = p => p === undefined ? inner() : gen.paddingInner(p).paddingOuter(p);
    gen.paddingInner = p => p === undefined ? inner : (inner = fnOf(p), gen);
    gen.paddingOuter = p => p === undefined ? top : gen.paddingTop(p).paddingRight(p).paddingBottom(p).paddingLeft(p);
    gen.paddingTop = p => p === undefined ? top : (top = fnOf(p), gen);
    gen.paddingRight = p => p === undefined ? right : (right = fnOf(p), gen);
    gen.paddingBottom = p => p === undefined ? bottom : (bottom = fnOf(p), gen);
    gen.paddingLeft = p => p === undefined ? left : (left = fnOf(p), gen);
    return gen;
  }
  function partition() {
    let dx = 1, dy = 1, padding = 0, round = false;
    const gen = root => {
      const n = root.height + 1;
      root.x0 = root.y0 = padding; root.x1 = dx; root.y1 = dy / n;
      root.eachBefore(node => {
        if (node.children) treemapDice(node, node.x0, dy * (node.depth + 1) / n, node.x1, dy * (node.depth + 2) / n);
        let { x0, y0 } = node, x1 = node.x1 - padding, y1 = node.y1 - padding;
        if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
        if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
        Object.assign(node, { x0, y0, x1, y1 });
      });
      if (round) root.eachBefore(roundNode);
      return root;
    };
    gen.size = s => s === undefined ? [dx, dy] : ([dx, dy] = s.map(Number), gen);
    gen.padding = p => p === undefined ? padding : (padding = +p, gen);
    gen.round = r => r === undefined ? round : (round = !!r, gen);
    return gen;
  }
  // Tidy non-overlapping contour separation for tree(); leaf-aligned placement for cluster().
  function treeLayout(kind) {
    let dx = 1, dy = 1, nodeSize = false, separation = (a, b) => a.parent === b.parent ? 1 : 2;
    const gen = root => {
      if (kind === "cluster") {
        let x = 0, previous;
        root.eachAfter(node => {
          if (node.children) node.x = mean(node.children, c => c.x);
          else { x += previous ? separation(node, previous) : 0; node.x = x; previous = node; }
          node.y = !node.children ? root.height : node.depth;
        });
        root.eachAfter(n => { if (n.children) n.y = Math.min(...n.children.map(c => c.y)) - 1; });
      } else {
        const offsets = new Map(), contours = new Map();
        root.eachAfter(node => {
          if (!node.children?.length) {
            offsets.set(node, 0);
            contours.set(node, { left: [0], right: [0], leftNode: [node], rightNode: [node] });
            return;
          }
          const kids = node.children;
          const childPos = [0];
          const first = contours.get(kids[0]);
          const mergedLeft = first.left.slice(), mergedRight = first.right.slice();
          const leftNode = first.leftNode.slice(), rightNode = first.rightNode.slice();
          for (let i = 1; i < kids.length; i++) {
            const c = contours.get(kids[i]);
            let shift = 0;
            const shared = Math.min(mergedRight.length, c.left.length);
            for (let d = 0; d < shared; d++) {
              const gap = separation(c.leftNode[d], rightNode[d]);
              shift = Math.max(shift, mergedRight[d] - c.left[d] + gap);
            }
            childPos.push(shift);
            for (let d = 0; d < c.right.length; d++) {
              const rx = c.right[d] + shift;
              if (d >= mergedRight.length || rx >= mergedRight[d]) { mergedRight[d] = rx; rightNode[d] = c.rightNode[d]; }
            }
            for (let d = 0; d < c.left.length; d++) {
              const lx = c.left[d] + shift;
              if (d >= mergedLeft.length || lx < mergedLeft[d]) { mergedLeft[d] = lx; leftNode[d] = c.leftNode[d]; }
            }
          }
          const mid = (childPos[0] + childPos.at(-1)) / 2;
          kids.forEach((k, i) => offsets.set(k, childPos[i] - mid));
          offsets.set(node, 0);
          contours.set(node, {
            left: [0, ...mergedLeft.map(v => v - mid)],
            right: [0, ...mergedRight.map(v => v - mid)],
            leftNode: [node, ...leftNode],
            rightNode: [node, ...rightNode],
          });
        });
        root.eachBefore(node => {
          node.x = (node.parent ? node.parent.x : 0) + (offsets.get(node) ?? 0);
          node.y = node.depth;
        });
      }
      const [lo, hi] = extent(root.descendants(), n => n.x), maxY = max(root.descendants(), n => n.y) || 1;
      root.each(n => {
        if (nodeSize) { n.x = (n.x - lo) * dx; n.y *= dy; }
        else { n.x = hi === lo ? dx / 2 : (n.x - lo) / (hi - lo) * dx; n.y = n.y / maxY * dy; }
      });
      return root;
    };
    gen.size = s => s === undefined ? (nodeSize ? null : [dx, dy]) : (nodeSize = false, [dx, dy] = s.map(Number), gen);
    gen.nodeSize = s => s === undefined ? (nodeSize ? [dx, dy] : null) : (nodeSize = true, [dx, dy] = s.map(Number), gen);
    gen.separation = f => f === undefined ? separation : (separation = f, gen);
    return gen;
  }

  // Easing names are accepted for familiarity; the slide's step curve sets the actual pacing.
  const poly = e => ({ In: t => t ** e, Out: t => 1 - (1 - t) ** e, InOut: t => ((t *= 2) <= 1 ? t ** e : 2 - (2 - t) ** e) / 2 });
  const EASES = {};
  for (const [name, fns] of Object.entries({ Quad: poly(2), Cubic: poly(3), Poly: poly(3),
    Sin: { In: t => 1 - Math.cos(t * Math.PI / 2), Out: t => Math.sin(t * Math.PI / 2), InOut: t => (1 - Math.cos(Math.PI * t)) / 2 },
    Exp: { In: t => t && 2 ** (10 * t - 10), Out: t => t === 1 ? 1 : 1 - 2 ** (-10 * t), InOut: t => t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (10 - 20 * t)) / 2 },
    Circle: { In: t => 1 - Math.sqrt(1 - t * t), Out: t => Math.sqrt(1 - (t - 1) ** 2), InOut: t => t < 0.5 ? (1 - Math.sqrt(1 - 4 * t * t)) / 2 : (Math.sqrt(1 - (2 * t - 2) ** 2) + 1) / 2 } })) {
    EASES[`ease${name}`] = fns.InOut;
    for (const [suffix, fn] of Object.entries(fns)) EASES[`ease${name}${suffix}`] = fn;
  }
  EASES.easeLinear = t => t;
  for (const name of ["Back", "Elastic", "Bounce"]) for (const suffix of ["", "In", "Out", "InOut"])
    EASES[`ease${name}${suffix}`] = Object.assign(t => { warn(`ease${name} is approximated by easeCubicInOut`); return EASES.easeCubicInOut(t); }, { overshoot: () => EASES[`ease${name}${suffix}`], amplitude: () => EASES[`ease${name}${suffix}`], period: () => EASES[`ease${name}${suffix}`] });
  EASES.easePoly.exponent = e => poly(e).InOut;

  // Seeded by default: the same deck must draw the same chart on every load, export and spatial preview.
  function randomLcg(seed = 0.5) {
    let state = (0 <= seed && seed < 1 ? seed * 4294967296 : Math.abs(seed)) >>> 0;
    return () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  }
  const sourced = make => { const gen = make(randomLcg(0.5)); gen.source = source => make(source); return gen; };
  const bounds = (lo, hi) => hi === undefined ? [0, lo ?? 1] : [+lo, +hi];
  const randomUniform = sourced(source => (lo, hi) => { [lo, hi] = bounds(lo, hi); return () => lo + (hi - lo) * source(); });
  const randomInt = sourced(source => (lo, hi) => { [lo, hi] = bounds(lo, hi); return () => Math.floor(lo + (hi - lo) * source()); });
  const randomNormal = sourced(source => (mu = 0, sigma = 1) => {
    let spare = null;
    return () => {
      if (spare !== null) { const v = spare; spare = null; return mu + sigma * v; }
      let x, y, r;
      do { x = source() * 2 - 1; y = source() * 2 - 1; r = x * x + y * y; } while (!r || r > 1);
      const k = Math.sqrt(-2 * Math.log(r) / r);
      spare = y * k;
      return mu + sigma * x * k;
    };
  });
  const randomBernoulli = sourced(source => (p = 0.5) => {
    const q = +p;
    if (!(q >= 0 && q <= 1)) fail("randomBernoulli(p) expects p in [0, 1]");
    return () => source() < q ? 1 : 0;
  });
  const randomExponential = sourced(source => (lambda = 1) => {
    const rate = +lambda;
    if (!(rate > 0)) fail("randomExponential(lambda) expects positive rate");
    return () => -Math.log(1 - source()) / rate;
  });
  const shuffle = (array, i0 = 0, i1 = array.length, source = randomLcg(0.5)) => {
    for (let m = i1 - i0; m; ) { const i = Math.floor(source() * m--) + i0, t = array[m + i0]; array[m + i0] = array[i]; array[i] = t; }
    return array;
  };

  // ---------- d3 namespace ----------
  const fakeDocument = { createElementNS: (_, tag) => new VNode(tag, fakeDocument), createElement: tag => new VNode(tag, fakeDocument) };
  const toNodes = target => {
    if (typeof target === "string") {
      if (!ctx?.root) fail(`d3.select("${target}") only reaches the chart; call it inside draw()`);
      return ctx.root.querySelectorAll(target);
    }
    if (target == null) return [];
    if (isNode(target)) return [target];
    if (target instanceof Selection) return target.nodes();
    if (typeof target[Symbol.iterator] === "function") return [...target].filter(isNode);
    fail("d3.select() takes a CracktroD3 node, selector or the draw() root; real DOM elements are outside the chart");
  };
  const DOM_ONLY = "the chart is compiled before it reaches the page; use slide build/enter for DOM work";
  const BLOCKED = {
    timer: "timers do not exist in CracktroD3: each state is drawn once and the slide step clock plays the transition",
    timeout: "timers do not exist in CracktroD3: each state is drawn once and the slide step clock plays the transition",
    interval: "timers do not exist in CracktroD3: each state is drawn once and the slide step clock plays the transition",
    now: "time is not available: derive motion from the state, not the clock",
    zoom: "zoom/drag/brush need live pointer input; use the slide's steps, or CracktroViz.hitTest in slide handlers",
    drag: "zoom/drag/brush need live pointer input; use the slide's steps, or CracktroViz.hitTest in slide handlers",
    brush: "zoom/drag/brush need live pointer input; use the slide's steps, or CracktroViz.hitTest in slide handlers",
    brushX: "zoom/drag/brush need live pointer input; use the slide's steps, or CracktroViz.hitTest in slide handlers",
    brushY: "zoom/drag/brush need live pointer input; use the slide's steps, or CracktroViz.hitTest in slide handlers",
    pointer: "pointer input is not part of a compiled chart; handle events in the slide",
    pointers: "pointer input is not part of a compiled chart; handle events in the slide",
    forceSimulation: 'force layouts run in a worker: precompute positions with CracktroViz.compute("flow", …) or ship them as data',
    pack: 'circle packing is not reimplemented: use CracktroViz.compute("hierarchy", { view: "pack", … }) and pass the result in states',
    geoPath: "maps need projections that are not bundled; precompute paths at build time and ship them as data",
    csv: "load data before the slide builds (import a JSON module or inline it); CracktroD3 never fetches",
    json: "load data before the slide builds (import a JSON module or inline it); CracktroD3 never fetches",
    tsv: "load data before the slide builds (import a JSON module or inline it); CracktroD3 never fetches",
    text: "load data before the slide builds (import a JSON module or inline it); CracktroD3 never fetches",
    html: "markup injection is not supported; build nodes with append() and text()",
    namespace: DOM_ONLY, window: DOM_ONLY, matcher: DOM_ONLY, selector: DOM_ONLY, local: DOM_ONLY,
  };
  const d3 = {
    select: target => new Selection([[toNodes(target)[0]]], [null]),
    selectAll: target => new Selection([toNodes(target)], [null]),
    create: name => new Selection([[creator(name).call({ ownerDocument: fakeDocument })]], [null]),
    creator, selection: () => fail("d3.selection() has no document root; use the root passed to draw()"),
    ascending, descending, min, max, extent, sum, mean, median, quantile, quantileSorted, variance, deviation, range, sort,
    group, groups, rollup, rollups, index, cumsum, count, least, greatest, pairs, bisector, bisectLeft, bisectRight, bisect: bisectRight,
    ticks, tickIncrement, tickStep, format, precisionFixed, utcFormat, timeFormat: utcFormat,
    color, rgb, interpolateNumber, interpolateRound, interpolateRgb, interpolateString, interpolate, piecewise,
    interpolateViridis, interpolateRdBu, interpolateBlues, interpolateGreys, schemeCategory10, schemeTableau10, schemeOkabeIto,
    scaleLinear, scalePow, scaleSqrt, scaleLog, scaleSymlog, scaleTime, scaleUtc, scaleOrdinal, scaleBand, scalePoint,
    scaleSequential, scaleDiverging, scaleQuantize, scaleQuantile, scaleThreshold,
    axisTop: s => axis(TOP, s), axisRight: s => axis(RIGHT, s), axisBottom: s => axis(BOTTOM, s), axisLeft: s => axis(LEFT, s),
    line, area, arc: arcShape, pie, stack, stackOrderNone, stackOrderReverse, stackOrderAscending, stackOrderDescending,
    stackOffsetNone, stackOffsetExpand, stackOffsetDiverging,
    linkHorizontal: () => link(true), linkVertical: () => link(false), linkDirected,
    polygonArea, polygonCentroid, polygonHull, polygonContains, polygonLength, barycentric, facetGrid, callout,
    ...CURVES, hierarchy, stratify, treemap, partition, tree: () => treeLayout("tree"), cluster: () => treeLayout("cluster"),
    treemapSquarify, treemapBinary, treemapSlice, treemapDice, treemapSliceDice, ...EASES,
    randomLcg, randomUniform, randomInt, randomNormal, randomBernoulli, randomExponential, shuffle,
    transition: () => fail("start transitions from a selection: root.selectAll(…).transition()"),
    interrupt: () => {},
  };
  const namespace = new Proxy(Object.freeze(d3), {
    get(target, name) {
      if (typeof name !== "string" || Object.hasOwn(target, name)) return target[name];
      if (Object.hasOwn(BLOCKED, name)) fail(`d3.${name} is not available: ${BLOCKED[name]}`);
      if (/^(?:geo|force|zoom|drag|brush|chord|contour|delaunay|voronoi|quadtree|dsv|fetch|time[A-Z]|utc[A-Z])/i.test(name))
        fail(`d3.${name} is not available in CracktroD3; precompute it at build time or use a CracktroViz engine`);
      fail(`d3.${name} is not available in CracktroD3; see skills/cracktro/d3.md for the supported surface`);
    },
  });

  // ---------- Compile: one draw per state on one retained tree ----------
  const EASE_GAP = 1e-3;
  const POSE_DEFAULTS = { opacity: 1, fillOpacity: 1, strokeOpacity: 1, rx: 0, strokeWidth: 1, fontSize: 14, rotate: 0 };
  const POSE = ["x", "y", "r", "width", "height", "x1", "y1", "x2", "y2", "points", "rx", "rotate", "fill", "stroke",
    "strokeWidth", "fontSize", "opacity", "fillOpacity", "strokeOpacity"];
  const samePoints = (p, q) => p.length === q.length && p.every((v, i) => v[0] === q[i][0] && v[1] === q[i][1]);
  function enterPose(e, b) {
    if (!e || e.kind !== b.kind || e.points?.length !== b.points?.length) return undefined;
    const pose = {};
    for (const key of POSE) {
      const a = e[key] ?? POSE_DEFAULTS[key], z = b[key] ?? POSE_DEFAULTS[key];
      if (a === undefined || z === undefined) continue;
      if (key === "points" ? !samePoints(a, z) : a !== z) pose[key] = a;
    }
    return Object.keys(pose).length ? pose : undefined;
  }
  function sizeOf(root, options) {
    const box = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
    if (box.length === 4 && box.every(Number.isFinite) && (box[0] || box[1]))
      warn("viewBox origins other than 0 0 are ignored; translate a <g> instead");
    const width = options.width ?? (box.length === 4 && box[2] > 0 ? box[2] : num(root.getAttribute("width"), 640));
    const height = options.height ?? (box.length === 4 && box[3] > 0 ? box[3] : num(root.getAttribute("height"), 360));
    if (!(width > 0 && height > 0)) fail("chart width and height must be positive");
    return { width, height };
  }
  function summaryOf(root, options, state, i, count) {
    const given = typeof options.summary === "function" ? options.summary(state, i) : options.summary;
    if (typeof given === "string" && given.trim()) return given.trim();
    const own = root.getAttribute("aria-label") ?? root.children.find(c => c.localName === "title")?.textContent;
    if (own?.trim()) return own.trim();
    warn("add summary(state, i) or an aria-label on the root so Reading and screen readers describe each state");
    return `Chart, state ${i + 1} of ${count}`;
  }
  const descend = (node, fn) => { fn(node); for (const child of node.children) descend(child, fn); };
  function windowOf(node, timings, total) {
    for (let n = node; n; n = n.parentNode) {
      const span = timings.get(n);
      if (!span) continue;
      let start = span[0] / total, end = span[1] / total;
      if (end - start < EASE_GAP) { start = Math.min(start, 1 - EASE_GAP); end = start + EASE_GAP; }
      return start <= 0 && end >= 1 ? undefined : [+start.toFixed(6), +end.toFixed(6)];
    }
    // Untimed writes in a timed draw land at once, as in D3.
    return [0, EASE_GAP];
  }
  function compileScenes(options = {}) {
    const { states, draw, setup } = options;
    if (typeof draw !== "function") fail("compile({ states, draw }) needs draw(root, state, d3, i)");
    if (!Array.isArray(states) || states.length < 1 || states.length > 64) fail("states must be an array of 1 to 64 entries");
    const viz = globalThis.CracktroViz ?? fail("load viz.js before cracktro-d3.js");
    if (ctx) fail("compile() cannot run inside another draw()");
    ctx = { uid: 0, warnings: new Set(), timings: new Map(), ends: [], born: new Set(), transitions: [], root: null, settling: false, ids: new Map() };
    try {
      const root = new VNode("svg", fakeDocument);
      ctx.root = root;
      const selection = new Selection([[root]], [null]);
      if (setup !== undefined) {
        if (typeof setup !== "function") fail("setup must be a function(root, d3)");
        setup(selection, namespace);
      }
      const scenes = [];
      let previous;
      states.forEach((state, i) => {
        ctx.born = i === 0 ? new Set([...ctx.born]) : new Set();
        ctx.timings = new Map(); ctx.ends = []; ctx.transitions = []; ctx.settling = false;
        const result = draw(selection, state, namespace, i);
        if (result && typeof result.then === "function") fail("draw() must be synchronous; await data before the slide builds");
        for (let k = 0; k < ctx.transitions.length; k++) ctx.transitions[k]._run();
        ctx.settling = true;
        for (let k = 0; k < ctx.ends.length; k++) ctx.ends[k]();
        for (let k = 0; k < ctx.transitions.length; k++) if (!ctx.transitions[k]._resolved) ctx.transitions[k]._run();
        const total = Math.max(0, ...[...ctx.timings.values()].map(span => span[1]));
        const settled = flatten(root, "end");
        const entering = i > 0 ? new Map(flatten(root, "enter").marks.map(m => [m.id, m])) : new Map();
        const finish = m => {
          const node = m.node;
          delete m.node;
          if (i > 0 && total > 0) { const w = windowOf(node, ctx.timings, total); if (w) m.window = w; }
          return m;
        };
        const marks = settled.marks.map(m => {
          const born = ctx.born.has(m.node);
          const pose = born ? enterPose(entering.get(m.id), m) : undefined;
          if (m.count && !previous?.ids.has(m.id)) delete m.count;
          finish(m);
          if (pose) m.enter = pose;
          return m;
        });
        const ids = new Set(marks.map(m => m.id));
        const exits = settled.exits.filter(m => previous?.ids.has(m.id) && !ids.has(m.id)).map(finish);
        const posed = new Set(exits.map(m => m.id));
        // Removed without a transition: D3 drops these at once, so snap them out at the start of a timed step.
        if (total > 0 && previous) for (const m of previous.marks)
          if (!ids.has(m.id) && !posed.has(m.id)) {
            const { enter, window: _, count: __, ...rest } = m;
            exits.push({ ...rest, opacity: 0, window: [0, EASE_GAP] });
          }
        const scene = { ...sizeOf(root, options), summary: summaryOf(root, options, state, i, states.length), marks };
        if (exits.length) scene.exits = exits;
        viz.validate(scene);
        scenes.push(scene);
        previous = { ids, marks };
        descend(root, n => { delete n.__enterState; delete n.__count; });
        const gone = [];
        descend(root, n => { if (n.__exiting) gone.push(n); });
        for (const n of gone) n.remove();
      });
      const warnings = [...ctx.warnings];
      if (options.strict && warnings.length) fail(`strict mode: ${warnings.join("; ")}`);
      return { scenes, warnings };
    } finally {
      ctx = null;
    }
  }

  // ---------- Slide wiring ----------
  const reported = new Set();
  function report(warnings) {
    for (const w of warnings) if (!reported.has(w)) { reported.add(w); globalThis.console?.warn(`CracktroD3: ${w}`); }
  }
  // Paint state 0 during build so spatial previews, Reading and PDF capture see the chart without starting the engine.
  function poster(host, scene) {
    if (!host || typeof host.append !== "function" || typeof globalThis.document?.createElementNS !== "function") return;
    for (const old of [...host.children]) if (old.localName === "svg" && old.hasAttribute("data-cr-poster")) old.remove();
    const svg = globalThis.CracktroViz.svg(scene);
    svg.setAttribute("data-cr-poster", "");
    if (!host.querySelector?.('[data-cr-preview="visual"]') && !host.hasAttribute?.("data-cr-preview")) svg.setAttribute("data-cr-preview", "visual");
    host.append(svg);
  }
  function story(options = {}) {
    const { host, states, draw, setup, width, height, summary, strict, duration, ...stepper } = options;
    if (!host) fail("story() needs a host element from build()");
    // Reading already describes each step; reuse it (then the host label) as the chart's accessible summary.
    const described = (state, i) => {
      const { describe } = stepper;
      const text = typeof describe === "function" ? describe(i) : Array.isArray(describe) ? describe[i - 1] : undefined;
      return typeof text === "string" && text.trim() ? text : host.getAttribute?.("aria-label") ?? undefined;
    };
    const { scenes, warnings } = compileScenes({ states, draw, setup, width, height, summary: summary ?? described, strict });
    report(warnings);
    poster(host, scenes[0]);
    const out = scenes.length === 1 ? { graph: { viz: { host, scenes } } } : globalThis.CracktroViz.story({ host, scenes, duration, ...stepper });
    // Inspection only: non-enumerable so spreading story() into a slide copies just the stepper and graph.
    return Object.defineProperties(out, { scenes: { value: scenes }, warnings: { value: warnings } });
  }

  const api = Object.freeze({ compile: compileScenes, story, d3: namespace, Error: CracktroD3Error });
  globalThis.CracktroD3 = api;
})();

export default globalThis.CracktroD3;
