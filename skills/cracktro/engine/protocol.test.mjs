import assert from "node:assert/strict";
import test from "node:test";
import { sharedBytes, sharedViews } from "./protocol.js";

test("aligned timestamps and two independent banks fill the buffer even for odd capacities", () => {
  for (const capacity of [1, 17, 4096]) {
    const sab = new SharedArrayBuffer(sharedBytes(capacity));
    const { header, times, banks } = sharedViews(sab);
    const views = [header, times, ...banks];
    let end = 0;
    for (const view of views) {
      assert.equal(view.byteOffset, end);
      assert.equal(end % view.BYTES_PER_ELEMENT, 0);
      end += view.byteLength;
    }
    assert.equal(end, sab.byteLength);
    banks[0].fill(1);
    banks[1].fill(2);
    assert.equal(banks[0][capacity - 1], 1);
    assert.deepEqual([...times], [0, 0]);
  }
  assert.throws(() => sharedViews(new SharedArrayBuffer(sharedBytes() - 1)), RangeError);
});
