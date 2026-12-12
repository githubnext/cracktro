// Join rate limits on the participant listener (one address gets a small burst, while a --room-url tunnel, where every
// phone arrives from loopback, falls back to the room-wide limit only), the typed join code and its wrong-guess budget,
// the preview's token-free room status, kicking, the pipe that relays opaque frames between the presenter and
// participants, and the room server's lack of file-system access.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { startPreview } from "../serve.mjs";
import { CODE, LIMITS, createRoom, normalizeCode, startRoom } from "./server.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

const join = (port, host, key, nick) => new Promise((resolve, reject) => {
  const body = JSON.stringify({ key, nick });
  const req = request({ host: "127.0.0.1", port, method: "POST", path: "/api/join", headers: { host, "content-type": "application/json", "content-length": Buffer.byteLength(body) } }, res => {
    res.resume();
    res.on("end", () => resolve(res.statusCode));
  });
  req.on("error", reject);
  req.end(body);
});

test("joins through the tunnel host skip the per-address limit; direct joins from one address do not", async () => {
  const live = await startRoom({ host: "127.0.0.1", port: 0, url: "https://room.example.test" });
  try {
    const port = live.server.address().port, key = live.room.joinKey();
    const tunneled = [];
    for (let i = 0; i < 30; i++) tunneled.push(await join(port, "room.example.test", key, `t${i}`));
    assert.deepEqual(new Set(tunneled), new Set([200]), "30 phones behind the tunnel all join");
    const direct = [];
    for (let i = 0; i < 30; i++) direct.push(await join(port, `localhost:${port}`, key, `d${i}`));
    assert.ok(direct.includes(429), "one direct address is throttled after its burst");
    assert.equal(direct.indexOf(429), direct.lastIndexOf(200) + 1, "throttling starts once the burst is spent");
  } finally {
    live.server.close();
  }
});

const fail403 = (fn, pattern) => assert.throws(fn, e => e.status === 403 && pattern.test(e.message));
// a well-formed code that is not the room's current one
const wrong = code => (code[0] === "A" ? "B" : "A") + code.slice(1);

test("a typed 6-character code joins in any case and with spaces or dashes", () => {
  assert.equal(normalizeCode(" ab3-x9z "), "AB3X9Z");
  assert.equal(normalizeCode("AB3X9"), "");
  assert.equal(normalizeCode("AB3X9Z!"), "");
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000) });
  try {
    const code = room.joinCode();
    assert.match(code, new RegExp(`^[${CODE.alphabet}]{${CODE.length}}$`));
    assert.equal(room.state().join.code, code);
    const typed = `${code.slice(0, 3).toLowerCase()}-${code.slice(3)}`;
    assert.equal(room.join({ code: typed, nick: "Ada" }, null).nick, "Ada");
    fail403(() => room.join({ code: wrong(code), nick: "Bob" }, null), /not valid/);
    fail403(() => room.join({ key: code, nick: "Bob" }, null), /link is not valid/);
  } finally {
    room.close();
  }
});

test("wrong typed codes rotate the code, then pause typed joins until the presenter renews it", () => {
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000) });
  try {
    const first = room.joinCode();
    for (let i = 1; i < CODE.guesses; i++) fail403(() => room.join({ code: wrong(first), nick: "x" }, null), /not valid/);
    assert.equal(room.joinCode(), first, "the code survives fewer than CODE.guesses misses");
    fail403(() => room.join({ code: wrong(first), nick: "x" }, null), /not valid/);
    assert.notEqual(room.joinCode(), first, "the budget's last miss rotates the code");
    fail403(() => room.join({ code: first, nick: "x" }, "198.51.100.7"), /not valid/);
    assert.equal(room.join({ code: room.joinCode(), nick: "Ada" }, null).nick, "Ada");

    // the stale code above already spent one guess against this code
    for (let i = 1; i < CODE.rotations * CODE.guesses; i++) fail403(() => room.join({ code: wrong(room.joinCode()), nick: "x" }, null), /not valid/);
    assert.equal(room.state().join.paused, true);
    fail403(() => room.join({ code: room.joinCode(), nick: "Bob" }, null), /paused/);
    assert.equal(room.join({ key: room.joinKey(), nick: "Cy" }, null).nick, "Cy", "the QR link still joins");

    const key = room.joinKey();
    room.command({ op: "rotate" });
    assert.equal(room.state().join.paused, false);
    assert.notEqual(room.joinKey(), key);
    assert.equal(room.join({ code: room.joinCode(), nick: "Bob" }, null).nick, "Bob");
  } finally {
    room.close();
  }
});

test("the preview's room status needs no token and carries no secrets", async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  try {
    const api = new URL("/.cracktro/room/api/", preview.url);
    const status = await fetch(new URL("status", api));
    assert.equal(status.status, 200);
    assert.deepEqual(await status.json(), { room: true, count: 0 });
    assert.equal((await fetch(new URL("state", api))).status, 401);
    assert.equal((await fetch(new URL("status", api), { method: "POST" })).status, 401);
  } finally {
    preview.server.close();
  }
});

test("kicking a participant renews the join key and code so the kicked phone cannot join again", () => {
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000) });
  try {
    const key = room.joinKey(), code = room.joinCode();
    const rogue = room.join({ key, nick: "Rogue" }, null);
    room.join({ code, nick: "Ada" }, null);
    room.command({ op: "kick", participant: rogue.id });
    assert.deepEqual(room.state().participants.map(p => p.nick), ["Ada"], "others stay in");
    fail403(() => room.join({ key, nick: "Rogue" }, null), /link is not valid/);
    fail403(() => room.join({ code, nick: "Rogue" }, null), /not valid/);
    assert.equal(room.join({ key: room.joinKey(), nick: "Bob" }, null).nick, "Bob", "the new QR link joins");
  } finally {
    room.close();
  }
});

test("the room server and everything it imports never touch the file system", async () => {
  const seen = new Set(), queue = [new URL("./server.mjs", import.meta.url)];
  while (queue.length) {
    const url = queue.pop();
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    const source = readFileSync(url, "utf8");
    assert.doesNotMatch(source, /\bimport\s*\(|\brequire\s*\(|process\.binding|createRequire/, `${url.pathname} loads modules dynamically`);
    for (const [, spec] of source.matchAll(/^\s*(?:import|export)\b[^"'`;]*?from\s*["']([^"']+)["']/gm)) {
      assert.doesNotMatch(spec, /^(node:)?fs(\/|$)/, `${url.pathname} imports ${spec}`);
      if (spec.startsWith(".")) queue.push(new URL(spec, url));
      else assert.match(spec, /^node:(crypto|http|https|os)$/, `${url.pathname} imports ${spec}`);
    }
  }
  assert.ok(seen.size >= 3, "server.mjs, qr.mjs and phone/page.mjs are checked");

  const live = await startRoom({ host: "127.0.0.1", port: 0 });
  try {
    const base = `http://localhost:${live.server.address().port}`;
    const page = await fetch(`${base}/`);
    assert.match(page.headers.get("content-type"), /^text\/html/);
    assert.match(await page.text(), /<script src="\/phone\.js"><\/script>/);
    const script = await (await fetch(`${base}/phone.js`)).text();
    assert.doesNotThrow(() => new Function(script), "the phone script parses");
    assert.match(script, /^"use strict";\n\(function phone\(\)/);
    assert.equal((await fetch(`${base}/phone.css`)).status, 200);
    assert.equal((await fetch(`${base}/server.mjs`)).status, 404);
  } finally {
    live.server.close();
  }
});

/** Reads a server-sent event stream: next() resolves to the next { type, data } event. */
async function events(url, headers) {
  const controller = new AbortController();
  const res = await fetch(url, { headers, signal: controller.signal });
  if (!res.ok) {
    controller.abort();
    return { status: res.status, error: (await res.json().catch(() => ({}))).error };
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(), queue = [], waiting = [];
  (async () => {
    let buffer = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        for (let at; (at = buffer.indexOf("\n\n")) >= 0;) {
          const block = buffer.slice(0, at);
          buffer = buffer.slice(at + 2);
          let type = "message", data = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) type = line.slice(6).trim();
            else if (line.startsWith("data:")) data += line.slice(5).trim();
          }
          if (data) (waiting.shift() || (e => queue.push(e)))({ type, data: JSON.parse(data) });
        }
      }
    } catch {}
    for (const w of waiting.splice(0)) w(null);
  })();
  return {
    status: res.status,
    next: () => (queue.length ? Promise.resolve(queue.shift()) : new Promise(r => waiting.push(r))),
    async pipe() { for (let e; (e = await this.next());) if (e.type === "pipe") return e.data; return null; },
    close: () => controller.abort(),
  };
}

test("the pipe relays frames between the presenter window that owns a channel and participants", async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  const open = [];
  try {
    const api = new URL("/.cracktro/room/api/", preview.url), host = { authorization: `Bearer ${preview.room.room.hostToken}` };
    const phone = `http://127.0.0.1:${preview.room.server.address().port}`;
    const post = (url, headers, body) => fetch(url, { method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
    const ada = preview.room.room.join({ key: preview.room.room.joinKey(), nick: "Ada" }, null), as = { authorization: `Bearer ${ada.token}` };

    assert.equal((await post(`${phone}/api/send`, as, { ch: "city", data: ["x"] })).status, 409, "send needs a subscribed stream");
    const mine = await events(`${phone}/api/events?pipe=city`, as);
    open.push(mine);
    assert.equal((await mine.next()).type, "message", "the participant view comes first");
    assert.equal((await post(`${phone}/api/send`, as, { ch: "city", data: ["x"] })).status, 409, "nobody owns the channel yet");

    const owner = await events(`${new URL("events", api)}?pipe=city`, host);
    open.push(owner);
    await owner.next();
    assert.equal((await events(`${new URL("events", api)}?pipe=city`, host)).status, 409, "one presenter stream owns a channel");
    assert.equal((await events(`${new URL("events", api)}?pipe=City`, host)).status, 400);

    assert.equal((await post(`${phone}/api/send`, as, { ch: "city", data: ["hello", "again"] })).status, 200);
    assert.deepEqual(await owner.pipe(), { ch: "city", from: ada.id, data: ["hello", "again"] });
    for (const bad of [{ ch: "city", data: [] }, { ch: "city", data: [1] }, { ch: "city", data: Array(LIMITS.pipeFrames + 1).fill("x") }]) {
      assert.equal((await post(`${phone}/api/send`, as, bad)).status, 400);
    }

    const reply = await post(new URL("pipe", api), host, { ch: "city", messages: [[ada.id, "hi"], ["p999", "lost"], [ada.id, "there"]] });
    assert.deepEqual(await reply.json(), { sent: 2, gone: ["p999"] });
    assert.deepEqual(await mine.pipe(), { ch: "city", data: ["hi", "there"] });
    assert.equal((await post(new URL("pipe", api), {}, { ch: "city", messages: [] })).status, 401, "the presenter token is required");

    mine.close();
    assert.deepEqual(await owner.pipe(), { ch: "city", from: ada.id, closed: true }, "the owner learns the participant left the channel");
    const again = await events(`${phone}/api/events?pipe=city`, as);
    open.push(again);
    await again.next();
    owner.close();
    assert.deepEqual(await again.pipe(), { ch: "city", closed: true }, "participants learn the owner is gone");

    const next = await events(`${new URL("events", api)}?pipe=city`, host);
    open.push(next);
    await next.next();
    preview.room.room.command({ op: "kick", participant: ada.id });
    assert.deepEqual(await next.pipe(), { ch: "city", from: ada.id, closed: true }, "a kicked participant leaves the channel");
  } finally {
    for (const e of open) e.close?.();
    preview.server.close();
  }
});
