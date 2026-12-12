// Join rate limits on the participant listener: one address gets a small burst, while a --room-url tunnel (every phone
// arrives from loopback) falls back to the room-wide limit only.
import assert from "node:assert/strict";
import { request } from "node:http";
import { test } from "node:test";
import { startRoom } from "./server.mjs";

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
