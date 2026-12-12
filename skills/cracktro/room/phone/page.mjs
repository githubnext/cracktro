// Participant page for the Cracktro live room. room/server.mjs serves these strings from memory, so the room server
// never reads or writes files. The browser script is phone() below, sent as its source text; it builds DOM with
// textContent only. It resolves the GitHub username on api.github.com first and, when that fails (rate limited or
// blocked), lets the room server look it up with gh. Activities (room/activity.mjs) render here from their shared
// state: answers carry their identity (name, colour, silhouette) and the countdown runs from the timer parameters
// with the same shownLeft() as the server, so no ticks are sent.
import { SHAPES, shownLeft } from "../activity.mjs";

import roomTransport from "../../engine/city/net/transport.js";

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
input, select {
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
.follow { font-size: .85rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.follow b { color: var(--fg); font-weight: 600; }
.kicker { font: 700 .8rem/1 ui-monospace, Menlo, monospace; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.choices { display: grid; gap: .75rem; }
.choices.grid { grid-template-columns: 1fr 1fr; }
.choices.grid .choice { flex-direction: column; align-items: flex-start; justify-content: space-between; min-height: 8.5rem; }
.choice { --c: var(--fg); border-color: color-mix(in srgb, var(--c) 70%, var(--line)); position: relative; overflow: hidden; }
.choice .who-name { font: 700 .72rem/1 ui-monospace, Menlo, monospace; letter-spacing: .12em; text-transform: uppercase; color: var(--c); }
.choice .text { font-size: 1.05rem; overflow-wrap: anywhere; }
.choice .head { display: flex; align-items: center; gap: .5rem; }
.choice[aria-pressed="true"] { background: var(--c); color: #0d1117; border-color: var(--c); }
.choice[aria-pressed="true"] .who-name { color: #0d1117; }
.choice[aria-pressed="true"] .shape { fill: #0d1117; stroke: #0d1117; }
.shape { width: 1.6rem; height: 1.6rem; flex: none; fill: var(--c); stroke: var(--fg); stroke-width: 1.5; stroke-opacity: .35; }
.clock { display: grid; grid-template-columns: 1fr auto; gap: .75rem; align-items: center; }
.clock .track { height: .7rem; border-radius: .35rem; background: var(--line); overflow: hidden; }
.clock .track span { display: block; height: 100%; width: 100%; background: var(--fg); transform-origin: left; }
.clock .num { font: 800 2rem/1 ui-monospace, Menlo, monospace; font-variant-numeric: tabular-nums; min-width: 2.2ch; text-align: right; }
.clock.slow .track span { background: var(--no); }
.clock.slow .num { color: var(--no); }
.clock.paused { opacity: .6; }
.result { display: grid; gap: .6rem; }
.row { --c: var(--muted); display: grid; grid-template-columns: auto 1fr auto; gap: .3rem .6rem; align-items: center; }
.row .shape { width: 1.2rem; height: 1.2rem; }
.row .fill { grid-column: 1 / -1; height: .6rem; border-radius: .3rem; background: var(--line); overflow: hidden; }
.row .fill span { display: block; height: 100%; background: var(--c); }
.row.wrong { opacity: .55; }
.row.correct .label::before { content: "✓ "; color: var(--ok); font-weight: 800; }
.verdict { font: 800 1.6rem/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; }
.verdict.good { color: #3fb950; }
.verdict.bad { color: var(--no); }
.leaders { list-style: none; margin: 0; padding: 0; display: grid; gap: .4rem; }
.leaders li { display: grid; grid-template-columns: 2rem auto 1fr auto; gap: .6rem; align-items: center; padding: .5rem .75rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--panel); }
.leaders li.me { border-color: var(--fg); }
.leaders .rank { font: 800 1rem/1 ui-monospace, Menlo, monospace; color: var(--muted); }
.leaders .score { font-variant-numeric: tabular-nums; font-weight: 700; }
.big { font: 800 3rem/1 ui-monospace, Menlo, monospace; }
.notice { border: 1px solid var(--line); border-radius: .6rem; padding: .75rem 1rem; background: var(--panel); }
.notice.error { border-color: var(--no); }
.spacer { flex: 1; }
@media (max-width: 21rem) { .choices.grid { grid-template-columns: 1fr; } .choices.grid .choice { min-height: 4.5rem; } }
.city, .city-controls { display: grid; gap: .65rem; min-width: 0; }
.city [hidden], .city[hidden] { display: none; }
.city select { min-width: 0; max-width: 100%; }
.city canvas { width: 100%; height: 12rem; background: var(--panel); border-radius: .6rem; cursor: crosshair; }
.city button { min-height: 2.75rem; padding: .6rem; justify-content: center; }
.city .notice { overflow-wrap: anywhere; }
@media (prefers-reduced-motion: no-preference) {
  button { transition: background-color .15s, border-color .15s, color .15s; }
  .row .fill span { transition: width .6s cubic-bezier(.2,.8,.2,1); }
  .clock.slow .num { animation: beat 1s ease-in-out infinite; }
  .verdict { animation: pop .4s cubic-bezier(.2,1.6,.4,1); }
}
@keyframes beat { 50% { transform: scale(1.15); } }
@keyframes pop { from { transform: scale(.6); opacity: 0; } }
`;

function phone() {
  "use strict";
  const KEY = "cracktro.room.key", TOKEN = "cracktro.room.token";
  const SHAPE_PATHS = {
    triangle: "M12 2 23 21H1Z", diamond: "M12 1 23 12 12 23 1 12Z", circle: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Z",
    square: "M2 2h20v20H2Z", star: "M12 1l3.2 7 7.6.8-5.7 5.1 1.6 7.5L12 17.6 5.3 21.4l1.6-7.5L1.2 8.8 8.8 8Z",
    hexagon: "M6 2h12l6 10-6 10H6L0 12Z",
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
  // Anonymous names (room/server.mjs ANONYMOUS): no GitHub lookup, shown with the room's mascot image.
  const ANONYMOUS = ["mona", "ducky"];
  const display = you => (you.anonymous ? you.login.charAt(0).toUpperCase() + you.login.slice(1) : `@${you.login}`);
  const app = document.getElementById("app");
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  // anchor: when the current state arrived; a running timer's elapsed time counts on from there
  let state = null, anchor = 0, ticker = 0, controller = null, retry = 1000, notice = null, busy = false;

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

  let roomPost;
  async function api(path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = store.get(TOKEN);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = roomPost && (path === "/api/send" || path === "/api/input")
      ? await roomPost(path.slice(5), JSON.stringify(body))
      : await fetch(path, { method: "POST", headers, body: JSON.stringify(body || {}), credentials: "omit", cache: "no-store" });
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

  async function answer(choice) {
    const a = state?.activity;
    if (busy || !a) return;
    busy = true;
    try {
      const next = await api("/api/input", { activity: a.id, round: a.round, choice });
      if (!state || next.version >= state.version) [state, anchor] = [next, performance.now()];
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

  // Answers keep their position: identity, silhouette and letter never depend on colour alone.
  const identity = (a, i) => ({ name: a.name || String.fromCharCode(65 + i), color: a.color || "", shape: a.shape || SHAPES[i % SHAPES.length] });
  function shape(name) {
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "shape");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVGNS, "path");
    path.setAttribute("d", SHAPE_PATHS[name] || SHAPE_PATHS.circle);
    svg.append(path);
    return svg;
  }
  const tint = (node, color) => {
    if (color) node.style.setProperty("--c", color);
    return node;
  };

  function tick() {
    const clock = document.getElementById("clock"), timer = state?.activity?.timer;
    if (!clock || !timer) return;
    const run = timer.running ? performance.now() - anchor : 0;
    const left = shownLeft(timer, timer.elapsed + run);
    clock.querySelector(".num").textContent = String(Math.ceil(left));
    clock.querySelector(".track span").style.transform = `scaleX(${left / timer.seconds})`;
    clock.classList.toggle("slow", timer.slow > 0 && left <= timer.slow && left > 0);
    clock.setAttribute("aria-label", `${Math.ceil(left)} seconds left`);
  }

  function clock(a) {
    if (!a.timer) return null;
    if (a.timer.running) ticker = setInterval(tick, 100);
    return el("div", { class: `clock${a.phase === "paused" ? " paused" : ""}`, id: "clock", role: "timer" },
      el("div", { class: "track", "aria-hidden": "true" }, el("span")), el("span", { class: "num", "aria-hidden": "true" }));
  }

  function answerButtons(a, mine) {
    const open = a.phase === "open", locked = !a.change && mine !== null;
    return el("div", { class: `choices${a.answers.length === 4 || a.answers.length === 2 ? " grid" : ""}`, role: "group", "aria-label": "Answers" },
      a.answers.map((item, i) => {
        const id = identity(item, i);
        return tint(el("button", {
          type: "button", class: "choice", "aria-pressed": String(mine === i), "aria-label": `${id.name}: ${item.text}`,
          disabled: !open || (locked && mine !== i) || undefined, on: { click: () => answer(i) },
        }, el("span", { class: "head" }, shape(id.shape), el("span", { class: "who-name" }, id.name)), el("span", { class: "text" }, item.text)), id.color);
      }));
  }

  function results(a, mine) {
    const total = a.counts.reduce((x, y) => x + y, 0) || 1;
    return el("div", { class: "result", role: "list", "aria-label": "Results" }, a.answers.map((item, i) => {
      const id = identity(item, i), verdict = a.correct === null ? "" : a.correct === i ? " correct" : " wrong";
      return tint(el("div", { class: `row${verdict}`, role: "listitem" },
        shape(id.shape),
        el("span", { class: "label" }, `${id.name}: ${item.text}`, mine === i ? " (you)" : ""),
        el("b", {}, String(a.counts[i])),
        el("div", { class: "fill", "aria-hidden": "true" }, el("span", { style: { width: `${(100 * a.counts[i]) / total}%` } }))), id.color);
    }));
  }

  function leaders(list, you) {
    return el("ol", { class: "leaders", "aria-label": "Leaderboard" }, list.map(p => el("li", { class: p.id === you.id ? "me" : "" },
      el("span", { class: "rank" }, `#${p.rank}`), avatar(p) || el("span"),
      el("span", {}, display(p)), el("span", { class: "score" }, `${p.score}`))));
  }

  function activityView(a, you) {
    const body = [];
    if (a.type === "leaderboard") {
      body.push(el("p", { class: "kicker" }, "Leaderboard"), el("h2", {}, a.title));
      if (a.phase !== "revealed") body.push(el("p", { class: "muted" }, "Scores are coming up on the big screen…"));
      else {
        if (you.rank) body.push(el("p", { class: "big" }, `#${you.rank}`), el("p", { class: "muted" }, `${you.score} points`));
        body.push(leaders(a.leaders || [], you));
      }
      return body;
    }
    body.push(el("p", { class: "kicker" }, a.type === "quiz" ? "Quiz" : "Vote"), el("h2", {}, a.question));
    const mine = you.answer ?? null;
    if (a.phase === "ready") {
      body.push(el("p", { class: "muted" }, "Get ready… answers open when the presenter starts."));
    } else if (a.phase === "open" || a.phase === "paused") {
      body.push(clock(a));
      body.push(el("p", { class: "muted" }, a.phase === "paused" ? "Paused" : mine === null ? "Tap your answer" : a.change ? "Tap to change your vote" : "Answer locked in"));
      body.push(answerButtons(a, mine));
    } else if (a.phase === "locked") {
      body.push(el("p", { class: "verdict" }, "Time's up!"),
        el("p", { class: "muted" }, mine === null ? "No answer this time." : `You picked ${identity(a.answers[mine], mine).name}: ${a.answers[mine].text}. Watch the big screen…`));
    } else {
      if (a.correct !== null) {
        const right = mine === a.correct, item = a.answers[a.correct];
        body.push(el("p", { class: `verdict ${right ? "good" : "bad"}`, role: "status" },
          right ? `✓ Correct! +${you.points ?? 0}` : mine === null ? "No answer" : "✗ Not quite"),
        !right && el("p", { class: "muted" }, `The answer was ${identity(item, a.correct).name}: ${item.text}.`));
      } else body.push(el("p", { class: "muted" }, "Votes are in."));
      if (a.phase === "leaderboard" && a.leaders) {
        if (you.rank) body.push(el("p", { class: "muted" }, "You're ", el("b", {}, `#${you.rank}`), ` with ${you.score} points`));
        body.push(leaders(a.leaders, you));
      } else body.push(results(a, mine));
    }
    return body;
  }

  const city = el("section", { class: "city", hidden: true, "aria-label": "City simulation" });
  const feedback = el("p", { class: "notice", role: "status" });
  const target = el("select", { "aria-label": "PR or Copilot task", on: { change: drawCity } });
  const message = el("input", { maxlength: 80, "aria-label": "Message", placeholder: "Message" });
  const map = el("canvas", { width: 640, height: 384, tabindex: 0, "aria-label": "Walk: tap the map or use arrow keys" });
  let game = null;
  async function play(op, extra = {}) {
    const cmd = { op, actor: game?.actor, target: target.value, ...extra };
    try {
      await api("/api/send", { ch: "city-play", data: [JSON.stringify(cmd)] });
    } catch (error) {
      feedback.textContent = error.message;
    }
  }
  const action = (label, click) => el("button", { type: "button", on: { click } }, label);
  const joinCity = action("Play City", () => play("join"));
  const previous = action("Previous", () => play("page", { page: game.page - 1 }));
  const next = action("Next", () => play("page", { page: game.page + 1 }));
  const pages = el("div", { class: "bar" }, previous, next);
  const ready = action("Ready for review", () => play("ready"));
  const merge = action("Merge PR", () => play("merge"));
  const post = action("Post comment", () => play("comment", { body: message.value }));
  const steer = action("Steer Copilot", () => play("steer", { body: message.value }));
  const actions = el("div", { class: "city-controls" }, action("Walk there", () => play("visit")), message, post, steer, ready, merge);
  const controls = el("div", { class: "city-controls" },
    el("p", { class: "muted" }, "Tap to walk. Blue is you, orange is your target. Watch the big screen as you move."),
    map, target, pages, actions, action("Leave City", () => play("leave")));
  city.append(el("h2", {}, "City simulation"), joinCity, feedback, controls);
  map.addEventListener("click", e => {
    const [x, z, right, bottom] = game.bounds, rect = map.getBoundingClientRect();
    play("walk", { x: x + (right - x) * (e.clientX - rect.left) / rect.width, z: z + (bottom - z) * (e.clientY - rect.top) / rect.height });
  });
  map.addEventListener("keydown", e => {
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    play("walk", { x: game.position[0] + step[0], z: game.position[1] + step[1] });
  });
  function drawCity() {
    if (!game?.actor) return;
    const item = game.targets.find(t => t.id === target.value);
    actions.hidden = !item;
    ready.hidden = !item?.draft;
    merge.hidden = !item || item.task || item.draft;
    merge.disabled = !item?.ready;
    merge.textContent = item?.ready ? "Merge PR" : "Merge blocked";
    post.hidden = !!item?.task;
    steer.hidden = !item?.task;
    const [x, z, right, bottom] = game.bounds, ctx = map.getContext("2d");
    ctx.clearRect(0, 0, map.width, map.height);
    const dot = ([a, b], radius, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc((a - x) * map.width / (right - x), (b - z) * map.height / (bottom - z), radius, 0, 2 * Math.PI);
      ctx.fill();
    };
    for (const t of game.targets) if (t.point) dot(t.point, 7, "#9198a1");
    if (item?.point) dot(item.point, 15, "#f0883e");
    dot(game.position, 11, "#4493f8");
  }
  function cityEvent(event) {
    if (event.ch !== "city-play") return;
    if (event.closed || event.open) {
      game = null;
      city.hidden = !event.open;
      controls.hidden = true;
      joinCity.hidden = false;
      feedback.textContent = "Actions only affect this simulation.";
      message.value = "";
      return;
    }
    for (const frame of event.data) {
      const update = JSON.parse(frame);
      if (update.moving) {
        if (game?.actor === update.moving) { game.position = update.position; drawCity(); }
        continue;
      }
      const old = target.value;
      game = update;
      if (game.message) feedback.textContent = game.message;
      joinCity.hidden = !!game.actor;
      controls.hidden = !game.actor;
      target.replaceChildren(el("option", { value: "" }, game.targets.length ? "Choose PR or Copilot task" : "No active PRs or tasks"),
        ...game.targets.map(t => el("option", { value: t.id }, t.label)));
      if (game.targets.some(t => t.id === old)) target.value = old;
      pages.hidden = game.pages < 2;
      previous.disabled = !game.page;
      next.disabled = game.page + 1 >= game.pages;
      drawCity();
    }
  }

  function render() {
    if (!state) return;
    const { you, activity, slide, count } = state;
    clearInterval(ticker);
    const head = el("div", { class: "bar" }, el("span", { class: "who" }, avatar(you), el("b", {}, display(you))), el("span", {}, `${count} in the room · `, el("b", {}, `${you.score}`), " pts"));
    const follow = slide && el("p", { class: "follow", "aria-label": `Slide ${slide.index + 1} of ${slide.total}${slide.title ? `: ${slide.title}` : ""}` },
      `Slide ${slide.index + 1}/${slide.total}`, slide.title ? " · " : "", slide.title ? el("b", {}, slide.title) : null);
    const body = activity ? activityView(activity, you)
      : [el("h1", {}, "You're in!"), el("p", { class: "muted" }, "Follow along on the big screen. Questions appear here when they open.")];
    if (notice) body.push(el("p", { class: "notice error", role: "alert" }, notice));
    app.replaceChildren(head, follow, ...body, city, el("div", { class: "spacer" }), el("button", { class: "link", type: "button", on: { click: leave } }, "Leave the room"));
    tick();
  }

  function stop() {
    roomPost = null;
    city.hidden = true;
    game = null;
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
      const res = await roomTransport("/api/events?pipe=city-play", token, mine.signal);
      if (mine.signal.aborted) return;
      if (res.status === 401) return joinScreen(state ? "Your session ended; join again." : undefined);
      if (!res.ok || !res.body) throw new Error(`events ${res.status}`);
      roomPost = res.post;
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
          if (type === "pipe" && data) cityEvent(JSON.parse(data));
          if (type === "message" && data) {
            const next = JSON.parse(data);
            if (!state || !(next.version < state.version)) [state, anchor] = [next, performance.now()];
            if (!busy) render();
          }
        }
      }
    } catch (error) {
      if (mine.signal.aborted) return;
    }
    if (controller !== mine) return;
    roomPost = null;
    if (state) notice = "Reconnecting…";
    render();
    setTimeout(() => { if (controller === mine) connect(); }, retry);
    retry = Math.min(retry * 2, 10_000);
  }

  if (store.get(TOKEN)) connect();
  else if (store.get(KEY)) joinScreen();
  else joinScreen("Scan the QR code on the big screen, or enter the join code shown under it.");
}

// shownLeft and SHAPES travel as source text beside phone(): the countdown math is the server's own.
export const JS = `"use strict";\nconst shownLeft = ${shownLeft};\nconst SHAPES = ${JSON.stringify(SHAPES)};\n(${phone})();\n${roomTransport}\n`;
