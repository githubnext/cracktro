// Minimal DOM for rendering modules in Node tests. Modules build nodes (createElement, createElementNS,
// createTextNode, createDocumentFragment, appendChild); markup(node) serialises a tree for assertions. Like the
// rendering rule it enforces, the only innerHTML operation supported is clearing an element with "".
const text = (/** @type {string} */ s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (/** @type {string} */ s) => text(s).replace(/"/g, "&quot;");
const VOID = new Set(["br", "hr", "img", "input", "meta", "link"]);

class FakeText {
  constructor(/** @type {any} */ doc, /** @type {string} */ data) { this.ownerDocument = doc; this.data = data; this.nodeType = 3; }
}

class FakeElement {
  constructor(/** @type {any} */ doc, /** @type {string} */ tag) {
    this.ownerDocument = doc;
    this.tagName = tag;
    this.nodeType = tag === "#fragment" ? 11 : 1;
    /** @type {Map<string, string>} */ this.attributes = new Map();
    /** @type {any[]} */ this.childNodes = [];
  }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(/** @type {string} */ k, /** @type {any} */ v) { this.attributes.set(k, String(v)); }
  getAttribute(/** @type {string} */ k) { return this.attributes.get(k) ?? null; }
  appendChild(/** @type {any} */ node) { return this.insertBefore(node, null); }
  insertBefore(/** @type {any} */ node, /** @type {any} */ ref) {
    const add = node.nodeType === 11 ? node.childNodes.splice(0) : [node];
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, ...add);
    return node;
  }
  append(/** @type {any[]} */ ...nodes) { for (const x of nodes) this.appendChild(typeof x === "string" ? new FakeText(this.ownerDocument, x) : x); }
  replaceChildren(/** @type {any[]} */ ...nodes) { this.childNodes = []; this.append(...nodes); }
}
Object.defineProperty(FakeElement.prototype, "innerHTML", {
  set(/** @type {any} */ v) {
    if (v !== "") throw new Error(`markup assignment is not allowed (only "" to clear): ${String(v).slice(0, 60)}`);
    this.childNodes = [];
  },
});

/** Serialises a fake node's children (or a text node) back to markup, keeping attribute insertion order. */
export function markup(/** @type {any} */ node) {
  return node.childNodes.map((/** @type {any} */ x) => outer(x)).join("");
}
function outer(/** @type {any} */ x) {
  if (x.nodeType === 3) return text(x.data);
  const a = [...x.attributes].map(([k, v]) => ` ${k}="${attr(v)}"`).join("");
  return VOID.has(x.tagName) ? `<${x.tagName}${a}>` : `<${x.tagName}${a}>${markup(x)}</${x.tagName}>`;
}

/** A detached element whose ownerDocument can create elements, text nodes and fragments. */
export function fakeElement(tag = "div") {
  const doc = {
    createElement: (/** @type {string} */ t) => new FakeElement(doc, t),
    createElementNS: (/** @type {string} */ _ns, /** @type {string} */ t) => new FakeElement(doc, t),
    createTextNode: (/** @type {string} */ s) => new FakeText(doc, s),
    createDocumentFragment: () => new FakeElement(doc, "#fragment"),
  };
  return doc.createElement(tag);
}
