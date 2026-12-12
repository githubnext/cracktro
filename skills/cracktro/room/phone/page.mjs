// Participant page for the Cracktro live room. room/server.mjs serves these strings from memory, so the room server
// never reads or writes files. The browser script is phone() below, sent as its source text; it builds DOM with
// textContent only. It resolves the GitHub username on api.github.com first and, when that fails (rate limited or
// blocked), lets the room server look it up with gh.

export const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="dark">
<title>Join the room</title>
<link rel="stylesheet" href="/phone.css">
</head>
<body>
<main id="app" aria-live="polite"><p class="muted">Loading…</p></main>
<noscript><p>This page needs JavaScript to join the room.</p></noscript>
<script src="/phone.js"></script>
</body>
</html>
`;

export const CSS = `:root {
  color-scheme: dark;
  --bg: #0d1117; --panel: #161b22; --line: #30363d; --fg: #f0f6fc; --muted: #9198a1;
  --yes: #4493f8; --no: #f0883e; --ok: #4493f8;
  font: 18px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--fg); }
main {
  max-width: 32rem; margin: 0 auto; min-height: 100dvh; display: flex; flex-direction: column; gap: 1rem;
  padding: max(1.25rem, env(safe-area-inset-top)) 1.25rem max(1.25rem, env(safe-area-inset-bottom));
}
h1 { font-size: 1.6rem; margin: .5rem 0 0; line-height: 1.2; }
h2 { font-size: 1.3rem; margin: 0; line-height: 1.3; overflow-wrap: anywhere; }
p { margin: 0; }
.muted { color: var(--muted); }
.bar { display: flex; justify-content: space-between; gap: 1rem; color: var(--muted); font-size: .9rem; }
.bar b { color: var(--fg); }
form { display: flex; flex-direction: column; gap: .75rem; }
label { display: flex; flex-direction: column; gap: .35rem; color: var(--muted); font-size: .9rem; }
input {
  font: inherit; color: var(--fg); background: var(--panel); border: 1px solid var(--line); border-radius: .6rem;
  padding: .8rem 1rem; width: 100%;
}
.handle { display: flex; align-items: center; background: var(--panel); border: 1px solid var(--line); border-radius: .6rem; }
.handle:focus-within { outline: 3px solid var(--yes); outline-offset: 2px; }
.handle span { padding-left: 1rem; color: var(--muted); }
.handle input { border: 0; padding-left: .2rem; }
.handle input:focus-visible { outline: none; }
.who { display: inline-flex; align-items: center; gap: .5rem; }
.avatar { width: 1.6rem; height: 1.6rem; border-radius: 50%; background: var(--line); flex: none; }
input.code { font-family: ui-monospace, Menlo, monospace; font-size: 1.4rem; letter-spacing: .2em; text-transform: uppercase; }
input:focus-visible, button:focus-visible { outline: 3px solid var(--yes); outline-offset: 2px; }
button {
  font: inherit; font-weight: 600; color: var(--fg); background: var(--panel); border: 2px solid var(--line);
  border-radius: .8rem; padding: 1rem; min-height: 3.5rem; cursor: pointer; text-align: left;
  display: flex; align-items: center; gap: .75rem; touch-action: manipulation;
}
button:disabled { opacity: .55; cursor: default; }
button.primary { background: var(--yes); border-color: var(--yes); color: #0d1117; justify-content: center; }
button.link { background: none; border: 0; min-height: 0; padding: .25rem 0; color: var(--muted); font-weight: 400; text-decoration: underline; }
.choices { display: grid; gap: .75rem; }
.choices.yesno { grid-template-columns: 1fr 1fr; }
.choices.yesno button { flex-direction: column; justify-content: center; min-height: 9rem; font-size: 1.4rem; text-align: center; }
.choice.yes { border-color: var(--yes); }
.choice.no { border-color: var(--no); }
.choice[aria-pressed="true"].yes { background: var(--yes); color: #0d1117; }
.choice[aria-pressed="true"].no { background: var(--no); color: #0d1117; }
.choice[aria-pressed="true"]:not(.yes):not(.no) { background: var(--fg); color: #0d1117; border-color: var(--fg); }
.mark { font-size: 1.4em; width: 1.4em; text-align: center; flex: none; }
.timer { font-variant-numeric: tabular-nums; font-weight: 700; color: var(--fg); }
.result { display: grid; gap: .5rem; }
.row { display: grid; grid-template-columns: 1fr auto; gap: .25rem .75rem; align-items: center; }
.row .fill { grid-column: 1 / -1; height: .6rem; border-radius: .3rem; background: var(--line); overflow: hidden; }
.row .fill span { display: block; height: 100%; background: var(--muted); }
.row.correct .fill span { background: var(--ok); }
.row.correct .label::before { content: "✓ "; color: var(--ok); }
.notice { border: 1px solid var(--line); border-radius: .6rem; padding: .75rem 1rem; background: var(--panel); }
.notice.error { border-color: var(--no); }
.spacer { flex: 1; }
@media (prefers-reduced-motion: no-preference) {
  button { transition: background-color .15s, border-color .15s, color .15s; }
  .row .fill span { transition: width .4s ease-out; }
}
`;

function phone() {
  "use strict";
  const KEY = "cracktro.room.key", TOKEN = "cracktro.room.token";
  const MARKS = ["▲", "◆", "●", "■", "★", "⬟"];
  const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
  // Anonymous names (room/server.mjs ANONYMOUS): no GitHub lookup, shown with the room's mascot image.
  const ANONYMOUS = ["mona", "ducky"];
  const display = you => (you.anonymous ? you.login.charAt(0).toUpperCase() + you.login.slice(1) : `@${you.login}`);
  const app = document.getElementById("app");
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  let state = null, deadline = 0, ticker = 0, controller = null, retry = 1000, notice = null, busy = false;

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "on") for (const [type, fn] of Object.entries(v)) node.addEventListener(type, fn);
      else if (k === "style") for (const [p, value] of Object.entries(v)) node.style.setProperty(p, value);
      else node.setAttribute(k, v === true ? "" : String(v));
    }
    for (const child of children.flat()) if (child !== null && child !== undefined && child !== false) node.append(child);
    return node;
  }

  // The join key travels in the URL fragment so it never reaches server logs or Referer headers; drop it at once.
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (fragment.get("k")) {
    store.set(KEY, fragment.get("k"));
    history.replaceState(null, "", location.pathname);
  }

  async function api(path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = store.get(TOKEN);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(path, { method: "POST", headers, body: JSON.stringify(body || {}), credentials: "omit", cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
    return data;
  }

  // The canonical login from api.github.com, or null when GitHub can't answer here (rate limited, offline, blocked):
  // the room server then looks it up with gh.
  async function resolveLogin(login) {
    let res;
    try {
      res = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
        headers: { Accept: "application/vnd.github+json" }, credentials: "omit", referrerPolicy: "no-referrer",
      });
    } catch {
      return null;
    }
    if (res.status === 404) throw new Error(`No GitHub user named @${login}`);
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || typeof data.login !== "string" || !LOGIN.test(data.login) || data.login.toLowerCase() !== login.toLowerCase()) return null;
    if (data.type === "Organization") throw new Error(`@${data.login} is an organization; enter your personal GitHub username`);
    return data.login;
  }

  function avatar(you) {
    const src = you.anonymous ? (ANONYMOUS.includes(you.login) ? `/avatars/${you.login}.jpg` : null)
      : typeof you.avatar === "string" && you.avatar.startsWith("https://avatars.githubusercontent.com/") ? you.avatar : null;
    return src ? el("img", { class: "avatar", src, alt: "", width: 48, height: 48, referrerpolicy: "no-referrer" }) : null;
  }

  function joinScreen(message) {
    stop();
    state = null;
    const hasKey = Boolean(store.get(KEY));
    const login = el("input", {
      name: "login", autocomplete: "username", maxlength: 40, required: true, enterkeyhint: "go", autocapitalize: "none",
      autocorrect: "off", spellcheck: "false", placeholder: "octocat", "aria-label": "GitHub username",
    });
    const code = hasKey ? null : el("input", {
      name: "code", autocomplete: "off", required: true, spellcheck: "false", autocapitalize: "characters",
      maxlength: 12, placeholder: "ABC 123", class: "code",
    });
    const submit = el("button", { class: "primary", type: "submit" }, "Join");
    const form = el("form", {
      on: {
        submit: async event => {
          event.preventDefault();
          if (busy) return;
          busy = true;
          submit.disabled = true;
          try {
            const typed = login.value.trim().replace(/^@/, "");
            if (!LOGIN.test(typed)) throw new Error("Enter your github.com username (letters, digits and hyphens)");
            const anonymous = ANONYMOUS.includes(typed.toLowerCase());
            const canonical = anonymous ? null : await resolveLogin(typed);
            const who = canonical ? { login: canonical, resolved: true } : { login: typed };
            const joined = await api("/api/join", code ? { code: code.value, ...who } : { key: store.get(KEY), ...who });
            store.set(TOKEN, joined.token);
            notice = null;
            connect();
          } catch (error) {
            if (error.status === 403 && !code) store.set(KEY, null);
            joinScreen(error.message);
          } finally {
            busy = false;
          }
        },
      },
    },
    el("label", {}, "GitHub username", el("span", { class: "handle" }, el("span", { "aria-hidden": "true" }, "@"), login)),
    code && el("label", {}, "6-character join code from the big screen", code),
    submit);
    app.replaceChildren(
      el("h1", {}, "Join the room"),
      el("p", { class: "muted" }, "Enter your github.com username. Your handle and avatar show on the big screen. To stay anonymous, enter mona or ducky."),
      message && el("p", { class: "notice error", role: "alert" }, message),
      form,
    );
    login.focus();
  }

  function endScreen(message) {
    stop();
    store.set(TOKEN, null);
    state = null;
    app.replaceChildren(
      el("h1", {}, "You left the room"),
      el("p", { class: "muted" }, message),
      store.get(KEY) && el("button", { class: "primary", type: "button", on: { click: () => joinScreen() } }, "Join again"),
    );
  }

  async function vote(choice) {
    if (busy || !state?.poll) return;
    busy = true;
    try {
      state = await api("/api/vote", { poll: state.poll.id, choice });
      notice = null;
    } catch (error) {
      if (error.status === 401) return joinScreen("Your session ended; join again.");
      notice = error.message;
    } finally {
      busy = false;
    }
    render();
  }

  async function leave() {
    try { await api("/api/leave"); } catch { /* already gone */ }
    endScreen("Thanks for taking part.");
  }

  function tick() {
    const node = document.getElementById("timer");
    if (!node) return;
    const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    node.textContent = `${left}s`;
  }

  function choiceButtons(poll, mine) {
    const open = poll.state === "open", locked = poll.lock && mine !== null;
    return el("div", { class: `choices${poll.kind === "yesno" ? " yesno" : ""}`, role: "group", "aria-label": "Answers" },
      poll.choices.map((label, i) => {
        const kind = poll.kind === "yesno" ? (i === 0 ? "yes" : "no") : "";
        const mark = poll.kind === "yesno" ? (i === 0 ? "✓" : "✗") : MARKS[i];
        return el("button", {
          type: "button", class: `choice ${kind}`, "aria-pressed": String(mine === i),
          disabled: !open || (locked && mine !== i) || undefined, on: { click: () => vote(i) },
        }, el("span", { class: "mark", "aria-hidden": "true" }, mark), el("span", {}, label));
      }));
  }

  function results(poll, mine) {
    const total = poll.counts.reduce((a, b) => a + b, 0) || 1;
    return el("div", { class: "result" }, poll.choices.map((label, i) => el("div", { class: `row${poll.correct === i ? " correct" : ""}` },
      el("span", { class: "label" }, label, mine === i ? " (you)" : ""),
      el("b", {}, String(poll.counts[i])),
      el("div", { class: "fill", "aria-hidden": "true" }, el("span", { style: { width: `${(100 * poll.counts[i]) / total}%` } })))));
  }

  function render() {
    if (!state) return;
    const { you, poll, count } = state;
    const head = el("div", { class: "bar" }, el("span", { class: "who" }, avatar(you), el("b", {}, display(you))), el("span", {}, `${count} in the room · `, el("b", {}, `${you.score}`), " pts"));
    const body = [];
    clearInterval(ticker);
    if (!poll) {
      body.push(el("h1", {}, "You're in!"), el("p", { class: "muted" }, "Watch the big screen. Questions appear here when they open."));
    } else {
      body.push(el("h2", {}, poll.question));
      if (poll.state === "ready") body.push(el("p", { class: "muted" }, "Get ready…"));
      if (poll.state === "open") {
        const status = [];
        if (poll.remaining !== null) {
          deadline = performance.now() + poll.remaining;
          status.push(el("span", { class: "timer", id: "timer" }));
          ticker = setInterval(tick, 250);
        }
        status.push(el("span", { class: "muted" }, poll.lock && you.vote !== null ? "Answer locked in" : you.vote !== null ? "Tap to change your vote" : "Tap to answer"));
        body.push(el("div", { class: "bar" }, status), choiceButtons(poll, you.vote));
      }
      if (poll.state === "closed") {
        if (poll.correct !== null) {
          body.push(el("p", { class: "notice" }, you.vote === poll.correct ? "✓ Correct!" : you.vote === null ? `The answer was ${poll.choices[poll.correct]}.` : `✗ Not quite. The answer was ${poll.choices[poll.correct]}.`));
        } else body.push(el("p", { class: "muted" }, "Voting closed."));
        body.push(results(poll, you.vote));
      }
    }
    if (notice) body.push(el("p", { class: "notice error", role: "alert" }, notice));
    app.replaceChildren(head, ...body, el("div", { class: "spacer" }), el("button", { class: "link", type: "button", on: { click: leave } }, "Leave the room"));
    tick();
  }

  function stop() {
    clearInterval(ticker);
    if (controller) controller.abort();
    controller = null;
  }

  async function connect() {
    stop();
    const token = store.get(TOKEN);
    if (!token) return joinScreen();
    const mine = controller = new AbortController();
    try {
      const res = await fetch("/api/events", { headers: { Authorization: `Bearer ${token}` }, signal: mine.signal, cache: "no-store", credentials: "omit" });
      if (res.status === 401) return joinScreen(state ? "Your session ended; join again." : undefined);
      if (!res.ok || !res.body) throw new Error(`events ${res.status}`);
      retry = 1000;
      if (notice === "Reconnecting…") notice = null;
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let at;
        while ((at = buffer.indexOf("\n\n")) >= 0) {
          const block = buffer.slice(0, at);
          buffer = buffer.slice(at + 2);
          let type = "message", data = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) type = line.slice(6).trim();
            else if (line.startsWith("data:")) data += line.slice(5).trim();
          }
          if (type === "end") return endScreen("The presenter removed you from the room.");
          if (type === "message" && data) {
            state = JSON.parse(data);
            if (!busy) render();
          }
        }
      }
    } catch (error) {
      if (mine.signal.aborted) return;
    }
    if (controller !== mine) return;
    if (state) notice = "Reconnecting…";
    render();
    setTimeout(() => { if (controller === mine) connect(); }, retry);
    retry = Math.min(retry * 2, 10_000);
  }

  if (store.get(TOKEN)) connect();
  else if (store.get(KEY)) joinScreen();
  else joinScreen("Scan the QR code on the big screen, or enter the join code shown under it.");
}

export const JS = `"use strict";\n(${phone})();\n`;
