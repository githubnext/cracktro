import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  batch,
  button,
  createDomBuilder,
  createReactiveRuntime,
  createScope,
  derived,
  effect,
  fragment,
  h,
  injectStyleOnce,
  keyed,
  onCleanup,
  reconcileChildren,
  render,
  slot,
  span,
  state,
  svg,
  syncDomProperties,
  untracked,
} from "./reactive.js";

// Minimal spec-faithful DOM implementation for fast Node unit and 10k-seed fuzz tests.
function createTestDocument() {
  class FakeStyle {
    constructor(owner) {
      this._owner = owner;
      this._map = new Map();
      return new Proxy(this, {
        get(target, prop) {
          if (prop in target) return target[prop];
          if (typeof prop === "string") return target._map.get(prop) ?? "";
          return undefined;
        },
        set(target, prop, val) {
          if (prop.startsWith("_")) {
            target[prop] = val;
            return true;
          }
          if (val === "" || val == null) target._map.delete(String(prop));
          else target._map.set(String(prop), String(val));
          target._syncAttr();
          return true;
        },
      });
    }
    setProperty(name, val) {
      if (val === "" || val == null) this._map.delete(String(name));
      else this._map.set(String(name), String(val));
      this._syncAttr();
    }
    getPropertyValue(name) {
      return this._map.get(String(name)) ?? "";
    }
    removeProperty(name) {
      const prev = this._map.get(String(name)) ?? "";
      this._map.delete(String(name));
      this._syncAttr();
      return prev;
    }
    _syncAttr() {
      if (this._map.size === 0) {
        this._owner._attrs.delete("style");
      } else {
        const text = [...this._map.entries()].map(([k, v]) => `${k}: ${v};`).join(" ");
        this._owner._attrs.set("style", { name: "style", localName: "style", namespaceURI: null, value: text });
      }
    }
  }

  class FakeNode {
    constructor(nodeType, nodeName, ownerDocument) {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      this.ownerDocument = ownerDocument;
      this.parentNode = null;
      this.childNodes = [];
    }
    get firstChild() {
      return this.childNodes[0] ?? null;
    }
    get lastChild() {
      return this.childNodes[this.childNodes.length - 1] ?? null;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentNode.childNodes.length ? this.parentNode.childNodes[idx + 1] : null;
    }
    get previousSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx > 0 ? this.parentNode.childNodes[idx - 1] : null;
    }
    get isConnected() {
      let cur = this;
      while (cur.parentNode) cur = cur.parentNode;
      return cur === this.ownerDocument || cur === this.ownerDocument?.documentElement || cur === this.ownerDocument?.head;
    }
    appendChild(child) {
      return this.insertBefore(child, null);
    }
    insertBefore(child, refNode) {
      if (refNode && refNode.parentNode !== this) {
        throw new Error("Reference node is not a child of this parent");
      }
      if (child.nodeType === 11) {
        for (const inner of [...child.childNodes]) {
          this.insertBefore(inner, refNode);
        }
        return child;
      }
      if (child === refNode) return child;
      if (child.parentNode) {
        child.parentNode.removeChild(child);
      }
      const idx = refNode ? this.childNodes.indexOf(refNode) : this.childNodes.length;
      this.childNodes.splice(idx, 0, child);
      child.parentNode = this;
      return child;
    }
    removeChild(child) {
      const idx = this.childNodes.indexOf(child);
      if (idx < 0) throw new Error("Child not found");
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
      return child;
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
    replaceChildren(...nodes) {
      for (const c of [...this.childNodes]) this.removeChild(c);
      for (const n of nodes) {
        if (typeof n === "string") this.appendChild(this.ownerDocument.createTextNode(n));
        else this.appendChild(n);
      }
    }
    get textContent() {
      if (this.nodeType === 3 || this.nodeType === 8) return this.nodeValue;
      return this.childNodes.map(c => c.textContent).join("");
    }
    set textContent(val) {
      if (this.nodeType === 3 || this.nodeType === 8) {
        this.nodeValue = String(val ?? "");
        return;
      }
      for (const c of [...this.childNodes]) this.removeChild(c);
      const str = String(val ?? "");
      if (str) this.appendChild(this.ownerDocument.createTextNode(str));
    }
  }

  class FakeText extends FakeNode {
    constructor(text, doc) {
      super(3, "#text", doc);
      this.nodeValue = String(text);
    }
  }

  class FakeComment extends FakeNode {
    constructor(text, doc) {
      super(8, "#comment", doc);
      this.nodeValue = String(text);
    }
  }

  class FakeFragment extends FakeNode {
    constructor(doc) {
      super(11, "#document-fragment", doc);
    }
  }

  class FakeElement extends FakeNode {
    constructor(tag, namespaceURI, doc) {
      const isSvg = namespaceURI === "http://www.w3.org/2000/svg";
      super(1, isSvg ? tag : tag.toUpperCase(), doc);
      this.localName = tag;
      this.tagName = isSvg ? tag : tag.toUpperCase();
      this.namespaceURI = namespaceURI;
      this._attrs = new Map();
      this._listeners = new Map();
      this.style = new FakeStyle(this);
      this._value = "";
      this._hasCustomValue = false;
      this.checked = false;
      this.indeterminate = false;
      this.disabled = false;
      this.hidden = false;
      this.inert = false;
      this.open = false;
      this.readOnly = false;
      this.required = false;
      this.multiple = false;
      this.selected = false;
      this.autofocus = false;
      this.muted = false;
      this.tabIndex = -1;
      if (!isSvg) {
        Object.defineProperty(this, "className", {
          get: () => this.getAttribute("class") ?? "",
          set: v => {
            const s = String(v ?? "");
            if (s) this.setAttribute("class", s);
            else this.removeAttribute("class");
          },
          enumerable: true,
          configurable: true,
        });
      }
    }
    get id() {
      return this.getAttribute("id") ?? "";
    }
    set id(v) {
      if (v) this.setAttribute("id", String(v));
      else this.removeAttribute("id");
    }
    get value() {
      if (this.localName === "select") {
        const options = this.childNodes.filter(c => c.localName === "option");
        if (this._hasCustomValue) {
          return options.some(o => o.value === this._value) ? this._value : "";
        }
        return options[0]?.value ?? "";
      }
      if (this.localName === "option") {
        return this.getAttribute("value") ?? this.textContent;
      }
      return this._value;
    }
    set value(v) {
      const s = String(v ?? "");
      if (this.localName === "select") {
        this._hasCustomValue = true;
        const options = this.childNodes.filter(c => c.localName === "option");
        this._value = options.some(o => o.value === s) ? s : "";
        return;
      }
      this._value = s;
    }
    get attributes() {
      return [...this._attrs.values()];
    }
    setAttribute(name, value) {
      const str = String(value);
      this._attrs.set(name, { name, localName: name, namespaceURI: null, value: str });
      if (name === "style") {
        this.style._map.clear();
        for (const decl of str.split(";")) {
          const idx = decl.indexOf(":");
          if (idx > 0) this.style._map.set(decl.slice(0, idx).trim(), decl.slice(idx + 1).trim());
        }
      }
    }
    getAttribute(name) {
      return this._attrs.get(name)?.value ?? null;
    }
    hasAttribute(name) {
      return this._attrs.has(name);
    }
    removeAttribute(name) {
      this._attrs.delete(name);
      if (name === "style") this.style._map.clear();
    }
    setAttributeNS(ns, name, value) {
      const localName = name.includes(":") ? name.split(":")[1] : name;
      const key = `${ns || ""}|${localName}`;
      this._attrs.set(key, { name, localName, namespaceURI: ns, value: String(value) });
    }
    getAttributeNS(ns, localName) {
      return this._attrs.get(`${ns || ""}|${localName}`)?.value ?? null;
    }
    hasAttributeNS(ns, localName) {
      return this._attrs.has(`${ns || ""}|${localName}`);
    }
    removeAttributeNS(ns, localName) {
      this._attrs.delete(`${ns || ""}|${localName}`);
    }
    addEventListener(type, listener, options) {
      const capture = Boolean(typeof options === "object" ? options?.capture : options);
      let list = this._listeners.get(type);
      if (!list) {
        list = [];
        this._listeners.set(type, list);
      }
      if (!list.some(e => e.listener === listener && e.capture === capture)) {
        list.push({ listener, capture });
      }
    }
    removeEventListener(type, listener, options) {
      const list = this._listeners.get(type);
      if (!list) return;
      const capture = Boolean(typeof options === "object" ? options?.capture : options);
      const idx = list.findIndex(e => e.listener === listener && e.capture === capture);
      if (idx >= 0) list.splice(idx, 1);
    }
    dispatchEvent(event) {
      const list = [...(this._listeners.get(event.type) || [])];
      for (const { listener } of list) {
        if (typeof listener === "function") listener.call(this, event);
        else listener.handleEvent(event);
      }
      return true;
    }
    listenerCount(type) {
      return (this._listeners.get(type) || []).length;
    }
    attachShadow() {
      return new FakeFragment(this.ownerDocument);
    }
    querySelector(selector) {
      const m = /^style\[data-reactive-style="([^"]+)"\]$/.exec(selector);
      if (!m) return null;
      return this.childNodes.find(c => c.nodeType === 1 && c.localName === "style" && c.getAttribute("data-reactive-style") === m[1]) ?? null;
    }
  }

  const doc = {
    nodeType: 9,
    nodeName: "#document",
    head: null,
    documentElement: null,
    createElement: tag => new FakeElement(String(tag).toLowerCase(), "http://www.w3.org/1999/xhtml", doc),
    createElementNS: (ns, tag) => new FakeElement(String(tag), ns, doc),
    createTextNode: text => new FakeText(text, doc),
    createComment: text => new FakeComment(text, doc),
    createDocumentFragment: () => new FakeFragment(doc),
  };
  doc.documentElement = doc.createElement("html");
  doc.head = doc.createElement("head");
  doc.documentElement.appendChild(doc.head);
  return doc;
}

test("state tracks effects, skips Object.is no-ops, supports functional updaters and peek/subscribe", () => {
  const count = state(1);
  assert.equal(count.peek(), 1);

  const seen = [];
  const runner = effect(() => {
    seen.push(count.get());
  });
  assert.deepEqual(seen, [1]);

  count.set(1);
  assert.deepEqual(seen, [1], "identical value skips re-run");

  const nanState = state(Number.NaN);
  let nanRuns = 0;
  const nanRunner = effect(() => {
    nanState.get();
    nanRuns += 1;
  });
  nanState.set(Number.NaN);
  assert.equal(nanRuns, 1, "Object.is treats NaN === NaN");
  nanRunner.stop();

  count.set(n => n + 4);
  assert.deepEqual(seen, [1, 5]);
  assert.equal(untracked(() => count.get()), 5);

  count.update(n => n + 2);
  assert.deepEqual(seen, [1, 5, 7]);
  assert.throws(() => count.update(/** @type {any} */ (10)), TypeError);

  const subLog = [];
  const unsubscribe = count.subscribe(v => subLog.push(v));
  assert.deepEqual(subLog, [7]);
  count.set(9);
  assert.deepEqual(subLog, [7, 9]);
  unsubscribe();
  runner.stop();
  count.set(12);
  assert.deepEqual(seen, [1, 5, 7, 9]);
  assert.deepEqual(subLog, [7, 9]);
});

test("derived computes glitch-free across diamond and multi-depth graphs and disposes cleanly", () => {
  const base = state(2);
  const left = derived(() => base.get() * 10);
  const right = derived(() => base.get() + 1);
  const deep = derived(() => left.get() + right.get());

  const snapshots = [];
  const runner = effect(() => {
    snapshots.push([left.get(), right.get(), deep.get()]);
  });
  assert.deepEqual(snapshots, [[20, 3, 23]]);

  base.set(4);
  assert.deepEqual(snapshots, [[20, 3, 23], [40, 5, 45]], "diamond dependencies flush computations before effects without torn states");

  runner.stop();
  deep.dispose();
  left.dispose();
  right.dispose();
  base.set(8);
  assert.equal(deep.peek(), 45, "disposed derived stops recomputing");
});

test("dynamic dependency branches prune stale subscriptions and batch coalesces updates", () => {
  const toggle = state(true);
  const a = state("A1");
  const b = state("B1");
  const runs = [];

  const runner = effect(() => {
    runs.push(toggle.get() ? a.get() : b.get());
  });
  assert.deepEqual(runs, ["A1"]);

  b.set("B2");
  assert.deepEqual(runs, ["A1"], "inactive branch does not trigger effect");

  batch(() => {
    toggle.set(false);
    a.set("A2");
    b.set("B3");
  });
  assert.deepEqual(runs, ["A1", "B3"], "batch coalesces multiple signal writes into one run");

  a.set("A3");
  assert.deepEqual(runs, ["A1", "B3"], "previous branch was unsubscribed on re-run");
  runner.stop();
});

test("onCleanup, AbortSignal, createScope, and cycle guard manage lifetimes safely", () => {
  assert.throws(() => onCleanup(() => {}), /inside an active effect/);

  const step = state(0);
  const events = [];
  const scope = createScope();

  scope.effect(() => {
    const v = step.get();
    events.push(`run:${v}`);
    onCleanup(() => events.push(`clean:a:${v}`));
    onCleanup(() => events.push(`clean:b:${v}`));
  });
  assert.deepEqual(events, ["run:0"]);

  step.set(1);
  assert.deepEqual(events, ["run:0", "clean:b:0", "clean:a:0", "run:1"], "cleanups run LIFO before next execution");

  const childScope = createScope({ signal: scope.signal });
  let childCleaned = false;
  childScope.effect(() => {
    step.get();
    return () => { childCleaned = true; };
  });

  scope.dispose();
  assert.equal(scope.signal.aborted, true);
  assert.equal(childScope.signal.aborted, true);
  assert.equal(childCleaned, true);
  assert.deepEqual(events, ["run:0", "clean:b:0", "clean:a:0", "run:1", "clean:b:1", "clean:a:1"]);

  step.set(2);
  assert.equal(events.length, 6, "disposed scope never runs effects again");

  let abortedRuns = 0;
  effect(() => { abortedRuns += 1; }, { signal: scope.signal });
  assert.equal(abortedRuns, 0, "already-aborted signal skips initial run");

  // Cycle guard prevents infinite loops from hanging the process.
  const isolated = createReactiveRuntime();
  const loop = isolated.state(0);
  assert.throws(() => {
    isolated.effect(() => {
      loop.set(loop.get() + 1);
    });
  }, /cyclic reactive update/);
});

test("DOM builders, event delegation, live form properties, SVG, slot, and styles reconcile in place", () => {
  const doc = createTestDocument();
  const prevDoc = globalThis.document;
  globalThis.document = doc;
  try {
    const root = doc.createElement("div");
    const query = state("init");
    const selected = state("deutan");
    const indeterminate = state(true);
    const active = state(true);
    const clicks = [];
    const inputRef = { current: null };
    const persistentCanvas = doc.createElement("canvas");
    persistentCanvas.setAttribute("width", "320");

    assert.throws(() => h("div", { ["inner" + "HTML"]: "<b>bad</b>" }), /Pass DOM children/);
    assert.throws(() => svg("g", {}, "<rect width='4'/>"), /Pass SVG DOM children/);
    assert.doesNotThrow(() => svg("text", {}, "a < b"));

    const mount = render(root, () => [
      h("input", {
        id: "q",
        ref: inputRef,
        class: ["search", active.get() && "on", { ready: true, off: false }],
        value: query.get(),
        style: { width: active.get() ? "200px" : null },
        "--accent": active.get() ? "#4493f8" : "#888",
        dataset: { mode: active.get() ? "live" : null },
        onclick: () => clicks.push(`click:${query.peek()}`),
      }),
      h("input", {
        id: "cb",
        type: "checkbox",
        checked: active.get(),
        indeterminate: indeterminate.get(),
      }),
      h("select", { id: "vision", value: selected.get() },
        h("option", { value: "off" }, "Off"),
        h("option", { value: "protan" }, "Protan"),
        h("option", { value: "deutan" }, "Deutan"),
      ),
      svg("svg", { viewBox: "0 0 10 10", class: "dial" },
        svg("circle", { cx: 5, cy: 5, r: active.get() ? 4 : 2 }),
      ),
      slot(persistentCanvas),
    ]);

    const liveInput = root.childNodes[0];
    const liveCheckbox = root.childNodes[1];
    const liveSelect = root.childNodes[2];
    const liveSvg = root.childNodes[3];

    assert.equal(inputRef.current, liveInput);
    assert.equal(liveInput.value, "init");
    assert.equal(liveInput.className, "search on ready");
    assert.equal(liveInput.style.width, "200px");
    assert.equal(liveInput.style.getPropertyValue("--accent"), "#4493f8");
    assert.equal(liveInput.getAttribute("data-mode"), "live");
    assert.equal(liveInput.listenerCount("click"), 1);
    assert.equal(liveCheckbox.checked, true);
    assert.equal(liveCheckbox.indeterminate, true);
    assert.equal(liveSelect.value, "deutan", "<select>.value applies after <option> children mount");
    assert.equal(liveSvg.namespaceURI, "http://www.w3.org/2000/svg");
    assert.equal(root.childNodes[4], persistentCanvas);

    liveInput.dispatchEvent({ type: "click" });
    assert.deepEqual(clicks, ["click:init"]);

    batch(() => {
      query.set("updated");
      selected.set("protan");
      indeterminate.set(false);
      active.set(false);
    });

    assert.equal(root.childNodes[0], liveInput, "input node preserved in place");
    assert.equal(inputRef.current, liveInput, "ref still points to live node after reconciliation");
    assert.equal(liveInput.value, "updated");
    assert.equal(liveInput.className, "search ready");
    assert.equal(liveInput.style.width, "", "cleared style key removed");
    assert.equal(liveInput.style.getPropertyValue("--accent"), "#888");
    assert.equal(liveInput.hasAttribute("data-mode"), false);
    assert.equal(liveInput.listenerCount("click"), 1, "delegated listener updated with zero listener churn");
    assert.equal(liveCheckbox.checked, false);
    assert.equal(liveCheckbox.indeterminate, false);
    assert.equal(liveSelect.value, "protan");
    assert.equal(liveSvg.childNodes[0].getAttribute("r"), "2");
    assert.equal(root.childNodes[4], persistentCanvas, "slot node preserved without recreation");

    liveInput.dispatchEvent({ type: "click" });
    assert.deepEqual(clicks, ["click:init", "click:updated"], "updated inline closure invoked via stable listener");

    // Open <dialog> attribute is not stripped by reconciliation when open prop is unmanaged.
    const dialog = doc.createElement("dialog");
    dialog.setAttribute("open", "");
    dialog.open = true;
    const dialogHost = doc.createElement("div");
    dialogHost.appendChild(dialog);
    const desiredHost = doc.createElement("div");
    desiredHost.appendChild(h("dialog", { class: "sheet" }, span({}, "Hello")));
    reconcileChildren(dialogHost, desiredHost);
    assert.equal(dialogHost.firstChild, dialog);
    assert.equal(dialog.hasAttribute("open"), true);

    // Chrome builder class transformation & injectStyleOnce deduplication.
    const chrome = createDomBuilder({ doc, transformClass: c => `cr-${c}` });
    const btn = chrome.button({ class: "tmr-b" }, "Start");
    assert.equal(btn.className, "cr-tmr-b");
    assert.equal(btn.getAttribute("type"), "button");

    const s1 = injectStyleOnce("test-style", ".a{color:red}", doc.head);
    const s2 = injectStyleOnce("test-style", ".a{color:blue}", doc.head);
    assert.equal(s1, s2);
    assert.equal(doc.head.childNodes.length, 1);

    // Nested slot() materializes on first mount and safely reparents across wrapper levels.
    const nestedHost = doc.createElement("div");
    const liveTimer = doc.createElement("p");
    liveTimer.className = "tmr-n";
    const wrapped = state(true);
    const nestedMount = render(nestedHost, () =>
      wrapped.get()
        ? h("div", { class: "dial" }, h("div", { class: "inner" }, slot(liveTimer)))
        : fragment(slot(liveTimer), span({}, "after"))
    );
    assert.equal(nestedHost.firstChild.firstChild.firstChild, liveTimer, "nested slot mounted on initial render");
    wrapped.set(false);
    assert.equal(nestedHost.firstChild, liveTimer, "slot reparented out of wrapper without detaching siblings");
    assert.equal(nestedHost.childNodes.length, 2);
    wrapped.set(true);
    assert.equal(nestedHost.firstChild.firstChild.firstChild, liveTimer, "slot reparented back into nested wrapper");
    nestedMount.stop();

    mount.stop();
  } finally {
    globalThis.document = prevDoc;
  }
});

test("reconcileChildren passes 10,000 randomized tree-transition fuzz seeds while preserving keyed identity", () => {
  const doc = createTestDocument();
  const builders = createDomBuilder({ doc });

  // Mulberry32 deterministic PRNG so any failing seed is 100% reproducible.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const TAGS = ["div", "span", "button", "li", "p", "section"];
  const CLASSES = ["", "alpha", "beta", "alpha on", "card still"];

  function randomTree(rng, depth = 0, usedKeys = new Set()) {
    const count = depth > 1 ? Math.floor(rng() * 3) : Math.floor(rng() * 7);
    const children = [];
    for (let i = 0; i < count; i += 1) {
      const roll = rng();
      if (roll < 0.2) {
        children.push(doc.createTextNode(`t${Math.floor(rng() * 8)}`));
      } else if (roll < 0.28) {
        children.push(doc.createComment(`c${Math.floor(rng() * 4)}`));
      } else if (roll < 0.36) {
        const sEl = builders.svg("svg", { viewBox: `0 0 ${10 + Math.floor(rng() * 10)} 10` },
          builders.svg("path", { d: `M0 0L${Math.floor(rng() * 9)} 5` }),
        );
        if (rng() < 0.5) {
          const k = `svg-${Math.floor(rng() * 8)}`;
          if (!usedKeys.has(k)) {
            usedKeys.add(k);
            sEl.setAttribute("data-key", k);
          }
        }
        children.push(sEl);
      } else {
        const tag = TAGS[Math.floor(rng() * TAGS.length)];
        const props = {};
        const cls = CLASSES[Math.floor(rng() * CLASSES.length)];
        if (cls) props.class = cls;
        if (rng() < 0.4) props["aria-label"] = `lbl-${Math.floor(rng() * 5)}`;
        if (rng() < 0.3) props.disabled = rng() < 0.5;
        if (rng() < 0.3) props["--tone"] = `#${Math.floor(rng() * 9)}00`;
        if (rng() < 0.55) {
          const k = `k${depth}-${Math.floor(rng() * 9)}`;
          if (!usedKeys.has(k)) {
            usedKeys.add(k);
            props.key = k;
          }
        }
        const sub = depth < 2 && rng() < 0.45 ? randomTree(rng, depth + 1, new Set()) : [rng() < 0.6 ? `v${Math.floor(rng() * 6)}` : null];
        children.push(builders.h(tag, props, ...sub));
      }
    }
    return children;
  }

  function serializeNode(node) {
    if (node.nodeType === 3) return `T(${node.nodeValue})`;
    if (node.nodeType === 8) return `C(${node.nodeValue})`;
    const attrs = node.attributes
      .map(a => `${a.namespaceURI || ""}:${a.name}=${a.value}`)
      .sort()
      .join(",");
    const kids = node.childNodes.map(serializeNode).join(",");
    return `E(${node.namespaceURI}:${node.localName}[${attrs}]d=${Boolean(node.disabled)}{${kids}})`;
  }

  function indexDirectKeyed(parent) {
    const map = new Map();
    for (const c of parent.childNodes) {
      if (c.nodeType === 1) {
        const k = c.getAttribute("data-key");
        if (k) map.set(k, { node: c, tag: c.localName, ns: c.namespaceURI });
      }
    }
    return map;
  }

  const liveParent = doc.createElement("div");
  for (let seed = 1; seed <= 10000; seed += 1) {
    const rng = mulberry32(seed);
    const desiredChildren = randomTree(rng);
    const desiredSnapshotHost = doc.createElement("div");
    for (const c of desiredChildren) desiredSnapshotHost.appendChild(c);
    const expected = desiredSnapshotHost.childNodes.map(serializeNode).join("|");

    const beforeKeyed = indexDirectKeyed(liveParent);
    const expectedKeyMatches = [];
    for (const c of desiredSnapshotHost.childNodes) {
      if (c.nodeType === 1) {
        const k = c.getAttribute("data-key");
        const prev = k && beforeKeyed.get(k);
        if (prev && prev.tag === c.localName && prev.ns === c.namespaceURI) {
          expectedKeyMatches.push([k, prev.node]);
        }
      }
    }

    reconcileChildren(liveParent, desiredSnapshotHost);
    const actual = liveParent.childNodes.map(serializeNode).join("|");
    assert.equal(actual, expected, `mismatch at fuzz seed ${seed}`);

    const afterKeyed = indexDirectKeyed(liveParent);
    for (const [k, prevNode] of expectedKeyMatches) {
      assert.equal(afterKeyed.get(k)?.node, prevNode, `key "${k}" lost DOM node identity at seed ${seed}`);
    }
  }
});

test("keyed() stamps data-key and preserves element identity across permutations", () => {
  const doc = createTestDocument();
  const prevDoc = globalThis.document;
  globalThis.document = doc;
  try {
    const host = doc.createElement("ul");
    const items = state([
      { id: "a", text: "Alpha" },
      { id: "b", text: "Beta" },
      { id: "c", text: "Gamma" },
    ]);
    const handle = render(host, () =>
      keyed(items.get(), item => h("li", { class: "item" }, item.text), item => item.id),
    );
    const [nodeA, nodeB, nodeC] = host.childNodes;
    assert.equal(nodeA.getAttribute("data-key"), "a");

    items.set([
      { id: "c", text: "Gamma!" },
      { id: "a", text: "Alpha" },
      { id: "d", text: "Delta" },
    ]);
    assert.equal(host.childNodes.length, 3);
    assert.equal(host.childNodes[0], nodeC);
    assert.equal(host.childNodes[0].textContent, "Gamma!");
    assert.equal(host.childNodes[1], nodeA);
    assert.equal(nodeB.parentNode, null);
    assert.equal(host.childNodes[2].getAttribute("data-key"), "d");
    handle.stop();
  } finally {
    globalThis.document = prevDoc;
  }
});

test("runtime.js embeds an identical createReactiveRuntime kernel and shares the global reactive singleton", () => {
  const extractKernel = src => {
    const start = src.indexOf("function createReactiveRuntime()");
    assert.ok(start >= 0, "createReactiveRuntime declaration found");
    let depth = 0;
    let bodyStart = -1;
    for (let i = start; i < src.length; i += 1) {
      if (src[i] === "{") {
        if (depth === 0) bodyStart = i;
        depth += 1;
      } else if (src[i] === "}") {
        depth -= 1;
        if (depth === 0 && bodyStart >= 0) {
          return src.slice(start, i + 1);
        }
      }
    }
    assert.fail("unterminated createReactiveRuntime body");
  };

  const reactiveSrc = readFileSync(new URL("./reactive.js", import.meta.url), "utf8");
  const runtimeSrc = readFileSync(new URL("./runtime.js", import.meta.url), "utf8");
  // runtime.js indents createReactiveRuntime two spaces inside its IIFE; dedent once and compare verbatim.
  const fromReactive = extractKernel(reactiveSrc);
  const runtimeRaw = extractKernel(runtimeSrc);
  const fromRuntime = runtimeRaw
    .split("\n")
    .map((line, idx) => (idx === 0 ? line : line.replace(/^  /, "")))
    .join("\n");
  assert.equal(fromRuntime, fromReactive, "runtime.js and reactive.js must keep createReactiveRuntime in exact sync");
});

