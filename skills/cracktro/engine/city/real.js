// The browser side of the city's "for real" mode (see city.md, For real mode, and city/real.mjs). serve.mjs
// --city-read or --city-write prints a preview URL with #city=<token>; this reads the token once when the bundle loads
// (before the deck rewrites the hash), keeps it in sessionStorage and drops it from the address bar. live() then
// polls the serve process for the repository's real state and sends write actions to it; the serve process runs gh.
"use strict";

const PREFIX = "/.cracktro/city/api/";
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;
const KEY = "cracktro.city.real", OK = "cracktro.city.real.ok";
const ACTIONS = ["issue.create", "issue.edit", "workflow.dispatch", "pull.merge"];
const root = globalThis;

const storage = () => { try { return root.sessionStorage || null; } catch { return null; } };
/** Reads #city=<token> from the address, stores it for this tab and removes it from the address bar and history. */
function readToken(loc = root.location, hist = root.history, store = storage()) {
  if (loc?.hash) {
    const parts = loc.hash.slice(1).split("&"), i = parts.findIndex(p => p.startsWith("city="));
    if (i >= 0) {
      let value = "";
      try { value = decodeURIComponent(parts[i].slice(5)); } catch {}
      parts.splice(i, 1);
      try { if (TOKEN.test(value)) store?.setItem(KEY, value); } catch {}
      const rest = parts.filter(Boolean).join("&");
      hist?.replaceState?.(hist.state, "", loc.pathname + loc.search + (rest ? `#${rest}` : ""));
    }
  }
  try { const saved = store?.getItem(KEY); return saved && TOKEN.test(saved) ? saved : null; } catch { return null; }
}
let token = root.document && root.location ? readToken() : null;

/**
 * Connects to the serve process's for-real city. options: { token (default: the page's #city= token), fetch,
 * interval (ms between polls, default 5000), timer (setTimeout and clearTimeout), base (default: this page's origin) }.
 * Returns null without a token. The client: { mode ("read" or "write"), repo, url, data, updated, error, version,
 * ready (a promise of the client once the first state or error arrived), labels, on(fn) (fn(client) on every new state; returns an unsubscribe), start(), stop(),
 * refresh(), act(action), confirmed, confirm() }. act() posts a write action ({ type: issue.create, issue.edit,
 * workflow.dispatch or pull.merge, ... }) and resolves { id, url, changed } once the city shows the result; it
 * rejects in read mode. confirmed says whether the player already accepted, in this tab, that writes change GitHub.
 */
function live(options = {}) {
  const secret = options.token ?? (token ??= root.document && root.location ? readToken() : null);
  if (!secret || !TOKEN.test(secret)) return null;
  const get = options.fetch ?? (typeof root.fetch === "function" ? root.fetch.bind(root) : null);
  if (!get) return null;
  const timer = options.timer ?? root, interval = Math.max(1000, Number(options.interval) || 5000);
  const base = options.base ?? root.location?.origin ?? "";
  const listeners = new Set();
  let state = { mode: "read", repo: "", url: "", version: -1, updated: "", error: "", labels: [], data: null }, handle = 0, running = false, pending = null, accepted = false;
  try { accepted = storage()?.getItem(OK) === "1"; } catch {}

  const call = async (path, init = {}) => {
    const res = await get(`${base}${PREFIX}${path}`, { ...init, cache: "no-store", credentials: "same-origin",
      headers: { ...(init.headers || {}), Authorization: `Bearer ${secret}` } });
    let body = null;
    try { body = await res.json(); } catch {}
    if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
    return body;
  };
  const emit = () => { for (const fn of [...listeners]) { try { fn(client); } catch (e) { root.console?.error?.(e); } } };
  const apply = next => {
    if (!next || typeof next !== "object") return;
    const changed = next.version !== state.version || next.error !== state.error || next.updated !== state.updated;
    state = { ...state, ...next, data: next.data ?? state.data };
    if (changed) emit();
  };
  function refresh() {
    return (pending ||= call("state").then(apply, e => { state = { ...state, error: e.message }; emit(); }).then(() => client).finally(() => { pending = null; }));
  }
  const schedule = () => { timer.clearTimeout(handle); if (running) handle = timer.setTimeout(() => refresh().finally(schedule), interval); };
  let resolveReady;
  const ready = new Promise(resolve => { resolveReady = resolve; });
  const unreadyOn = fn => { listeners.add(fn); return () => listeners.delete(fn); };
  const off = unreadyOn(() => { off(); resolveReady(client); });

  const client = {
    get mode() { return state.mode; },
    get repo() { return state.repo; },
    get url() { return state.url; },
    get data() { return state.data; },
    get updated() { return state.updated; },
    get error() { return state.error; },
    /** The repository's labels, [{ name, color }], which the permit offers. */
    get labels() { return state.labels || []; },
    get version() { return state.version; },
    get interval() { return interval; },
    ready,
    on: unreadyOn,
    start() { if (running) return client; running = true; refresh().finally(schedule); return client; },
    stop() { running = false; timer.clearTimeout(handle); handle = 0; return client; },
    refresh,
    /** Whether the player accepted, in this tab, that write actions change the real repository. */
    get confirmed() { return accepted; },
    confirm() { accepted = true; try { storage()?.setItem(OK, "1"); } catch {} return client; },
    async act(action) {
      if (state.mode !== "write") throw new Error("This city is read-only: restart serve with --city-write to change GitHub.");
      if (!action || !ACTIONS.includes(action.type)) throw new Error(`action type must be one of ${ACTIONS.join(", ")}`);
      const out = await call("action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action) });
      apply(out.state);
      return { id: out.id || "", url: out.url || "", changed: !!out.changed };
    },
  };
  return client;
}

module.exports = { live, readToken, PREFIX, ACTIONS };
