import assert from "node:assert/strict";
import { test } from "node:test";
import { atlasLayout, atlasPixels, descriptor, dimensions, index, MIXED, OWNER, packDense, SLOT, tileCell, tileIndex } from "./voxel-bricks.js";

test("8 cubed maps bijectively to four by two slices, with adjacent channels", () => {
  const raw = new Uint8Array(1024);
  for (let i = 0; i < 512; i++) {
    const xyz = tileCell(i);
    assert.equal(tileIndex(...xyz), i);
    const offset = index(...xyz, [8,8,8]) * 2;
    raw[offset] = 1 + (i >> 8);
    raw[offset + 1] = i & 255;
  }
  const { data } = packDense(dimensions([8,8,8], 2), 2, raw);
  for (let i = 0; i < 512; i++) assert.equal((data[i*2]-1)*256 + data[i*2+1], i);
});

test("unsigned page descriptors leave material ids and the owner flag unambiguous", () => {
  for (const slot of [0, 255, 256, SLOT]) for (const owner of [0, 1]) {
    const word = descriptor(slot, owner);
    assert.equal(word, (new Uint32Array([word]))[0]);
    assert.ok(word & MIXED);
    assert.equal(+(!!(word & OWNER)), owner);
    assert.equal(word & SLOT, slot);
  }
  for (const bad of [-1, SLOT + 1, .1]) assert.throws(() => descriptor(bad), /slot/);
});

test("empty, uniform, duplicate and edge bricks classify without false-empty macrocells", () => {
  const size = [73,8,8], data = new Uint8Array(73*64);
  for (let i = 0; i < 64; i++) data.fill(2, i*73, i*73 + 8);
  data[8] = data[16] = 1; data[72] = 2;
  const result = packDense(dimensions(size), 2, data);
  assert.deepEqual([...result.pages], [2, descriptor(0), descriptor(0), 0,0,0,0,0,0,descriptor(1)]);
  assert.deepEqual([...result.macros], [1,0,1]);
  assert.equal(result.resident, 2);
  assert.equal(result.mixed, 3);
  assert.equal(result.uniform, 1);
  assert.throws(() => packDense(dimensions(size), 1, data), /palette/);
  const story = packDense(dimensions([8,8,8], 2), 1, new Uint8Array(1024).fill(1));
  assert.equal(story.pages[0], descriptor(0));
});

test("atlas respects integer formats, padded rows, dimensions and byte budgets", () => {
  const size = [64,8,8], data = new Uint8Array(4096);
  for (let i = 0; i < 8; i++) data[i*8] = i+1;
  const prepared = packDense(dimensions(size), 8, data);
  const layout = atlasLayout(prepared, 8, 64);
  const pixels = atlasPixels(prepared, layout);
  assert.deepEqual([layout.width,layout.height,pixels.length], [64,64,4096]);
  for (let i = 0; i < 8; i++) assert.equal(pixels[(i & 1)*32 + (i >> 1)*1024], i+1);
  assert.throws(() => atlasLayout(prepared, 9, 64), /MAX_TEXTURE_SIZE/);
  assert.throws(() => dimensions(size, 2, 512), /budget/);
  const small = dimensions(size, 1, prepared.tableBytes + 7*512);
  assert.throws(() => packDense(small, 8, data), /budget/);
  assert.throws(() => atlasLayout(small, 7, 64), /budget/);
  assert.equal(atlasLayout(small, 7, 256).bytes, 7 * 512);
});
