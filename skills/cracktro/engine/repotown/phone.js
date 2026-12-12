"use strict";
const token = sessionStorage.getItem("cracktro.room.token");
if (token) sessionStorage.setItem("repotown.room.token", token);
else sessionStorage.removeItem("repotown.room.token");
(function phone() {
  "use strict";
  const KEY = "repotown.room.key", TOKEN = "repotown.room.token";
  const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
  // Anonymous names (room/server.mjs ANONYMOUS): no GitHub lookup, shown with the room's mascot image.
  const ANONYMOUS = ["mona", "ducky"];
  const display = you => (you.anonymous ? you.login.charAt(0).toUpperCase() + you.login.slice(1) : `@${you.login}`);
  const app = document.getElementById("app");
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  let state = null, controller = null, retry = 1000, notice = null, busy = false;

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
    const res = roomPost && path === "/api/send"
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

  async function leave() {
    try { await api("/api/leave"); } catch { /* already gone */ }
    endScreen("Thanks for taking part.");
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
    const { you, count } = state;
    const head = el("div", { class: "bar" }, el("span", { class: "who" }, avatar(you), el("b", {}, display(you))), el("span", {}, `${count} in the room`));
    const body = [];
    if (notice) body.push(el("p", { class: "notice error", role: "alert" }, notice));
    app.replaceChildren(head, ...body, city, el("div", { class: "spacer" }), el("button", { class: "link", type: "button", on: { click: leave } }, "Leave the room"));
  }

  function stop() {
    roomPost = null;
    city.hidden = true;
    game = null;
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
            if (!state || !(next.version < state.version)) state = next;
            render();
          }
        }
      }
    } catch {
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
})();
async function roomTransport(url, token, signal, request = globalThis.fetch, Socket = globalThis.WebSocket) {
  const target = new URL(url, globalThis.location?.href);
  const headers = { authorization: `Bearer ${token}` };
  /** @type {RequestInit} */
  const options = { headers, signal, cache: "no-store", credentials: "omit" };
  const encode = new TextEncoder();
  const post = (op, body) => request(new URL(op, target).href, { ...options, method: "POST",
    headers: { ...headers, "content-type": "application/json" }, body });
  const timeout = 4000;
  signal.throwIfAborted();
  if (Socket && /^https?:$/.test(target.protocol)) {
    const connection = await new Promise(resolve => {
      const address = new URL(target);
      address.protocol = target.protocol === "https:" ? "wss:" : "ws:";
      let ws;
      try { ws = new Socket(address.href); } catch { return resolve(null); }
      let stream, ready = false, ended = false, seq = 0;
      const pending = new Map();
      const body = new ReadableStream({ start(c) { stream = c; } });
      function stop() {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", stop);
        ws.close();
        stream.close();
        for (const { reject } of pending.values()) reject(new Error("Room socket closed"));
        pending.clear();
        resolve(null);
      }
      let timer = setTimeout(stop, timeout);
      signal.addEventListener("abort", stop, { once: true });
      ws.onopen = () => { if (!ended) ws.send(token); };
      ws.onclose = ws.onerror = stop;
      ws.onmessage = ({ data }) => {
        if (ended) return;
        if (typeof data !== "string") return stop();
        if (data.startsWith("{")) {
          let reply;
          try { reply = JSON.parse(data); } catch { return stop(); }
          if (!Number.isInteger(reply?.status) || reply.status < 200 || reply.status > 599) return stop();
          const { id, status, result, retry } = reply;
          const response = new Response(JSON.stringify(result), { status, headers: retry ? { "Retry-After": retry } : {} });
          if (!ready) { resolve(response); return stop(); }
          pending.get(id)?.resolve(response);
          pending.delete(id);
          return;
        }
        if (!ready && !data.startsWith("retry:")) return stop();
        clearTimeout(timer);
        timer = setTimeout(stop, 45000);
        stream.enqueue(encode.encode(data));
        if (ready) return;
        ready = true;
        resolve({ ok: true, status: 200, body, post(op, text) {
          return new Promise((resolve, reject) => {
            if (ended || ws.readyState !== 1) return reject(new Error("Room socket closed"));
            const id = ++seq;
            ws.send(`${id} ${op}\n${text}`);
            pending.set(id, { resolve, reject });
          });
        } });
      };
    });
    if (connection) return connection;
    signal.throwIfAborted();
  }

  // A buffering proxy can return SSE headers without ever delivering the first event.
  const sse = new AbortController();
  const abort = () => sse.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeout);
  try {
    const response = await request(target.href, { ...options, headers: { ...headers, accept: "text/event-stream" }, signal: sse.signal });
    if (!response.ok && ![405, 406, 500, 501, 502, 504].includes(response.status)) return response;
    const type = response.headers.get("content-type");
    if (response.ok && response.body && (!type || type.startsWith("text/event-stream"))) {
      const reader = response.body.getReader();
      const first = await reader.read();
      if (!first.done) {
        const body = new ReadableStream({
          start(c) { c.enqueue(first.value); },
          async pull(c) {
            const next = await reader.read();
            if (next.done) c.close();
            else c.enqueue(next.value);
          },
        });
        return { ok: true, status: 200, body, post };
      }
    }
  } catch (error) {
    if (signal.aborted) throw error;
  } finally {
    clearTimeout(timer);
  }
  sse.abort();
  signal.removeEventListener("abort", abort);
  signal.throwIfAborted();
  let key = "new";
  const poll = () => request(target.href, { ...options, headers: { ...headers, "X-Room-Poll": key } });
  const first = await poll();
  if (!first.ok) return first;
  key = first.headers.get("X-Room-Poll");
  if (!key) throw new Error("Room long polling unavailable");
  signal.addEventListener("abort", () => {
    request(target.href, { ...options, signal: undefined, headers: { ...headers, "X-Room-Poll": key, "X-Room-Close": "1" } })
      .catch(() => { /* disconnected subscriptions expire on the server */ });
  }, { once: true });
  const body = new ReadableStream({
    async start(c) { c.enqueue(encode.encode(await first.text())); },
    async pull(c) {
      const response = await poll();
      if (!response.ok) throw new Error(`Room poll failed (${response.status})`);
      c.enqueue(encode.encode(await response.text()));
    },
  });
  return { ok: true, status: 200, body, post };
}
