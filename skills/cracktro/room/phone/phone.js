// Participant page for the Cracktro live room (served by room/server.mjs). Builds DOM with textContent only.
(function () {
  "use strict";
  const KEY = "cracktro.room.key", TOKEN = "cracktro.room.token";
  const MARKS = ["▲", "◆", "●", "■", "★", "⬟"];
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

  function joinScreen(message) {
    stop();
    state = null;
    const hasKey = Boolean(store.get(KEY));
    const nick = el("input", { name: "nick", autocomplete: "nickname", maxlength: 24, required: true, enterkeyhint: "go", autocapitalize: "words", spellcheck: "false" });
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
            const joined = await api("/api/join", code ? { code: code.value, nick: nick.value } : { key: store.get(KEY), nick: nick.value });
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
    el("label", {}, "Nickname", nick),
    code && el("label", {}, "6-character join code from the big screen", code),
    submit);
    app.replaceChildren(
      el("h1", {}, "Join the room"),
      el("p", { class: "muted" }, "Pick a nickname. It shows on the big screen."),
      message && el("p", { class: "notice error", role: "alert" }, message),
      form,
    );
    nick.focus();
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
    const head = el("div", { class: "bar" }, el("span", {}, "You are ", el("b", {}, you.nick)), el("span", {}, `${count} in the room · `, el("b", {}, `${you.score}`), " pts"));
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
})();
