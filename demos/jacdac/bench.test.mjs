import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { createBench } from "./public/bench.mjs";
import { padauk } from "./public/padauk.mjs";

async function until(predicate) {
  for (let i = 0; i < 60; i++) {
    if (predicate()) return;
    await delay(25);
  }
  assert.fail("Timed out waiting for a JDOM advertisement or report");
}

test("official providers advertise, transact, and rebind a role on unplug", async t => {
  const bench = createBench();
  t.after(() => bench.dispose());
  bench.toggle("temperature");
  bench.toggle("lamp");
  bench.toggle("button");
  await until(() => bench.binding("ambient") && bench.binding("indicator") && bench.binding("trigger"));
  const original = bench.binding("ambient");
  assert.equal(original.name, "Thermometer A");
  bench.temperature("temperature", 31);
  const value = await bench.read(true);
  assert.ok(Math.abs(value - 31) < 1, `simulated temperature: ${value}`);
  const read = bench.trace.find(packet => packet.type === "Read" && packet.ack);
  assert.equal(read.raw.length, 16);
  assert.ok(bench.trace.some(packet => packet.type === "ACK" && packet.code === read.crc));
  assert.ok(bench.trace.some(packet => packet.type === "Report" && packet.raw.length === 20));
  await bench.lamp(true);
  assert.ok(bench.trace.some(packet => packet.type === "Write" && packet.endpoint === "Lamp"));
  await bench.ping();
  assert.ok(bench.trace.some(packet => packet.type === "Command" && packet.service === "Control"));
  await bench.press(true);
  await bench.press(false);
  assert.ok(bench.trace.some(packet => packet.type === "Event" && packet.endpoint === "Button"));
  bench.toggle("button");
  bench.toggle("spare");
  await until(() => bench.devices.some(device => device.name === "Thermometer B"));
  assert.match(bench.swapAmbient(), /Thermometer A.*Thermometer B/);
  assert.equal(bench.binding("ambient").name, "Thermometer B");
  assert.notEqual(bench.binding("ambient").id, original.id);
  bench.toggle("spare");
  assert.equal(bench.binding("ambient"), undefined);
  bench.toggle("temperature");
  await until(() => bench.binding("ambient"));
  assert.equal(bench.binding("ambient").id, original.id);
  bench.clear();
  assert.equal(bench.trace.length, 0);
  assert.deepEqual(bench.counters, { frames: 0, octets: 0 });
});

test("firmware teaching model coalesces repeated requests and reuses the buffer", () => {
  const model = padauk();
  model.receive("temperature", false);
  model.receive("temperature", false);
  model.receive("variant", true);
  assert.deepEqual(model.state(), { phase: 1, pending: 3, ack: true, requests: 3, built: undefined });
  model.advance();
  assert.equal(model.receive("announce", false), false);
  model.advance();
  assert.equal(model.state().built, "ACK (latched CRC)");
  for (let i = 0; i < 4; i++) model.advance();
  assert.equal(model.state().built, "temperature");
  assert.equal(model.state().pending, 2);
  for (let i = 0; i < 6; i++) model.advance();
  assert.equal(model.state().phase, 0);
});
