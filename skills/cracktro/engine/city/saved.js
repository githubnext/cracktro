// Saved repositories for the city's repo picker (see city.md, Repo picker): one IndexedDB database per repository,
// named "<owner>/<name>/cracktro-city", with one object store of JSON values by key. The picker keeps a synthetic
// city's state under "state" and a public repository's last snapshot under "github". openSaved() resolves null when
// the browser has no IndexedDB (private windows, Node), so callers fall back to an unsaved city.
"use strict";

const SUFFIX = "cracktro-city", STORE = "city", VERSION = 1;
const root = globalThis;

/** The IndexedDB database name for a repository: "<repo>/cracktro-city". */
const dbName = repo => {
  const name = String(repo ?? "").trim();
  if (!name || name.length > 200) throw new Error("a saved city needs a repository name");
  return `${name}/${SUFFIX}`;
};

const done = request => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("IndexedDB request failed"));
});

/**
 * Opens the repository's saved city: resolves { name, get(key), put(key, value), delete(key), clear(), close() } (all
 * async; values are cloned as JSON), or null without IndexedDB. options.indexedDB replaces the browser's factory.
 */
async function openSaved(repo, options = {}) {
  const name = dbName(repo), factory = options.indexedDB ?? root.indexedDB;
  if (!factory || typeof factory.open !== "function") return null;
  let db;
  try {
    const request = factory.open(name, VERSION);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    db = await done(request);
  } catch {
    return null;
  }
  const run = (mode, act) => {
    const tx = db.transaction(STORE, mode);
    const committed = mode === "readonly" ? null : new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction failed"));
    });
    const result = done(act(tx.objectStore(STORE)));
    return committed ? Promise.all([result, committed]).then(([value]) => value) : result;
  };
  return {
    name,
    get: key => run("readonly", s => s.get(String(key))).then(v => (v === undefined ? null : v)),
    put: (key, value) => run("readwrite", s => s.put(JSON.parse(JSON.stringify(value)), String(key))).then(() => undefined),
    delete: key => run("readwrite", s => s.delete(String(key))).then(() => undefined),
    clear: () => run("readwrite", s => s.clear()).then(() => undefined),
    close: () => db.close(),
  };
}

module.exports = { openSaved, dbName };
