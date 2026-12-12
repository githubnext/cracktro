// Join rate limits on the participant listener (one address gets a small burst, while a --room-url tunnel, where every
// phone arrives from loopback, falls back to the room-wide limit only), the typed join code and its wrong-guess budget,
// the preview's token-free room status, kicking, GitHub usernames (resolved by the phone or by the gh lookup, never
// twice in the room), the anonymous mascot names, and the room server's lack of file-system access.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { startPreview } from "../serve.mjs";
import { CODE, createRoom, normalizeCode, normalizeLogin, startRoom } from "./server.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

const join = (port, host, key, login) => new Promise((resolve, reject) => {
  const body = JSON.stringify({ key, login, resolved: true });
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

const failWith = (status, promise, pattern) => assert.rejects(promise, e => e.status === status && pattern.test(e.message));
const fail403 = (promise, pattern) => failWith(403, promise, pattern);
// joins as a login the phone already resolved on api.github.com
const as = login => ({ login, resolved: true });
// a well-formed code that is not the room's current one
const wrong = code => (code[0] === "A" ? "B" : "A") + code.slice(1);

test("a typed 6-character code joins in any case and with spaces or dashes", async () => {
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
    assert.equal((await room.join({ code: typed, ...as("Ada") }, null)).login, "Ada");
    await fail403(room.join({ code: wrong(code), ...as("Bob") }, null), /not valid/);
    await fail403(room.join({ key: code, ...as("Bob") }, null), /link is not valid/);
  } finally {
    room.close();
  }
});

test("wrong typed codes rotate the code, then pause typed joins until the presenter renews it", async () => {
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000) });
  try {
    const first = room.joinCode();
    for (let i = 1; i < CODE.guesses; i++) await fail403(room.join({ code: wrong(first), ...as("x") }, null), /not valid/);
    assert.equal(room.joinCode(), first, "the code survives fewer than CODE.guesses misses");
    await fail403(room.join({ code: wrong(first), ...as("x") }, null), /not valid/);
    assert.notEqual(room.joinCode(), first, "the budget's last miss rotates the code");
    await fail403(room.join({ code: first, ...as("x") }, "198.51.100.7"), /not valid/);
    assert.equal((await room.join({ code: room.joinCode(), ...as("Ada") }, null)).login, "Ada");

    // the stale code above already spent one guess against this code
    for (let i = 1; i < CODE.rotations * CODE.guesses; i++) await fail403(room.join({ code: wrong(room.joinCode()), ...as("x") }, null), /not valid/);
    assert.equal(room.state().join.paused, true);
    await fail403(room.join({ code: room.joinCode(), ...as("Bob") }, null), /paused/);
    assert.equal((await room.join({ key: room.joinKey(), ...as("Cy") }, null)).login, "Cy", "the QR link still joins");

    const key = room.joinKey();
    room.command({ op: "rotate" });
    assert.equal(room.state().join.paused, false);
    assert.notEqual(room.joinKey(), key);
    assert.equal((await room.join({ code: room.joinCode(), ...as("Bob") }, null)).login, "Bob");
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
    const mona = await fetch(new URL("/avatars/mona.jpg", `http://127.0.0.1:${preview.room.server.address().port}/`));
    assert.equal(mona.status, 200);
    assert.equal(mona.headers.get("content-type"), "image/jpeg");
    assert.deepEqual(Buffer.from(await mona.arrayBuffer()), readFileSync(new URL("../engine/assets/avatars/mona.jpg", import.meta.url)));
  } finally {
    preview.server.close();
  }
});

test("kicking a participant renews the join key and code so the kicked phone cannot join again", async () => {
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000) });
  try {
    const key = room.joinKey(), code = room.joinCode();
    const rogue = await room.join({ key, ...as("Rogue") }, null);
    await room.join({ code, ...as("Ada") }, null);
    room.command({ op: "kick", participant: rogue.id });
    assert.deepEqual(room.state().participants.map(p => p.login), ["Ada"], "others stay in");
    await fail403(room.join({ key, ...as("Rogue") }, null), /link is not valid/);
    await fail403(room.join({ code, ...as("Rogue") }, null), /not valid/);
    assert.equal((await room.join({ key: room.joinKey(), ...as("Bob") }, null)).login, "Bob", "the new QR link joins");
  } finally {
    room.close();
  }
});

test("participants join with a GitHub username, resolved by the phone or the gh lookup, and only once", async () => {
  assert.equal(normalizeLogin(" @Octo-Cat "), "Octo-Cat");
  for (const bad of ["", "-a", "a-", "a--b", "a_b", "<img src=x>", "a".repeat(40)]) assert.equal(normalizeLogin(bad), "", bad);
  const asked = [];
  const lookup = async login => {
    asked.push(login);
    if (login === "down") throw new Error("gh: rate limited");
    return { "octocat": { login: "octocat", type: "User" }, "github": { login: "github", type: "Organization" } }[login.toLowerCase()] ?? null;
  };
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000), lookup });
  try {
    const key = room.joinKey();
    const ada = await room.join({ key, login: "@Ada", resolved: true }, null);
    assert.deepEqual([ada.login, ada.avatar], ["Ada", "https://avatars.githubusercontent.com/Ada?s=96"]);
    assert.deepEqual(asked, [], "a login the phone resolved is not looked up again");
    await failWith(409, room.join({ key, login: "ADA", resolved: true }, null), /@ADA is already in the room/);

    assert.equal((await room.join({ key, login: "OCTOCAT" }, null)).login, "octocat", "the lookup gives the canonical case");
    await failWith(409, room.join({ key, login: "OctoCat" }, null), /already in the room/);
    await failWith(404, room.join({ key, login: "ghost-user" }, null), /No GitHub user named @ghost-user/);
    await failWith(400, room.join({ key, login: "github" }, null), /organization/);
    await failWith(503, room.join({ key, login: "down" }, null), /try again/);
    await failWith(400, room.join({ key, login: "<img src=x onerror=x>", resolved: true }, null), /github\.com username/);
    assert.deepEqual(asked, ["OCTOCAT", "ghost-user", "github", "down"], "existing participants are refused before any lookup");

    assert.deepEqual(room.state().participants.map(p => [p.login, p.avatar]), [
      ["Ada", "https://avatars.githubusercontent.com/Ada?s=96"], ["octocat", "https://avatars.githubusercontent.com/octocat?s=96"]]);
  } finally {
    room.close();
  }
  const offline = createRoom({ join: "http://192.0.2.1:4330/" });
  try {
    await failWith(503, offline.join({ key: offline.joinKey(), login: "octocat" }, null), /GitHub username/);
  } finally {
    offline.close();
  }
});

test("anyone may join as mona or ducky, any number of times, without a GitHub lookup", async () => {
  const asked = [];
  let t = 0;
  const room = createRoom({ join: "http://192.0.2.1:4330/", now: () => (t += 60_000), lookup: async login => { asked.push(login); return null; } });
  try {
    const key = room.joinKey();
    const first = await room.join({ key, login: "Mona" }, null);
    assert.deepEqual([first.login, first.avatar, first.anonymous], ["mona", null, true]);
    await room.join({ key, login: "@mona" }, null);
    await room.join({ key, login: "DUCKY", resolved: true }, null);
    await room.join({ key, login: "ada", resolved: true }, null);
    assert.deepEqual(asked, [], "anonymous names are never looked up");
    assert.deepEqual(room.state().participants.map(p => [p.login, p.avatar, p.anonymous]), [
      ["mona", null, true], ["mona", null, true], ["ducky", null, true], ["ada", "https://avatars.githubusercontent.com/ada?s=96", false]]);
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

test("the gh lookup rejects when gh can't run and skips malformed logins", async () => {
  const { ghLookup } = await import("./github.mjs");
  const lookup = ghLookup({ gh: "/nonexistent/gh" });
  assert.equal(await lookup("a--b"), null);
  await assert.rejects(lookup("octocat"), /not installed/);
});
