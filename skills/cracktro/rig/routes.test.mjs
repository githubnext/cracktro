import assert from "node:assert/strict";
import { test } from "node:test";
import { batches } from "./routes.mjs";

test("bounded Rig batches keep successful siblings and identify a missing reply", async () => {
  const sizes = [];
  const parallel = tasks => {
    sizes.push(tasks.length);
    return Promise.all(tasks.map(task => task()));
  };
  const slides = Array.from("abcdef", id => ({ id }));
  const results = await batches(slides, parallel, async slide => slide.id === "b" ? null : slide.id);
  assert.deepEqual(sizes, [4, 2]);
  assert.deepEqual(results.map(result => result.id), [..."abcdef"]);
  assert.deepEqual(results[1], { id: "b", blocked: true });
  assert.equal(results[5].reply, "f");
});

test("duplicate ownership fails before dispatch and an empty repair list costs no calls", async () => {
  await assert.rejects(batches([{ id: "a" }, { id: "a" }], assert.fail, assert.fail), /distinct/);
  assert.deepEqual(await batches([], assert.fail, assert.fail), []);
});
