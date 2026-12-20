import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./rank-extract.js", import.meta.url), "utf8");

// A fake page: one four-step slide whose text depends on reduced motion, as a reducedMotion() variant would.
function page({ reduced = false, source: why = reduced ? "system" : "none", capture = true, finals = {}, flip = false, runtimeEvidence = false } = {}) {
  let cur = -1, motion = { reduced, animationsOff: why === "deck", prefersReduced: why === "system", source: why };
  const slide = id => {
    const s = {
      id,
      step: 0,
      el: {
        innerText: "",
        querySelectorAll: sel => ({ length: sel === "li" ? 2 : 0 }),
        querySelector: selector => runtimeEvidence && selector === ".cr-evb, .evb, .fm-evidence" ? {} : null,
      },
    };
    s.paint = () => (s.el.innerText = motion.reduced ? `${id} reduced` : `${id} step ${s.step}`);
    s.enter = () => ((s.step = 0), s.paint());
    s.onNext = () => s.step < 4 && (s.step++, s.paint(), true);
    return s;
  };
  const slides = [slide("a"), slide("b")];
  const posts = [];
  const deck = {
    slides,
    list: () => slides.map((s, index) => ({ index, id: s.id, heading: s.id.toUpperCase(), group: "dark" })),
    current: () => cur,
    go: i => { if (i !== cur) (cur = i), slides[i].enter(); },
    motionState: () => {
      const m = { ...motion };
      if (flip) motion = { reduced: true, animationsOff: true, prefersReduced: false, source: "deck" };
      return m;
    },
  };
  if (capture)
    deck.capture = async (i, opts = {}) => {
      const s = slides[i];
      while (s.onNext());
      const final = finals[s.id] || "steps";
      const res = { id: s.id, index: i, final, text: `${s.el.innerText}  final\n12% of 3 runs` };
      if (opts.image !== false && final !== "indeterminate") res.image = `data:image/jpeg;base64,${s.id}`;
      s.enter();
      return res;
    };
  const window = { CracktroDeck: { deck: () => deck } };
  const context = vm.createContext({
    window, setTimeout, Promise, Error, Set, Array, String, RegExp,
    fetch: async (url, init) => (posts.push([url, init.body]), { ok: true }),
  });
  vm.runInContext(source, context);
  return { rank: window.CracktroRank, posts };
}

const fast = { settle: 0, step: 0 };
// results come from the page realm: compare them as plain data
const plain = async p => JSON.parse(JSON.stringify(await p));

test("extract records the runtime's final frame, step count and motion state", async () => {
  const { rank } = page({ finals: { b: "indeterminate" } });
  const records = await plain(rank.extract(fast));
  assert.deepEqual(records.map(r => [r.id, r.steps, r.final, r.text.first, r.text.last]), [
    ["a", 4, "steps", "a step 0", "a step 4 final 12% of 3 runs"],
    ["b", 4, "indeterminate", "b step 0", "b step 4 final 12% of 3 runs"],
  ]);
  assert.deepEqual(records[0].motion, { reduced: false, animationsOff: false, prefersReduced: false, source: "none" });
  assert.deepEqual(records[0].numbers, ["4", "12%", "3"]);
});

test("extract detects a runtime-rendered cr-evb evidence button", async () => {
  const records = await plain(page({ runtimeEvidence: true }).rank.extract(fast));
  assert.equal(records[0].evidence, true);
});

test("extract refuses reduced motion unless an accessibility review asks for it", async () => {
  await assert.rejects(page({ reduced: true }).rank.extract(fast), /reduced motion is on \(the system/);
  await assert.rejects(page({ reduced: true, source: "deck" }).rank.extract(fast), /\?motion=1/);
  const records = await plain(page({ reduced: true }).rank.extract({ ...fast, accessibility: true }));
  assert.equal(records[0].text.last, "a reduced final 12% of 3 runs");
  assert.equal(records[0].motion.reduced, true);
});

test("extract stops when motion changes mid-run and when the runtime predates capture", async () => {
  await assert.rejects(page({ flip: true }).rank.extract(fast), /motion changed during the run/);
  await assert.rejects(page({ capture: false }).rank.extract(fast), /no controller\.capture\(\)\/motionState\(\)/);
});

test("capture posts only known final frames and lists the rest", async () => {
  const { rank, posts } = page({ finals: { a: "still", b: "indeterminate" } });
  assert.deepEqual(await plain(rank.capture(["a", "b"], { post: "http://x" })), { saved: ["a"], indeterminate: ["b"] });
  assert.deepEqual(posts, [["http://x/a.jpg", "data:image/jpeg;base64,a"]]);
  await assert.rejects(page({ reduced: true }).rank.capture(["a"]), /reduced motion/);
});
