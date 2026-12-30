/// <reference path="./reactive.d.ts" />
// Cracktro reactive UI core: dependency-free signals, derived computations, batched effects,
// scoped lifetimes, declarative DOM/SVG builders, and a linear-time keyed DOM reconciler.
// Adapted from githubnext/gh-cao (MIT, Copyright GitHub, Inc.).

const REACTIVE_KERNEL_KEY = Symbol.for("cracktro.reactive");

export function createReactiveRuntime() {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ELEMENT_NODE = 1;
  const TEXT_NODE = 3;
  const COMMENT_NODE = 8;
  const FRAGMENT_NODE = 11;

  const SVG_TAGS = new Set([
    "svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
    "text", "tspan", "textPath", "defs", "clipPath", "linearGradient", "radialGradient",
    "stop", "mask", "pattern", "marker", "filter", "symbol", "use", "foreignObject",
  ]);
  const SVG_TEXT_TAGS = new Set(["text", "tspan", "textPath", "title", "desc", "style", "script"]);
  const LIVE_VALUE_TAGS = new Set(["input", "textarea", "select"]);
  const BOOLEAN_ATTR_PROPS = new Map([
    ["disabled", "disabled"],
    ["hidden", "hidden"],
    ["inert", "inert"],
    ["multiple", "multiple"],
    ["open", "open"],
    ["readOnly", "readonly"],
    ["readonly", "readonly"],
    ["required", "required"],
    ["autofocus", "autofocus"],
  ]);
  const BOOLEAN_ONLY_PROPS = new Set(["checked", "indeterminate", "muted", "selected"]);
  const DIRECT_PROPS = new Set(["tabIndex", "volume", "defaultValue", "defaultChecked"]);

  /** @type {any} */
  let activeEffect = null;
  let batchDepth = 0;
  let flushing = false;
  const pendingComputations = new Set();
  const pendingEffects = new Set();

  const debug = (...args) => {
    const log = globalThis.CracktroDebug?.("cracktro:reactive");
    if (log?.enabled) log(...args);
  };

  function flush() {
    if (flushing || batchDepth > 0) return;
    flushing = true;
    try {
      let turns = 0;
      while (pendingComputations.size > 0 || pendingEffects.size > 0) {
        if (++turns > 1000) {
          pendingComputations.clear();
          pendingEffects.clear();
          throw new Error("CracktroReactive: cyclic reactive update exceeded 1000 flush turns");
        }
        while (pendingComputations.size > 0) {
          const computations = [...pendingComputations];
          pendingComputations.clear();
          for (const job of computations) {
            if (!job._stopped) job.run();
          }
        }
        if (pendingEffects.size > 0) {
          const effects = [...pendingEffects];
          pendingEffects.clear();
          for (const job of effects) {
            if (!job._stopped) job.run();
          }
        }
      }
    } finally {
      flushing = false;
    }
  }

  function batch(fn) {
    batchDepth += 1;
    try {
      return fn();
    } finally {
      batchDepth -= 1;
      if (batchDepth === 0) flush();
    }
  }

  function untracked(fn) {
    const prev = activeEffect;
    activeEffect = null;
    try {
      return fn();
    } finally {
      activeEffect = prev;
    }
  }

  function onCleanup(cleanup) {
    if (typeof cleanup !== "function") {
      throw new TypeError("CracktroReactive.onCleanup: expected a cleanup function");
    }
    if (!activeEffect) {
      throw new Error("CracktroReactive.onCleanup: must be called inside an active effect");
    }
    activeEffect._registerCleanup(cleanup);
  }

  function effect(fn, options = {}) {
    if (typeof fn !== "function") {
      throw new TypeError("CracktroReactive.effect: expected an effect function");
    }
    const { computed = false, signal } = options;
    if (signal?.aborted) {
      return {
        _computed: computed,
        _stopped: true,
        run() {},
        schedule() {},
        stop() {},
        _registerCleanup() {},
      };
    }

    /** @type {Array<() => void>} */
    const cleanups = [];
    let onAbort = null;

    function runCleanups() {
      if (cleanups.length === 0) return;
      const list = cleanups.splice(0, cleanups.length);
      for (let i = list.length - 1; i >= 0; i -= 1) {
        list[i]();
      }
    }

    const runner = {
      _computed: computed,
      _stopped: false,
      _registerCleanup(cleanup) {
        if (!runner._stopped) cleanups.push(cleanup);
      },
      run() {
        if (runner._stopped) return;
        runCleanups();
        const prev = activeEffect;
        activeEffect = runner;
        try {
          const maybeCleanup = fn();
          if (typeof maybeCleanup === "function") {
            cleanups.push(maybeCleanup);
          }
        } finally {
          activeEffect = prev;
        }
      },
      schedule() {
        if (runner._stopped) return;
        if (runner._computed) pendingComputations.add(runner);
        else pendingEffects.add(runner);
      },
      stop() {
        if (runner._stopped) return;
        runner._stopped = true;
        pendingComputations.delete(runner);
        pendingEffects.delete(runner);
        if (signal && onAbort) {
          signal.removeEventListener("abort", onAbort);
          onAbort = null;
        }
        runCleanups();
      },
    };

    if (signal) {
      onAbort = () => runner.stop();
      signal.addEventListener("abort", onAbort, { once: true });
    }

    runner.run();
    return runner;
  }

  function state(initialValue) {
    let value = initialValue;
    const subscribers = new Set();

    const api = {
      get() {
        if (activeEffect && !activeEffect._stopped) {
          const subscriber = activeEffect;
          if (!subscribers.has(subscriber)) {
            subscribers.add(subscriber);
            subscriber._registerCleanup(() => {
              subscribers.delete(subscriber);
            });
          }
        }
        return value;
      },
      peek() {
        return value;
      },
      set(nextValue) {
        const resolved = typeof nextValue === "function" ? nextValue(value) : nextValue;
        if (Object.is(resolved, value)) return value;
        value = resolved;
        if (subscribers.size > 0) {
          const snapshot = [...subscribers];
          for (const subscriber of snapshot) {
            subscriber.schedule();
          }
          flush();
        }
        return value;
      },
      update(updater) {
        if (typeof updater !== "function") {
          throw new TypeError("CracktroReactive.state.update: expected an updater function");
        }
        return api.set(updater);
      },
      subscribe(listener) {
        if (typeof listener !== "function") {
          throw new TypeError("CracktroReactive.state.subscribe: expected a listener function");
        }
        const runner = effect(() => {
          listener(api.get());
        });
        return () => runner.stop();
      },
    };
    return api;
  }

  function derived(compute, options = {}) {
    if (typeof compute !== "function") {
      throw new TypeError("CracktroReactive.derived: expected a compute function");
    }
    const inner = state(undefined);
    const runner = effect(() => {
      inner.set(compute());
    }, { computed: true, signal: options.signal });

    return {
      get() {
        return inner.get();
      },
      peek() {
        return inner.peek();
      },
      subscribe(listener) {
        return inner.subscribe(listener);
      },
      dispose() {
        runner.stop();
      },
    };
  }

  const appliedProps = new WeakMap();
  const boundEvents = new WeakMap();
  const slotTargets = new WeakMap();
  const injectedStyles = new WeakMap();

  function resolveDoc(doc) {
    const resolved = doc || globalThis.document;
    if (!resolved) throw new Error("CracktroReactive: no document is available");
    return resolved;
  }

  function invokeRef(ref, el) {
    if (!ref) return;
    if (typeof ref === "function") ref(el);
    else if (typeof ref === "object") ref.current = el;
  }

  function normalizeClass(value) {
    if (!value && value !== 0) return "";
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value.map(normalizeClass).filter(Boolean).join(" ");
    if (typeof value === "object") {
      const names = [];
      for (const [k, on] of Object.entries(value)) {
        if (on) names.push(k);
      }
      return names.join(" ");
    }
    return String(value);
  }

  function normalizeEventSpec(spec) {
    if (typeof spec === "function") {
      return { handler: spec, options: undefined, optionsKey: "" };
    }
    if (spec && typeof spec === "object" && typeof spec.handleEvent === "function") {
      const capture = Boolean(spec.capture);
      const passive = Boolean(spec.passive);
      const once = Boolean(spec.once);
      return {
        handler: event => spec.handleEvent(event),
        options: { capture, passive, once },
        optionsKey: `${capture ? "c" : ""}${passive ? "p" : ""}${once ? "o" : ""}`,
      };
    }
    return null;
  }

  function syncEvents(el, nextEvents) {
    let active = boundEvents.get(el);
    if (!active) {
      if (!nextEvents || nextEvents.size === 0) return;
      active = new Map();
      boundEvents.set(el, active);
    }
    for (const [type, entry] of [...active.entries()]) {
      const nextSpec = nextEvents?.get(type);
      if (!nextSpec || nextSpec.optionsKey !== entry.optionsKey) {
        el.removeEventListener(type, entry.wrapper, entry.options);
        active.delete(type);
      }
    }
    if (!nextEvents) return;
    for (const [type, nextSpec] of nextEvents.entries()) {
      const existing = active.get(type);
      if (existing) {
        existing.current = nextSpec.handler;
      } else {
        const entry = {
          current: nextSpec.handler,
          options: nextSpec.options,
          optionsKey: nextSpec.optionsKey,
          wrapper: null,
        };
        entry.wrapper = event => entry.current.call(el, event);
        el.addEventListener(type, entry.wrapper, entry.options);
        active.set(type, entry);
      }
    }
  }

  function setStyleEntry(el, name, value) {
    if (name.startsWith("--") || name.includes("-")) {
      el.style.setProperty(name, value);
    } else {
      el.style[name] = value;
    }
  }

  function clearStyleEntry(el, name) {
    if (name.startsWith("--") || name.includes("-")) {
      if (typeof el.style.removeProperty === "function") el.style.removeProperty(name);
      else el.style.setProperty(name, "");
    } else {
      el.style[name] = "";
    }
  }

  function toDatasetAttr(key) {
    return `data-${String(key).replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`)}`;
  }

  function appendChildren(parent, children, doc, isSvg = false) {
    const flat = children.flat(Infinity);
    const localName = parent.localName || String(parent.nodeName || "").toLowerCase();
    const checkSvgMarkup = isSvg && !SVG_TEXT_TAGS.has(localName);
    for (const child of flat) {
      if (child == null || typeof child === "boolean") continue;
      if (typeof child === "string" || typeof child === "number") {
        const text = String(child);
        if (checkSvgMarkup && typeof child === "string" && /<[a-z][\w:-]*[\s/>]/i.test(text)) {
          throw new TypeError(`Pass SVG DOM children built with svg()/s() instead of markup strings: ${text.slice(0, 60)}`);
        }
        parent.appendChild(doc.createTextNode(text));
      } else {
        parent.appendChild(child);
      }
    }
  }

  function applyProps(el, rawProps, isSvg, transformClass) {
    const events = new Map();
    const props = {};
    const styleEntries = new Map();
    let isStyleString = false;
    let ref = null;
    let deferredValue;
    let hasDeferredValue = false;
    const localName = el.localName || String(el.nodeName || "").toLowerCase();

    if (rawProps) {
      for (const [k, v] of Object.entries(rawProps)) {
        if (k === "innerHTML" || k === "outerHTML") {
          if (v !== "") throw new TypeError(`Pass DOM children instead of ${k}`);
          if (k === "innerHTML") el.replaceChildren();
          else el.remove();
          continue;
        }
        if (k === "key") {
          if (v != null && v !== false) el.setAttribute("data-key", String(v));
          continue;
        }
        if (k === "ref") {
          ref = v || null;
          continue;
        }
        if (k.length > 2 && k.startsWith("on") && /^on[a-zA-Z]/.test(k)) {
          const spec = normalizeEventSpec(v);
          if (spec) events.set(k.slice(2).toLowerCase(), spec);
          continue;
        }
        if (k === "class" || k === "className") {
          let cls = normalizeClass(v);
          if (cls && transformClass) cls = transformClass(cls);
          if (cls) {
            if (!isSvg && "className" in el) el.className = cls;
            el.setAttribute("class", cls);
          }
          continue;
        }
        if (k === "style") {
          if (typeof v === "string") {
            isStyleString = true;
            if (v) el.setAttribute("style", v);
          } else if (v && typeof v === "object") {
            for (const [sp, sv] of Object.entries(v)) {
              if (sv != null && sv !== false) styleEntries.set(sp, String(sv));
            }
          }
          continue;
        }
        if (k.startsWith("--")) {
          if (v != null && v !== false) styleEntries.set(k, String(v));
          continue;
        }
        if (k === "dataset") {
          if (v && typeof v === "object") {
            for (const [dk, dv] of Object.entries(v)) {
              if (dv != null && dv !== false) {
                el.setAttribute(toDatasetAttr(dk), dv === true ? "" : String(dv));
              }
            }
          }
          continue;
        }
        if (k === "textContent") {
          props.textContent = v == null ? "" : String(v);
          el.textContent = props.textContent;
          continue;
        }
        if (!isSvg && k === "value" && LIVE_VALUE_TAGS.has(localName)) {
          const strVal = v == null ? "" : String(v);
          props.value = strVal;
          deferredValue = strVal;
          hasDeferredValue = true;
          continue;
        }
        if (!isSvg && BOOLEAN_ONLY_PROPS.has(k)) {
          const boolVal = Boolean(v);
          props[k] = boolVal;
          el[k] = boolVal;
          continue;
        }
        if (!isSvg && BOOLEAN_ATTR_PROPS.has(k)) {
          const attrName = /** @type {string} */ (BOOLEAN_ATTR_PROPS.get(k));
          const propName = k === "readonly" ? "readOnly" : k;
          const boolVal = Boolean(v);
          props[propName] = boolVal;
          el[propName] = boolVal;
          if (boolVal) el.setAttribute(attrName, "");
          else el.removeAttribute(attrName);
          continue;
        }
        if (!isSvg && DIRECT_PROPS.has(k)) {
          if (v != null) {
            props[k] = v;
            el[k] = v;
          }
          continue;
        }
        if (v == null || v === false) continue;
        el.setAttribute(k, v === true ? "" : String(v));
      }
    }

    for (const [sp, sv] of styleEntries.entries()) {
      setStyleEntry(el, sp, sv);
    }
    if (events.size > 0) {
      syncEvents(el, events);
    }

    const meta = { events, props, styleEntries, isStyleString, ref };
    appliedProps.set(el, meta);
    return { meta, hasDeferredValue, deferredValue };
  }

  function syncDomProperties(current, desired) {
    const prevMeta = appliedProps.get(current);
    const nextMeta = appliedProps.get(desired);
    if (!prevMeta && !nextMeta) return;

    syncEvents(current, nextMeta?.events);

    const prevStyle = prevMeta?.styleEntries;
    const nextStyle = nextMeta?.styleEntries;
    if (!nextMeta?.isStyleString && (prevStyle?.size || nextStyle?.size)) {
      if (prevStyle) {
        for (const key of prevStyle.keys()) {
          if (!nextStyle || !nextStyle.has(key)) clearStyleEntry(current, key);
        }
      }
      if (nextStyle) {
        for (const [key, val] of nextStyle.entries()) {
          if (prevStyle?.get(key) !== val) setStyleEntry(current, key, val);
        }
      }
    }

    const prevProps = prevMeta?.props || {};
    const nextProps = nextMeta?.props || {};
    const allPropKeys = new Set([...Object.keys(prevProps), ...Object.keys(nextProps)]);
    const localName = current.localName || String(current.nodeName || "").toLowerCase();

    for (const key of allPropKeys) {
      const hasNext = Object.prototype.hasOwnProperty.call(nextProps, key);
      if (key === "value" && LIVE_VALUE_TAGS.has(localName)) {
        // <select>.value is synced both here and after children reconcile in case new <option>s arrive.
        const val = hasNext ? nextProps.value : "";
        if (current.value !== val) current.value = val;
        continue;
      }
      if (BOOLEAN_ONLY_PROPS.has(key) || BOOLEAN_ATTR_PROPS.has(key)) {
        const boolVal = hasNext ? Boolean(nextProps[key]) : false;
        if (current[key] !== boolVal) current[key] = boolVal;
        continue;
      }
      if (key === "textContent") {
        if (hasNext && current.textContent !== nextProps.textContent) {
          current.textContent = nextProps.textContent;
        }
        continue;
      }
      if (hasNext) {
        if (current[key] !== nextProps[key]) current[key] = nextProps[key];
      }
    }

    if (nextMeta?.ref) {
      invokeRef(nextMeta.ref, current);
    }

    if (nextMeta) {
      appliedProps.set(current, {
        events: nextMeta.events,
        props: { ...nextProps },
        styleEntries: new Map(nextMeta.styleEntries),
        isStyleString: nextMeta.isStyleString,
        ref: nextMeta.ref,
      });
    } else {
      appliedProps.delete(current);
    }
  }

  function createDomBuilder(options = {}) {
    const { doc: defaultDoc, transformClass = null, markElement = null } = options;

    function buildElement(tag, props, children, forceSvg) {
      const doc = resolveDoc(defaultDoc);
      const isSvg = forceSvg || SVG_TAGS.has(tag);
      let el = isSvg ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
      if (markElement) el = markElement(el);
      const { meta, hasDeferredValue, deferredValue } = applyProps(el, props, isSvg, transformClass);
      if (children.length > 0) {
        appendChildren(el, children, doc, isSvg);
      }
      if (hasDeferredValue) {
        el.value = deferredValue;
      }
      if (meta.ref) {
        invokeRef(meta.ref, el);
      }
      return el;
    }

    const hBuilder = (tag, props = {}, ...children) => buildElement(tag, props, children, false);
    const svgBuilder = (tag, props = {}, ...children) => buildElement(tag, props, children, true);
    const fragmentBuilder = (...children) => {
      const doc = resolveDoc(defaultDoc);
      const frag = doc.createDocumentFragment();
      appendChildren(frag, children, doc, false);
      return frag;
    };
    const spanBuilder = (props = {}, ...children) => buildElement("span", props, children, false);
    const buttonBuilder = (props = {}, ...children) => buildElement("button", { type: "button", ...props }, children, false);
    const slotBuilder = liveNode => {
      if (!liveNode || typeof liveNode !== "object" || typeof liveNode.nodeType !== "number") {
        throw new TypeError("CracktroReactive.slot: expected a DOM Node");
      }
      const doc = resolveDoc(liveNode.ownerDocument || defaultDoc);
      const marker = doc.createComment("cr-slot");
      slotTargets.set(marker, liveNode);
      return marker;
    };

    return {
      h: hBuilder,
      svg: svgBuilder,
      fragment: fragmentBuilder,
      span: spanBuilder,
      button: buttonBuilder,
      slot: slotBuilder,
    };
  }

  const defaultBuilders = createDomBuilder();

  function keyed(items, renderItem, keyFn = (item, index) => item?.id ?? index) {
    if (items == null) return [];
    const list = Array.isArray(items) ? items : Array.from(items);
    const out = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      const key = keyFn(item, i);
      const node = renderItem(item, i);
      if (node && node.nodeType === ELEMENT_NODE && key != null && !node.hasAttribute("data-key")) {
        node.setAttribute("data-key", String(key));
      }
      if (node != null && typeof node !== "boolean") {
        out.push(node);
      }
    }
    return out;
  }

  function injectStyleOnce(id, cssText, target) {
    if (typeof id !== "string" || !id) {
      throw new TypeError("CracktroReactive.injectStyleOnce: expected a nonempty style id");
    }
    const doc = resolveDoc(target?.ownerDocument);
    const host = target || doc.head || doc.documentElement;
    let seen = injectedStyles.get(host);
    if (!seen) {
      seen = new Map();
      injectedStyles.set(host, seen);
    }
    const existing = seen.get(id);
    if (existing?.isConnected) return existing;
    if (typeof host.querySelector === "function") {
      const escapedId = globalThis.CSS?.escape ? globalThis.CSS.escape(id) : id;
      const found = host.querySelector(`style[data-reactive-style="${escapedId}"]`);
      if (found) {
        seen.set(id, found);
        return found;
      }
    }
    const styleEl = doc.createElement("style");
    styleEl.setAttribute("data-reactive-style", id);
    styleEl.textContent = cssText;
    host.appendChild(styleEl);
    seen.set(id, styleEl);
    return styleEl;
  }

  function getNodeKey(node) {
    if (!node || node.nodeType !== ELEMENT_NODE) return null;
    const dataKey = typeof node.getAttribute === "function" ? node.getAttribute("data-key") : null;
    if (dataKey) return dataKey;
    if (node.id) return `#${node.id}`;
    return null;
  }

  function getNodeTypeKey(node) {
    if (node.nodeType === ELEMENT_NODE) {
      return `${node.namespaceURI || ""}:${node.localName || node.tagName}`;
    }
    if (node.nodeType === TEXT_NODE) return "#text";
    if (node.nodeType === COMMENT_NODE) return "#comment";
    return String(node.nodeType);
  }

  function canSyncNodes(a, b) {
    if (!a || !b || a.nodeType !== b.nodeType) return false;
    if (a.nodeType !== ELEMENT_NODE) return true;
    const aTag = a.localName || a.tagName;
    const bTag = b.localName || b.tagName;
    if (aTag !== bTag || (a.namespaceURI || "") !== (b.namespaceURI || "")) return false;
    return getNodeKey(a) === getNodeKey(b);
  }

  function reconcileAttributes(current, desired) {
    const nextMeta = appliedProps.get(desired);
    const skipStyleAttr = Boolean(nextMeta && !nextMeta.isStyleString && nextMeta.styleEntries.size > 0);
    const prevMeta = appliedProps.get(current);
    const hadManagedStyle = Boolean(prevMeta && !prevMeta.isStyleString && prevMeta.styleEntries.size > 0);

    const currentAttrs = current.attributes ? Array.from(current.attributes) : [];
    for (const attr of currentAttrs) {
      const name = attr.name;
      if (name === "style" && (skipStyleAttr || hadManagedStyle)) continue;
      const localTag = (current.localName || "").toLowerCase();
      if (name === "open" && (localTag === "dialog" || localTag === "details") && !(nextMeta && "open" in nextMeta.props)) {
        continue;
      }
      if (attr.namespaceURI) {
        if (!desired.hasAttributeNS(attr.namespaceURI, attr.localName)) {
          current.removeAttributeNS(attr.namespaceURI, attr.localName);
        }
      } else if (!desired.hasAttribute(name)) {
        current.removeAttribute(name);
      }
    }

    const desiredAttrs = desired.attributes ? Array.from(desired.attributes) : [];
    for (const attr of desiredAttrs) {
      const name = attr.name;
      if (name === "style" && skipStyleAttr) continue;
      if (attr.namespaceURI) {
        if (current.getAttributeNS(attr.namespaceURI, attr.localName) !== attr.value) {
          current.setAttributeNS(attr.namespaceURI, name, attr.value);
        }
      } else if (current.getAttribute(name) !== attr.value) {
        current.setAttribute(name, attr.value);
      }
    }

    if (!desired.namespaceURI || desired.namespaceURI !== SVG_NS) {
      const desiredClass = desired.getAttribute("class") || "";
      if ("className" in current && current.className !== desiredClass) {
        current.className = desiredClass;
      }
    }
  }

  function buildNodeIndex(parent, reservedSlots) {
    const byKey = new Map();
    const byType = new Map();
    for (let node = parent.firstChild; node; node = node.nextSibling) {
      if (reservedSlots && reservedSlots.has(node)) continue;
      const key = getNodeKey(node);
      if (key !== null) {
        if (!byKey.has(key)) byKey.set(key, node);
      } else {
        const typeKey = getNodeTypeKey(node);
        let bucket = byType.get(typeKey);
        if (!bucket) {
          bucket = { items: [], head: 0 };
          byType.set(typeKey, bucket);
        }
        bucket.items.push(node);
      }
    }
    return { byKey, byType };
  }

  function takeByType(byType, typeKey, kept) {
    const bucket = byType.get(typeKey);
    if (!bucket) return null;
    while (bucket.head < bucket.items.length) {
      const candidate = bucket.items[bucket.head];
      bucket.head += 1;
      if (!kept.has(candidate)) return candidate;
    }
    return null;
  }

  function syncNode(current, desired) {
    if (current === desired) return;
    if (current.nodeType === TEXT_NODE || current.nodeType === COMMENT_NODE) {
      if (current.nodeValue !== desired.nodeValue) {
        current.nodeValue = desired.nodeValue;
      }
      return;
    }
    if (current.nodeType !== ELEMENT_NODE) return;
    reconcileAttributes(current, desired);
    syncDomProperties(current, desired);
    if (!current.hasAttribute("data-reactive-ignore")) {
      reconcileChildren(current, desired);
    }
    const localName = current.localName || String(current.nodeName || "").toLowerCase();
    if (localName === "select") {
      const nextMeta = appliedProps.get(current);
      if (nextMeta && Object.prototype.hasOwnProperty.call(nextMeta.props, "value")) {
        const val = nextMeta.props.value;
        if (current.value !== val) current.value = val;
      }
    }
  }

  function collectSlotTargets(node, out) {
    if (!node) return out;
    if (slotTargets.has(node)) {
      if (!out) out = new Set();
      out.add(slotTargets.get(node));
      return out;
    }
    if (node.nodeType === ELEMENT_NODE || node.nodeType === FRAGMENT_NODE) {
      for (let child = node.firstChild; child; child = child.nextSibling) {
        out = collectSlotTargets(child, out);
      }
    }
    return out;
  }

  function materializeSlots(node) {
    if (!node || (node.nodeType !== ELEMENT_NODE && node.nodeType !== FRAGMENT_NODE)) return;
    for (let child = node.firstChild; child; ) {
      const next = child.nextSibling;
      if (slotTargets.has(child)) {
        node.insertBefore(slotTargets.get(child), child);
        node.removeChild(child);
      } else if (child.nodeType === ELEMENT_NODE || child.nodeType === FRAGMENT_NODE) {
        materializeSlots(child);
      }
      child = next;
    }
  }

  function reconcileChildren(currentParent, desiredParent) {
    const rawDesired = Array.from(desiredParent.childNodes);
    /** @type {Set<any> | null} */
    let reservedSlots = null;
    const desiredNodes = [];
    for (const child of rawDesired) {
      if (child.nodeType === FRAGMENT_NODE) {
        for (const inner of Array.from(child.childNodes)) desiredNodes.push(inner);
      } else {
        desiredNodes.push(child);
      }
    }
    for (const child of desiredNodes) {
      reservedSlots = collectSlotTargets(child, reservedSlots);
    }

    const { byKey, byType } = buildNodeIndex(currentParent, reservedSlots);
    const kept = new Set();
    let cursor = currentParent.firstChild;

    for (const desired of desiredNodes) {
      if (slotTargets.has(desired)) {
        const liveNode = slotTargets.get(desired);
        kept.add(liveNode);
        if (liveNode !== cursor) {
          currentParent.insertBefore(liveNode, cursor);
        }
        cursor = liveNode.nextSibling;
        continue;
      }

      const desiredKey = getNodeKey(desired);
      let matched = null;
      if (desiredKey !== null) {
        const candidate = byKey.get(desiredKey);
        if (candidate && !kept.has(candidate) && canSyncNodes(candidate, desired)) {
          matched = candidate;
        }
      } else {
        const candidate = takeByType(byType, getNodeTypeKey(desired), kept);
        if (candidate && canSyncNodes(candidate, desired)) {
          matched = candidate;
        }
      }

      if (matched) {
        kept.add(matched);
        if (matched !== cursor) {
          currentParent.insertBefore(matched, cursor);
        }
        syncNode(matched, desired);
        cursor = matched.nextSibling;
      } else {
        kept.add(desired);
        currentParent.insertBefore(desired, cursor);
        materializeSlots(desired);
        cursor = desired.nextSibling;
      }
    }

    while (cursor) {
      const next = cursor.nextSibling;
      if (!kept.has(cursor)) {
        currentParent.removeChild(cursor);
      }
      cursor = next;
    }
  }

  function render(root, update, options = {}) {
    if (!root || typeof root !== "object") {
      throw new TypeError("CracktroReactive.render: expected a target DOM container");
    }
    if (typeof update !== "function") {
      throw new TypeError("CracktroReactive.render: expected an update function");
    }
    const doc = resolveDoc(root.ownerDocument);
    const scratchHost = doc.createElement("div");
    const scratchRoot = typeof scratchHost.attachShadow === "function"
      ? scratchHost.attachShadow({ mode: "closed" })
      : scratchHost;
    debug("mount render on <%s>", root.localName || root.nodeName || "node");
    return effect(() => {
      const nextTree = update();
      scratchRoot.replaceChildren();
      appendChildren(scratchRoot, [nextTree], doc, false);
      reconcileChildren(root, scratchRoot);
      scratchRoot.replaceChildren();
    }, { signal: options.signal });
  }

  function createScope(options = {}) {
    const controller = new AbortController();
    const parentSignal = options.signal;
    let onParentAbort = null;
    if (parentSignal) {
      if (parentSignal.aborted) {
        controller.abort(parentSignal.reason);
      } else {
        onParentAbort = () => controller.abort(parentSignal.reason);
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
      }
    }
    const { signal } = controller;
    return {
      signal,
      effect: (fn, opts = {}) => effect(fn, { ...opts, signal }),
      derived: (compute, opts = {}) => derived(compute, { ...opts, signal }),
      render: (root, update, opts = {}) => render(root, update, { ...opts, signal }),
      dispose() {
        if (parentSignal && onParentAbort) {
          parentSignal.removeEventListener("abort", onParentAbort);
          onParentAbort = null;
        }
        if (!signal.aborted) controller.abort();
      },
    };
  }

  return Object.freeze({
    state,
    derived,
    effect,
    batch,
    untracked,
    onCleanup,
    render,
    reconcileChildren,
    syncDomProperties,
    createDomBuilder,
    createScope,
    keyed,
    injectStyleOnce,
    h: defaultBuilders.h,
    svg: defaultBuilders.svg,
    fragment: defaultBuilders.fragment,
    span: defaultBuilders.span,
    button: defaultBuilders.button,
    slot: defaultBuilders.slot,
  });
}

const runtime = (globalThis[REACTIVE_KERNEL_KEY] ??= createReactiveRuntime());
globalThis.CracktroReactive = runtime;

export const {
  state,
  derived,
  effect,
  batch,
  untracked,
  onCleanup,
  render,
  reconcileChildren,
  syncDomProperties,
  createDomBuilder,
  createScope,
  keyed,
  injectStyleOnce,
  h,
  svg,
  fragment,
  span,
  button,
  slot,
} = runtime;

export default runtime;
