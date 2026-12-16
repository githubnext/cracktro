// CracktroRoom: the deck side of the live room (serve.mjs --room, see room.md). Opened from the presenter URL
// (#room=<token>), the deck keeps the token in sessionStorage (a presenter window opened from it inherits it), streams
// the room state from the loopback preview server and shows a presence pill (joined count) top right, in every
// slide mode (presenter, audience, tour, kiosk, lobby) but not in embeds, recordings, print or the reading view.
// Clicking the pill opens the join dialog: the QR code phones scan, the join URL and the 6-character code, the joined
// count and the GitHub handles and avatars of recent arrivals. A linked presenter or audience window opens and closes the same dialog. A window on the
// loopback preview without the token still shows the pill and count ("locked"); its dialog explains how to get the
// presenter link. Elsewhere (Pages, PDF) nothing is shown and state() stays null. Handles are participant input:
// they only ever reach the DOM as text, and avatars load only from avatars.githubusercontent.com or, for the anonymous
// names mona and ducky, from this engine's assets/avatars. pipe(channel, handlers) relays opaque frames between this
// window and participants over the same presenter stream (see "Pipe" in room.md); a game server uses it to reach phones.
// The audience window reports each slide change (op "slide") so phones follow the talk, activity(config) shows a live
// quiz, vote or leaderboard on phones (see "Activities"), and the presenter window alone gets the operator toolbar
// for the current activity's commands; the projected audience window and phones never show it.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroRoom = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  const API = "/.cracktro/room/api/";
  const TOKEN_KEY = "cracktro.room.host";
  const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;
  const RECENT = 24;
  const LOCKED_POLL_MS = 3000;
  const PIPE = /^[a-z][a-z0-9_.-]{0,31}$/;
  const PIPE_BATCH = 960 * 1024; // UTF-8 bytes of JSON per pipe POST, under the server's 1 MiB body limit
  const LOOPBACK = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;
  const SVG = "http://www.w3.org/2000/svg";
  const AVATARS = "https://avatars.githubusercontent.com/";
  const SELF_URL = (() => { try { return root.document?.currentScript?.src || ""; } catch { return ""; } })();
  const MASCOTS = ["mona", "ducky"];
  const doc = root.document;

  const CSS = `
.crr-pill { position: fixed; top: max(12px, env(safe-area-inset-top)); right: calc(24px + env(safe-area-inset-right, 0px)); z-index: 5;
  display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px 0 12px; border: 1px solid var(--ui-line, #3d444d);
  border-radius: 17px; background: var(--ui-bg, #151b23cc); color: #f0f6fc; font: 600 14px/1 var(--mono, ui-monospace, Menlo, monospace);
  cursor: pointer; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: border-color .2s; }
.crr-pill:hover { border-color: #4493f8; }
.crr-pill:focus-visible { outline: 2px solid #4493f8; outline-offset: 2px; }
.crr-pill svg { width: 12px; height: 12px; flex: none; }
.crr-pill circle { fill: #4493f8; stroke: #4493f8; stroke-width: 2; }
.crr-pill[data-status="offline"] circle, .crr-pill[data-status="connecting"] circle { fill: none; stroke: #9198a1; }
.crr-pill[data-status="offline"], .crr-pill[data-status="connecting"] { color: #9198a1; }
.crr-pill[data-status="locked"] circle { fill: none; }
body.presenter .crr-pill { top: 52px; right: calc(var(--pvw, 0px) + 18px); }
body:is(.touring, .tour-ret) .crr-pill { top: 56px; }
body.lobby .crr-pill { z-index: 31; }
body:is(.embed, .rec, .cracktro-reading) .crr-pill { display: none; }
@media print { .crr-pill { display: none !important; } }
.crr-join { width: min(1180px, calc(100vw - 48px)); max-width: none; max-height: calc(100vh - 48px); padding: 0; overflow: auto;
  border: 1px solid #3d444d; border-radius: 16px; background: #0d1117; color: #f0f6fc; font: 400 18px/1.4 var(--sans, system-ui, sans-serif); }
.crr-join::backdrop { background: #010409d9; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.crr-join-body { display: grid; grid-template-columns: auto minmax(280px, 1fr); gap: 48px; align-items: center; padding: 44px 48px 24px; }
.crr-qr { display: block; width: min(62vh, 50vw); height: auto; border-radius: 12px; background: #fff; }
.crr-qr rect { fill: #fff; }
.crr-qr path { fill: #000; }
.crr-join h2 { margin: 0 0 20px; font: 700 48px/1.1 var(--display, var(--sans, system-ui, sans-serif)); }
.crr-label { margin: 18px 0 4px; font: 600 15px/1.2 var(--mono, ui-monospace, Menlo, monospace); color: #9198a1; letter-spacing: .04em; text-transform: uppercase; }
.crr-url, .crr-code { margin: 0; font: 600 26px/1.3 var(--mono, ui-monospace, Menlo, monospace); overflow-wrap: anywhere; }
.crr-url { color: #4493f8; }
.crr-code { font-size: 44px; letter-spacing: .12em; }
.crr-paused { margin: 6px 0 0; color: #f0883e; font-size: 16px; }
.crr-hint { margin: 0; max-width: 46ch; color: #9198a1; }
.crr-join.crr-locked :is(.crr-qr, .crr-joinonly), .crr-join:not(.crr-locked) .crr-hint { display: none; }
.crr-join.crr-locked { width: min(680px, calc(100vw - 48px)); }
.crr-join.crr-locked .crr-join-body { grid-template-columns: 1fr; }
.crr-count { display: flex; align-items: baseline; gap: 12px; margin: 28px 0 0; }
.crr-count strong { font: 700 72px/1 var(--display, var(--sans, system-ui, sans-serif)); }
.crr-nicks { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.crr-nicks li { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border: 1px solid #3d444d; border-radius: 999px; background: #151b23; font-size: 17px; }
.crr-nicks li:has(img) { padding-left: 5px; }
.crr-nicks img { width: 24px; height: 24px; border-radius: 50%; background: #3d444d; }
.crr-nicks li.crr-more { border-style: dashed; color: #9198a1; }
.crr-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 12px; padding: 0 48px 32px; }
.crr-actions button { min-height: 40px; padding: 0 18px; border: 1px solid #3d444d; border-radius: 8px; background: #212830; color: #f0f6fc;
  font: 600 16px/1 var(--sans, system-ui, sans-serif); cursor: pointer; }
.crr-actions button:hover { border-color: #4493f8; }
.crr-actions button:focus-visible { outline: 2px solid #4493f8; outline-offset: 2px; }
.crr-actions .crr-primary { background: #1f6feb; border-color: #1f6feb; color: #fff; }
.crr-status { margin: 0 auto 0 0; align-self: center; color: #9198a1; font-size: 16px; }
.crr-dots { padding: 32px 48px 24px; --most: #79c0ff; --least: #ffb86b; }
.crr-join.crr-voting :is(.crr-join-body, .crr-rotate), .crr-join:not(.crr-voting) .crr-dots { display: none; }
.crr-dots .crr-actions { padding: 16px 0 0; justify-content: flex-start; }
.crr-dots textarea { display: block; width: 100%; box-sizing: border-box; margin-top: 12px; padding: 12px;
  border: 1px solid #9198a1; border-radius: 8px; font: inherit; color: inherit; background: transparent; resize: vertical; }
.crr-dots textarea:focus-visible { outline: 2px solid var(--most); outline-offset: 2px; }
.crr-dots [role="alert"]:empty { display: none; }
.crr-dots [role="alert"] { color: var(--least); }
.crr-dot-key { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 0 0 16px; font-weight: 600; }
.crr-dot-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 10px; }
.crr-dot-card { border: 1px solid #3d444d; padding: 10px 14px; border-radius: 10px; background: #151b23; overflow-wrap: anywhere; }
.crr-dot-card > b { display: block; margin-bottom: 4px; }
.crr-dot-card [role="img"] { display: flex; align-items: center; gap: 8px; font: 700 18px/1.3 var(--mono, monospace); }
.crr-dot-card strong { min-width: 6ch; }
.crr-dot-card small { font-size: 14px; letter-spacing: 2px; min-width: 0; }
.crr-most { color: var(--most); }
.crr-least { color: var(--least); }
:root[data-scheme="light"] .crr-dots { --most: #0550ae; --least: #953800; }
:root[data-scheme="light"] .crr-dot-card { background: #f6f8fa; border-color: #d1d9e0; }
@media (max-height: 640px) and (min-width: 761px) {
  .crr-join-body { gap: 32px; padding: 24px 32px 12px; }
  .crr-qr { width: min(50vw, calc(100vh - 170px)); }
  .crr-join h2 { margin-bottom: 8px; font-size: 34px; }
  .crr-label { margin-top: 10px; }
  .crr-count { margin-top: 14px; }
  .crr-count strong { font-size: 48px; }
  .crr-actions { padding: 0 32px 20px; }
}
@media (max-width: 760px) {
  .crr-join-body { grid-template-columns: 1fr; gap: 24px; padding: 28px 24px 16px; }
  .crr-qr { width: min(70vw, 52vh); margin: 0 auto; }
  .crr-join h2 { font-size: 34px; }
  .crr-actions { padding: 0 24px 24px; }
  .crr-dots { padding: 24px; }
}
:root[data-scheme="light"] .crr-pill { color: #1f2328; background: #ffffffe6; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-join { background: #ffffff; color: #1f2328; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-url { color: #0969da; }
:root[data-scheme="light"] .crr-paused { color: #bc4c00; }
:root[data-scheme="light"] .crr-nicks li { background: #f6f8fa; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-actions button { background: #f6f8fa; color: #1f2328; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-actions .crr-primary { background: #0969da; border-color: #0969da; color: #ffffff; }
@media (prefers-reduced-motion: reduce) { .crr-pill { transition: none; } }
.crr-ops { position: fixed; left: 18px; bottom: 76px; z-index: 6; display: none; flex-wrap: wrap; align-items: center; gap: 8px; max-width: calc(100vw - var(--pvw, 0px) - 48px);
  padding: 8px 10px; border: 1px solid var(--ui-line, #3d444d); border-radius: 12px; background: var(--ui-bg, #151b23ee); color: #f0f6fc;
  font: 600 14px/1 var(--mono, ui-monospace, Menlo, monospace); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
body.presenter .crr-ops.crr-on { display: flex; }
body:is(.embed, .rec, .cracktro-reading) .crr-ops { display: none !important; }
@media print { .crr-ops { display: none !important; } }
.crr-ops-status { padding: 0 6px; color: #9198a1; white-space: nowrap; }
.crr-ops-status b { color: #f0f6fc; }
.crr-ops button { min-height: 32px; padding: 0 12px; border: 1px solid #3d444d; border-radius: 8px; background: #212830; color: #f0f6fc; font: inherit; cursor: pointer; }
.crr-ops button:hover:not(:disabled) { border-color: #4493f8; }
.crr-ops button:focus-visible { outline: 2px solid #4493f8; outline-offset: 2px; }
.crr-ops button:disabled { opacity: .4; cursor: default; }
.crr-ops button.crr-go { background: #1f6feb; border-color: #1f6feb; }
.crr-ops button.crr-arm { background: #da3633; border-color: #da3633; }
:root[data-scheme="light"] .crr-ops { color: #1f2328; background: #ffffffee; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-ops button { background: #f6f8fa; color: #1f2328; border-color: #d1d9e0; }
:root[data-scheme="light"] .crr-ops button.crr-go { background: #0969da; border-color: #0969da; color: #fff; }
:root[data-scheme="light"] .crr-ops-status b { color: #1f2328; }
`;
  // Operator toolbar labels; a future activity's own commands fall back to their capitalized name.
  const LABELS = { start: "Start", pause: "Pause", resume: "Resume", lock: "Lock answers", reveal: "Reveal", leaderboard: "Leaderboard", reset: "Reset" };

  /** @type {Set<(state: any, status: string) => void>} */
  const listeners = new Set();
  let token = null,
    state = null,
    status = "off", // off (no room) | locked (room, no token) | connecting | live | offline | denied
    lockedCount = 0;

  // Read #room=<token> once, before the runtime rewrites the hash for slide links, then drop it from the address bar
  // and history so it never lands in a bookmark or a shared link.
  function readToken() {
    if (!doc || !root.location) return null;
    const parts = root.location.hash.slice(1).split("&");
    const i = parts.findIndex(p => p.startsWith("room="));
    if (i >= 0) {
      let value = "";
      try {
        value = decodeURIComponent(parts[i].slice(5));
      } catch {}
      parts.splice(i, 1);
      try {
        if (TOKEN.test(value)) root.sessionStorage.setItem(TOKEN_KEY, value);
      } catch {}
      const rest = parts.filter(Boolean).join("&");
      root.history?.replaceState(root.history.state, "", root.location.pathname + root.location.search + (rest ? `#${rest}` : ""));
    }
    try {
      const saved = root.sessionStorage.getItem(TOKEN_KEY);
      return saved && TOKEN.test(saved) ? saved : null;
    } catch {
      return null;
    }
  }

  function emit() {
    for (const fn of listeners) {
      try {
        fn(state, status);
      } catch (error) {
        root.console?.error(error);
      }
    }
    render();
  }
  function accept(next) {
    if (!next || typeof next !== "object") return;
    if (state && typeof next.version === "number" && next.version < state.version) return;
    state = next;
  }
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  const auth = () => ({ authorization: `Bearer ${token}` });

  // The preview serves the shared room transport; older previews only support SSE.
  let post;
  function request(op, data) {
    const body = JSON.stringify(data);
    return post ? post(op, body) : fetch(`${API}${op}`, {
      method: "POST", cache: "no-store", headers: { ...auth(), "content-type": "application/json" }, body,
    });
  }
  // The stream carries the pipe channels this window owns (?pipe=a,b); changing them reopens it at once.
  async function connect() {
    const transport = await import("/.cracktro/room/api/transport.js").then(m => m.default, () => null);
    let delay = 1000, busy = 0, restart = false;
    while (token) {
      if (!restart) {
        status = state ? "offline" : "connecting";
        emit();
      }
      restart = false;
      const mine = (stream = new AbortController()), chans = [...pipes.keys()];
      try {
        const url = `${API}events${chans.length ? `?pipe=${chans.join(",")}` : ""}`;
        const res = transport ? await transport(url, token, mine.signal)
          : await fetch(url, { headers: auth(), cache: "no-store", signal: mine.signal });
        if (mine.signal.aborted) continue;
        if (res.status === 401) {
          deny();
          return;
        }
        if (res.status === 409 && chans.length) {
          // A channel this window owned stays held by its previous stream until the server notices that it closed:
          // retry briefly. Then another window owns a channel: refuse the pipes this window just asked for.
          const fresh = chans.filter(ch => !pipes.get(ch).live);
          const error = new Error(`CracktroRoom: ${(await res.json().catch(() => ({}))).error || "pipe channel in use"}`);
          if (fresh.length < chans.length && busy++ < 8) {
            await sleep(250);
            restart = true;
            continue;
          }
          busy = 0;
          for (const ch of fresh) {
            const p = pipes.get(ch);
            pipes.delete(ch);
            call(p.handlers.error, error);
          }
          if (fresh.length) continue;
          throw error;
        }
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        post = res.post;
        for (const ch of chans) {
          const p = pipes.get(ch);
          p.live = true;
          if (p.queue.length) drain(ch, p);
        }
        // the room may have restarted or missed a change while this window was offline
        reportSlide();
        delay = 1000;
        busy = 0;
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value.replace(/\r\n?/g, "\n");
          for (let end; (end = buffer.indexOf("\n\n")) >= 0;) {
            const block = buffer.slice(0, end);
            buffer = buffer.slice(end + 2);
            const lines = block.split("\n"), type = lines.find(l => l.startsWith("event:"))?.slice(6).trim() || "message";
            const data = lines.filter(l => l.startsWith("data:")).map(l => l.slice(5).replace(/^ /, "")).join("\n");
            if (!data) continue;
            if (type === "pipe") {
              route(JSON.parse(data));
              continue;
            }
            if (type !== "message") continue;
            accept(JSON.parse(data));
            status = "live";
            emit();
          }
        }
      } catch {}
      post = null;
      // Frames in flight on the old stream are lost: every participant link on its channels starts over.
      for (const ch of chans) if (pipes.has(ch)) call(pipes.get(ch).handlers.reset);
      if (!token) return;
      // pipe() and close() abort the stream to reopen it with the new channel list
      if (mine.signal.aborted) {
        restart = true;
        continue;
      }
      status = "offline";
      emit();
      await sleep(delay);
      delay = Math.min(delay * 2, 10000);
    }
  }
  function deny() {
    token = null;
    for (const p of pipes.values()) call(p.handlers.error, new Error("CracktroRoom: presenter token rejected"));
    pipes.clear();
    state = null;
    status = "denied";
    try {
      root.sessionStorage.removeItem(TOKEN_KEY);
    } catch {}
    root.console?.warn("CracktroRoom: the room rejected the presenter token; open the presenter URL serve.mjs --room printed");
    closeJoin();
    emit();
  }

  /** Sends a presenter command (activity, dots, slide, rotate, kick) and returns the new room state. */
  async function command(body) {
    if (!token) throw new Error("CracktroRoom: no presenter token; open the presenter URL serve.mjs --room printed");
    const res = await request("command", body);
    if (res.status === 401) {
      deny();
      throw new Error("CracktroRoom: presenter token rejected");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`CracktroRoom: ${data.error || `HTTP ${res.status}`}`);
    accept(data);
    emit();
    return data;
  }

  // ---------- activities and slide sync ----------
  /**
   * Shows an activity on phones, registering it once: `{ type: "quiz" | "vote" | "leaderboard", id, slide?, ...config }`
   * (room.md, "Activities"). Both deck windows may call it; the room keeps an activity's state across repeats.
   * Resolves to the room state, or null without a presenter token.
   */
  function activity(config) {
    if (!token) return Promise.resolve(null);
    return command({ op: "activity", activity: config });
  }
  /** Runs an operator command (start, pause, resume, lock, reveal, leaderboard, reset) on activity `id`; `round` guards stale commands. */
  function act(id, action, round) {
    if (!token) return Promise.resolve(null);
    return command({ op: "activity", id, action, ...(Number.isInteger(round) ? { round } : {}) });
  }

  // The audience window reports its slide; the silent presenter window and embeds follow it, and exports never do.
  let shownSlide = null;
  const deckFlag = name => Boolean(root.CracktroDeck?.[name]);
  function reportSlide() {
    if (!token || !shownSlide || deckFlag("presenter") || deckFlag("embed")) return;
    command({ op: "slide", ...shownSlide }).catch(error => root.console?.warn(error.message));
  }
  function onSlide(event) {
    const d = event.detail || {};
    if (d.exporting || !Number.isInteger(d.index) || !Number.isInteger(d.total)) return;
    const heading = doc.querySelector(".slide.active :is(h1, h2)");
    shownSlide = {
      index: d.index, total: d.total, id: /^[\w.-]{0,80}$/.test(d.id || "") ? d.id || "" : "",
      title: (heading?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120),
    };
    reportSlide();
  }

  // ---------- operator toolbar (presenter window only) ----------
  let ops = null, opsKey = "", armed = null;
  function mountOps() {
    if (ops || !doc?.body) return;
    ops = el("div", { class: "crr-ops", role: "toolbar", "aria-label": "Live activity controls" });
    // the deck navigates on window keydown; keys pressed on a control stay with it
    ops.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && e.stopPropagation());
    doc.body.append(ops);
  }
  function renderOps() {
    const a = token && status === "live" ? state?.activity : null;
    const here = Boolean(a) && (deckFlag("presenter") || doc.body.classList.contains("presenter"));
    if (!here) {
      ops?.classList.remove("crr-on");
      return;
    }
    mountOps();
    if (!ops.isConnected) doc.body.append(ops);
    ops.classList.add("crr-on");
    const key = JSON.stringify([a.id, a.round, a.phase, a.actions, a.answered, state.count, armed]);
    if (key === opsKey) return;
    opsKey = key;
    const allowed = new Set(a.actions || []);
    // Pause and Resume share one button: whichever the phase allows.
    const list = (a.commands || []).filter(c => c !== "resume" || !(a.commands || []).includes("pause"));
    const buttons = list.map(c => {
      const action = c === "pause" && allowed.has("resume") ? "resume" : c;
      const confirm = action === "reset" && armed === a.id;
      const b = el("button", {
        type: "button", "data-action": action,
        class: confirm ? "crr-arm" : allowed.has(action) && action !== "reset" && allowed.size && [...allowed][0] === action ? "crr-go" : "",
        onclick: () => {
          // Reset drops every answer and takes the question's points back, so it needs a second click.
          if (action === "reset" && armed !== a.id) {
            armed = a.id;
            setTimeout(() => { if (armed === a.id) { armed = null; renderOps(); } }, 3000);
            return renderOps();
          }
          armed = null;
          act(a.id, action, a.round).catch(error => root.console?.error(error));
        },
      }, confirm ? "Click again to reset" : LABELS[action] || action.charAt(0).toUpperCase() + action.slice(1));
      if (!allowed.has(action)) b.disabled = true;
      return b;
    });
    const answered = typeof a.answered === "number" ? ` · ${a.answered}/${state.count} answered` : "";
    ops.replaceChildren(el("span", { class: "crr-ops-status", role: "status" }, el("b", {}, a.type), ` ${a.phase}${answered}`), ...buttons);
  }

  // ---------- pipe ----------
  /** @type {Map<string, { handlers: any, live: boolean, queue: [string, string][], busy: boolean }>} */
  const pipes = new Map();
  const encoder = new TextEncoder();
  const utf8 = s => encoder.encode(s).length;
  let stream = null;
  function call(fn, ...args) {
    try {
      fn?.(...args);
    } catch (error) {
      root.console?.error(error);
    }
  }
  function route(event) {
    const p = event && typeof event.ch === "string" ? pipes.get(event.ch) : null;
    if (!p || typeof event.from !== "string") return;
    if (event.closed) call(p.handlers.leave, event.from);
    else if (Array.isArray(event.data)) for (const frame of event.data) if (typeof frame === "string") call(p.handlers.message, event.from, frame);
  }
  // One batch in flight per channel keeps frames in order; everything queued meanwhile goes in the next one.
  async function drain(ch, p) {
    if (p.busy || !p.live) return;
    p.busy = true;
    while (p.queue.length && pipes.get(ch) === p && token) {
      let size = 0, n = 0;
      // Measure each message as it is sent: JSON escaping and UTF-8 can make it much larger than the frame string.
      for (; n < p.queue.length; n++) {
        const len = utf8(JSON.stringify(p.queue[n])) + 1;
        if (n && size + len > PIPE_BATCH) break;
        size += len;
      }
      const messages = p.queue.splice(0, n);
      let gone;
      try {
        const res = await request("pipe", { ch, messages });
        if (res.status === 401) {
          deny();
          break;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        ({ gone } = await res.json());
      } catch {
        gone = messages.map(m => m[0]);
      }
      for (const id of new Set(gone)) call(p.handlers.leave, id);
    }
    p.busy = false;
  }
  /**
   * Owns pipe channel `ch` for this window: handlers.message(from, frame) receives each participant frame,
   * handlers.leave(from) says a participant's link is gone (it left, was removed or frames were lost),
   * handlers.reset() says every link is gone (the stream reconnected) and handlers.error(err) that the channel was
   * refused. Returns { send(to, frame), close() }. Frames are strings; the room never reads them.
   */
  function pipe(ch, handlers = {}) {
    if (!token) throw new Error("CracktroRoom: no presenter token; open the presenter URL serve.mjs --room printed");
    if (typeof ch !== "string" || !PIPE.test(ch)) throw new Error("CracktroRoom: pipe channel must be 1-32 lowercase letters, digits, '_', '.' or '-', starting with a letter");
    if (pipes.has(ch)) throw new Error(`CracktroRoom: this window already pipes channel ${ch}`);
    const p = { handlers, live: false, queue: [], busy: false };
    pipes.set(ch, p);
    stream?.abort();
    return {
      send(to, frame) {
        if (pipes.get(ch) !== p || typeof to !== "string" || typeof frame !== "string") return false;
        p.queue.push([to, frame]);
        if (p.queue.length === 1) queueMicrotask(() => drain(ch, p));
        return true;
      },
      close() {
        if (pipes.get(ch) !== p) return;
        pipes.delete(ch);
        stream?.abort();
      },
    };
  }

  // ---------- presence pill and join dialog ----------
  let pill = null,
    pillText = null,
    dialog = null,
    view = null,
    channel = null,
    fromPeer = false,
    // dialog close events fire after the peer message is handled, so a peer-driven close is remembered until then
    peerClose = false;
  const el = (tag, attrs = {}, ...kids) => {
    const node = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "onclick") node.addEventListener("click", v);
      else node.setAttribute(k, v);
    }
    node.append(...kids.filter(k => k != null));
    return node;
  };
  const svg = (tag, attrs = {}) => {
    const node = doc.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };

  function mountDots() {
    const error = el("p", { role: "alert" });
    const options = el("textarea", { rows: 6, placeholder: "Offline mode\nFaster search\nShared folders" });
    const save = el("button", { type: "button", class: "crr-primary", onclick: () => {
      const items = options.value.split("\n").map(s => s.trim()).filter(Boolean);
      sendDots(save, { items, round });
    } });
    const cancel = el("button", { type: "button", onclick: () => { edit(false); change.focus(); } }, "Cancel");
    const setup = el("div", {},
      el("label", {}, "Enter 2–24 options, one per line (up to 80 characters each).", options),
      el("div", { class: "crr-actions" }, save, cancel));
    const grid = el("div", { class: "crr-dot-grid" });
    const budget = el("span");
    const change = el("button", { type: "button", onclick: () => { edit(true); options.focus(); } }, "Edit options");
    const clear = el("button", { type: "button", "data-action": "clear", onclick: () => {
      if (!armed) {
        clear.textContent = "Click again to clear votes";
        armed = setTimeout(disarm, 3000);
        return;
      }
      disarm();
      sendDots(clear, { action: "clear", round });
    } }, "Clear votes");
    const results = el("div", {},
      el("p", { class: "crr-dot-key" }, el("span", { class: "crr-most" }, "+ Most preferred"),
        el("span", { class: "crr-least" }, "− Least preferred"), budget),
      grid, el("div", { class: "crr-actions" }, change, clear));
    const title = el("h2", { id: "crr-dots-title", tabindex: "-1" }, "Dot voting");
    const panel = el("div", { class: "crr-dots" }, title, setup, results, error);
    let round, armed;
    function disarm() {
      clearTimeout(armed);
      armed = null;
      clear.textContent = "Clear votes";
    }
    function edit(editing) {
      disarm();
      error.textContent = "";
      setup.hidden = !editing;
      results.hidden = editing;
      if (editing) {
        options.value = state.dots?.items.join("\n") || "";
        save.textContent = round ? "Replace options and clear votes" : "Start voting";
        cancel.hidden = !round;
      }
    }
    async function sendDots(button, data) {
      button.disabled = true;
      try {
        await command({ op: "dots", ...data });
        edit(false);
        title.focus();
      } catch (e) {
        error.textContent = e.message;
      } finally {
        button.disabled = false;
      }
    }
    function tally(kind, label, sign) {
      const count = el("strong"), marks = el("small");
      const row = el("div", { class: `crr-${kind}`, role: "img" }, count, marks);
      return { row, update(n) {
        if (count.textContent === `${sign} ${n}`) return;
        row.setAttribute("aria-label", `${label} preferred: ${n}`);
        count.textContent = `${sign} ${n}`;
        marks.textContent = "●".repeat(Math.min(12, n)) + (n > 12 ? "…" : "");
      } };
    }
    let tallies;
    function render(dots) {
      if (round !== (dots?.round ?? 0)) {
        round = dots?.round ?? 0;
        edit(!dots);
        if (!dots) return;
        budget.textContent = `${dots.limit} of each per person`;
        tallies = dots.items.map(() => ({ most: tally("most", "Most", "+"), least: tally("least", "Least", "−") }));
        grid.replaceChildren(...dots.items.map((item, i) => el("div", { class: "crr-dot-card" },
          el("b", {}, item), tallies[i].most.row, tallies[i].least.row)));
      }
      dots?.counts.forEach(({ most, least }, i) => {
        tallies[i].most.update(most);
        tallies[i].least.update(least);
      });
    }
    return { panel, render, disarm, focus: () => (setup.hidden ? title : options).focus() };
  }

  function showDots(show) {
    const voting = !!(show && token);
    dialog.classList.toggle("crr-voting", voting);
    dialog.setAttribute("aria-labelledby", voting ? "crr-dots-title" : "cracktro-room-join-t");
    view.toggle.textContent = voting ? "Show join code" : "Dot voting";
    view.dots.disarm();
    if (voting && state) view.dots.render(state.dots);
    dialog.scrollTop = 0;
  }

  function mountUI() {
    if (pill || !doc?.body) return;
    doc.head.append(Object.assign(doc.createElement("style"), { id: "cracktro-room-css", textContent: CSS }));
    const dot = svg("svg", { viewBox: "0 0 12 12", "aria-hidden": "true" });
    dot.append(svg("circle", { cx: 6, cy: 6, r: 4.5 }));
    pillText = el("span");
    pill = el("button", { class: "crr-pill", type: "button", "aria-haspopup": "dialog", "aria-controls": "cracktro-room-join", onclick: e => {
      e.stopPropagation();
      openJoin();
    } }, dot, pillText);

    const qr = svg("svg", { class: "crr-qr", role: "img", "aria-label": "QR code that opens the join page", "shape-rendering": "crispEdges" });
    const qrPath = svg("path");
    qr.append(svg("rect", { x: -4, y: -4, width: "100%", height: "100%" }), qrPath);
    const url = el("p", { class: "crr-url" }), code = el("p", { class: "crr-code" });
    const paused = el("p", { class: "crr-paused", role: "status" });
    const hint = el("p", { class: "crr-hint" },
      "This window has no presenter link, so it cannot show the join code. Open the presenter URL that serve.mjs --room printed in the terminal.");
    const count = el("strong"), countLabel = el("span");
    const nicks = el("ul", { class: "crr-nicks", "aria-label": "Recently joined" });
    const note = el("p", { class: "crr-status", role: "status" });
    const rotate = el("button", { type: "button", class: "crr-joinonly crr-rotate", title: "Issue a new join code; people already in the room stay in", onclick: () => {
      rotate.disabled = true;
      command({ op: "rotate" }).catch(error => root.console?.error(error)).finally(() => (rotate.disabled = false));
    } }, "New join code");
    const dots = mountDots();
    const toggle = el("button", { type: "button", class: "crr-joinonly", "data-action": "dots", onclick: () => {
      showDots(!dialog.classList.contains("crr-voting"));
      if (dialog.classList.contains("crr-voting")) dots.focus();
      share(true);
    } }, "Dot voting");
    const close = el("button", { class: "crr-close crr-primary", type: "button", onclick: () => closeJoin() }, "Close");
    dialog = el("dialog", { id: "cracktro-room-join", class: "crr-join", "aria-labelledby": "cracktro-room-join-t" },
      el("div", { class: "crr-join-body" },
        qr,
        el("div", {},
          el("h2", { id: "cracktro-room-join-t" }, "Join the room"),
          hint,
          el("div", { class: "crr-joinonly" },
            el("p", { class: "crr-label" }, "Scan the code or open"), url,
            el("p", { class: "crr-label" }, "Join code"), code, paused),
          el("p", { class: "crr-count", "aria-live": "polite" }, count, countLabel),
          nicks)),
      dots.panel, el("div", { class: "crr-actions" }, note, rotate, toggle, close));
    view = { qr, qrPath, url, code, paused, count, countLabel, nicks, note, close, dots, toggle };
    // The deck navigates on window keydown; the dialog owns every key while open (Tab wraps, Esc closes natively).
    dialog.addEventListener("keydown", e => e.stopPropagation());
    dialog.addEventListener("click", e => e.target === dialog && closeJoin());
    dialog.addEventListener("close", () => (peerClose ? (peerClose = false) : share(false)));
    if (typeof root.BroadcastChannel === "function") {
      channel = new root.BroadcastChannel(`cracktro-room:${root.location.pathname}`);
      channel.onmessage = ({ data }) => {
        if (data?.t !== "join") return;
        fromPeer = true;
        try {
          if (data.open) {
            openJoin();
            showDots(data.dots);
          } else closeJoin();
        } finally {
          fromPeer = false;
        }
      };
    }
  }
  function share(open) {
    if (!fromPeer) channel?.postMessage({ t: "join", open, dots: dialog.classList.contains("crr-voting") });
  }

  function render() {
    if (!doc) return;
    if (doc.body) renderOps();
    const locked = status === "locked";
    if (!token && !locked) {
      pill?.remove();
      return;
    }
    mountUI();
    if (!pill) return;
    // the runtime may rebuild the page body on create(); keep the chrome attached
    if (!pill.isConnected) doc.body.append(pill);
    if (!dialog.isConnected) doc.body.append(dialog);
    const n = locked ? lockedCount : state?.count ?? 0;
    const people = `${n} ${n === 1 ? "person" : "people"}`;
    pill.dataset.status = status;
    view.toggle.disabled = !state;
    dialog.classList.toggle("crr-locked", locked);
    pillText.textContent = status === "live" || locked ? `${n} joined` : status === "connecting" ? "room…" : "room offline";
    pill.setAttribute("aria-label", status === "live"
      ? `Live room: ${people} joined. Open the join dialog`
      : locked ? `Live room: ${people} joined. This window has no presenter link`
      : `Live room ${status === "connecting" ? "connecting" : "offline, reconnecting"}. Open the join dialog`);
    if (locked) {
      view.count.textContent = String(n);
      view.countLabel.textContent = `${n === 1 ? "person" : "people"} joined`;
      view.nicks.replaceChildren();
      view.note.textContent = "";
      return;
    }
    if (!state?.join) return;
    if (dialog.open && dialog.classList.contains("crr-voting")) view.dots.render(state.dots);
    const { qr, url, code } = state.join;
    const size = qr.size + 8;
    view.qr.setAttribute("viewBox", `-4 -4 ${size} ${size}`);
    view.qrPath.setAttribute("d", qr.path);
    view.qr.setAttribute("aria-label", `QR code that opens ${url.split("#")[0]}`);
    view.url.textContent = state.join.base.replace(/\/$/, "");
    view.code.textContent = typeof code === "string" ? `${code.slice(0, 3)} ${code.slice(3)}` : "";
    view.code.setAttribute("aria-label", typeof code === "string" ? `Join code ${[...code].join(" ")}` : "Join code");
    view.paused.textContent = state.join.paused
      ? "Too many wrong codes were typed, so typed codes are paused. Scan the QR code, or pick New join code."
      : "";
    view.count.textContent = String(n);
    view.countLabel.textContent = `${n === 1 ? "person" : "people"} joined${state.max ? ` (room for ${state.max})` : ""}`;
    const recent = state.participants.slice(-RECENT).reverse();
    view.nicks.replaceChildren(...recent.map(chip),
      ...(state.participants.length > RECENT ? [el("li", { class: "crr-more" }, `+${state.participants.length - RECENT} more`)] : []));
    view.note.textContent = status === "live" ? "" : "Reconnecting to the room server…";
  }

  function mascot(name) {
    try { return MASCOTS.includes(name) ? new URL(`assets/avatars/${name}.jpg`, SELF_URL || doc.baseURI).href : null; } catch { return null; }
  }

  function chip(p) {
    const src = p.anonymous ? mascot(p.login) : typeof p.avatar === "string" && p.avatar.startsWith(AVATARS) ? p.avatar : null;
    const face = src ? el("img", { src, alt: "", width: "24", height: "24", loading: "lazy", referrerpolicy: "no-referrer" }) : null;
    return el("li", {}, face, p.anonymous ? p.login.charAt(0).toUpperCase() + p.login.slice(1) : `@${p.login}`);
  }

  /** Opens the join dialog (QR code, URL, join code, who joined); a linked window opens it too. */
  function openJoin() {
    if (!token && status !== "locked") return false;
    render();
    if (!dialog || dialog.open) return !!dialog;
    showDots(false);
    dialog.showModal();
    if (!fromPeer) view.close.focus({ preventScroll: true });
    // initial focus may scroll a short window's dialog; the QR code comes first
    dialog.scrollTop = 0;
    share(true);
    return true;
  }
  /** Closes the join dialog here and in a linked window. */
  function closeJoin() {
    if (!dialog?.open) return;
    peerClose = fromPeer;
    dialog.close();
  }

  /** Calls `fn(state, status)` on every room update (and once now); returns a function that unsubscribes. */
  function on(fn) {
    listeners.add(fn);
    if (status !== "off") fn(state, status);
    return () => listeners.delete(fn);
  }

  if (doc && typeof fetch === "function") {
    root.addEventListener?.("cracktro:slide", onSlide);
    token = readToken();
    const renderSoon = () => {
      if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", () => render(), { once: true });
      else render();
    };
    if (token) {
      status = "connecting";
      renderSoon();
      connect();
    } else if (/^https?:$/.test(root.location?.protocol || "") && LOOPBACK.test(root.location.host.replace(/:\d+$/, ""))) {
      watchLocked(renderSoon);
    }
  }

  // Without the token, the loopback preview server still says whether a room runs and how many joined (no secrets).
  async function watchLocked(first) {
    for (let shown = false; ;) {
      let next = null;
      try {
        const res = await fetch(`${API}status`, { cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (data?.room === true && Number.isInteger(data.count)) next = data.count;
      } catch {}
      if (next === null && !shown) return;
      if (next !== null && (!shown || next !== lockedCount)) {
        lockedCount = next;
        status = "locked";
        if (!shown) first();
        else emit();
        shown = true;
      }
      await sleep(LOCKED_POLL_MS);
    }
  }

  return {
    /** The latest presenter view of the room (null without a presenter token or before the first update). */
    state: () => state,
    /** off (no room) | locked (room, no presenter token here) | connecting | live | offline (reconnecting) | denied (token rejected) */
    status: () => status,
    on,
    command,
    activity,
    act,
    pipe,
    openJoin,
    closeJoin,
    /** True while the join dialog is open in this window. */
    joinOpen: () => !!dialog?.open,
  };
});
