import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { LIMIT, questions, session } = createRequire(import.meta.url)("./checkpoint.js");

// mulberry32, as CracktroDeck.aw.rand.
const rand = seed => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const node = (id, label, extra = {}) => ({ id, label, type: "T", slides: ["s"], refs: [], ...extra });
const nodes = [node("a", "Alpha"), node("b", "Beta", { summary: "Holds every beta part." }), node("c", "Gamma"), node("d", "Delta")];
const edge = (source, target, label) => ({ source, target, label });
const graph = { nodes, edges: [edge("a", "b", "contains"), edge("b", "c", "feeds"), edge("a", "c", "contains"), edge("c", "d", "uses")] };
const plan = { band: 0, edges: [0, 1, 2, 3], concepts: ["a", "b", "c", "d"], known: ["a", "b", "c", "d"] };

test("checkpoint questions alternate concept choices and verb blanks, then ask summaries, never offering a true answer twice", () => {
  const list = questions(graph, plan, rand(7));
  assert.deepEqual(list.map(q => q.kind), ["choice", "blank", "choice", "blank", "choice"]);
  assert.deepEqual(list[0].parts, ["Alpha contains …?"]);
  assert.ok(list[0].options.includes("Beta"));
  assert.ok(!list[0].options.includes("Gamma"), "Alpha also contains Gamma");
  assert.equal(list[0].options[list[0].answer], "Beta");
  assert.deepEqual(list[1].parts, ["Beta ", " Gamma."]);
  assert.equal(list[1].options[list[1].answer], "feeds");
  for (const option of list[1].options) assert.ok(["contains", "feeds", "uses"].includes(option));
  assert.deepEqual(list.at(-1).parts, ["Which concept is this? “Holds every ___ part.”"]);
  assert.equal(list.at(-1).options[list.at(-1).answer], "Beta");
  for (const q of list) {
    assert.ok(q.options.length >= 2 && q.options.length <= 4, q.parts.join(""));
    assert.equal(new Set(q.options).size, q.options.length);
    assert.equal(q.options.filter((_, i) => i === q.answer).length, 1);
    assert.ok(q.answer >= 0);
  }
  assert.deepEqual(questions(graph, plan, rand(7)), list);
});

test("with a single verb the blanks ask for the concept, and long checkpoints keep LIMIT questions", () => {
  const same = { nodes, edges: graph.edges.map(e => ({ ...e, label: "rel" })) };
  const list = questions(same, plan, rand(3));
  for (const [k, q] of list.entries()) {
    if (k >= plan.edges.length || k % 2 === 0) continue;
    const e = same.edges[plan.edges[k]];
    assert.equal(q.kind, "blank");
    assert.deepEqual(q.parts, [`${nodes.find(n => n.id === e.source).label} rel `, "."]);
  }
  const many = Array.from({ length: 10 }, (_, i) => node(`n${i}`, `Node ${i}`));
  const ring = { nodes: many, edges: many.map((n, i) => edge(n.id, many[(i + 1) % 10].id, `verb ${i}`)) };
  const all = many.map(n => n.id);
  assert.equal(questions(ring, { band: 0, edges: ring.edges.map((_, i) => i), concepts: all, known: all }, rand(1)).length, LIMIT);
});

test("a self-relationship keeps the source out of the wrong answers", () => {
  const self = { nodes, edges: [edge("a", "a", "contains"), edge("a", "b", "contains")] };
  for (let seed = 0; seed < 20; seed++) {
    const [q] = questions(self, { band: 0, edges: [1], concepts: [], known: ["a", "b", "c", "d"] }, rand(seed));
    assert.deepEqual(q.parts, ["Alpha contains …?"]);
    assert.ok(!q.options.includes("Alpha"), `seed ${seed}: Alpha contains Alpha`);
  }
});

test("distractors are matched by the labels viewers see, not by ids", () => {
  const twins = [...nodes, node("c2", "Gamma"), node("a2", "Alpha")];
  const graph = { nodes: twins, edges: [edge("a", "b", "contains"), edge("a", "c", "contains"), edge("a2", "d", "contains")] };
  for (let seed = 0; seed < 20; seed++) {
    const [q] = questions(graph, { band: 0, edges: [0], concepts: [], known: twins.map(n => n.id) }, rand(seed));
    assert.equal(q.options[q.answer], "Beta");
    for (const stated of ["Gamma", "Delta"]) assert.ok(!q.options.includes(stated), `seed ${seed}: Alpha contains ${stated}`);
  }
});

test("questions with no distinct wrong answer are omitted, including target blanks", () => {
  const dense = { nodes: nodes.slice(0, 2), edges: [
    edge("a", "b", "contains"), edge("b", "a", "contains"),
    edge("a", "a", "contains"), edge("b", "b", "contains"),
  ] };
  const densePlan = { band: 0, edges: [0, 1], concepts: [], known: ["a", "b"] };
  assert.deepEqual(questions(dense, densePlan, rand(7)), []);

  const [q] = questions({ ...dense, edges: dense.edges.slice(0, 3) }, densePlan, rand(7));
  assert.equal(q.kind, "blank");
  assert.deepEqual(q.parts, ["Beta contains ", "."]);
  assert.deepEqual([...q.options].sort(), ["Alpha", "Beta"]);
});

test("relationships with repeated source or target labels exclude true alternatives", () => {
  const shared = {
    nodes: [...nodes, node("other-a", "Alpha"), node("other-b", "Beta")],
    edges: [
      edge("a", "b", "contains"), edge("other-a", "c", "contains"),
      edge("other-a", "b", "feeds"), edge("a", "other-b", "checks"), edge("c", "d", "uses"),
    ],
  };
  const [choice, blank] = questions(shared, { ...plan, edges: [0, 2], concepts: [] }, rand(7));
  assert.deepEqual([...choice.options].sort(), ["Alpha", "Beta", "Delta"]);
  assert.deepEqual(blank.parts, ["Alpha ", " Beta."]);
  assert.deepEqual([...blank.options].sort(), ["feeds", "uses"]);
  assert.equal(blank.options[blank.answer], "feeds");
});

test("concepts sharing a summary are never offered against each other", () => {
  const same = "Stores pending work until it can be processed.";
  const queues = [node("in", "Input queue", { summary: same }), node("retry", "Retry queue", { summary: same }), node("log", "Log")];
  const list = questions({ nodes: queues, edges: [] }, { band: 0, edges: [], concepts: ["in", "retry"], known: ["in", "retry", "log"] }, rand(5));
  assert.deepEqual(list.map(q => [q.options[q.answer], [...q.options].sort()]), [["Input queue", ["Input queue", "Log"]], ["Retry queue", ["Log", "Retry queue"]]]);
  const alone = questions({ nodes: queues.slice(0, 2), edges: [] }, { band: 0, edges: [], concepts: ["in", "retry"], known: ["in", "retry"] }, rand(5));
  assert.deepEqual(alone, [], "no unambiguous alternative, no question");
});

test("different summaries masking to the same prompt are never offered against each other", () => {
  const queues = [
    node("in", "Input queue", { summary: "Input queue stores pending work." }),
    node("retry", "Retry queue", { summary: "Retry queue stores pending work." }),
    node("retry-copy", "Retry queue"),
    node("log", "Log"),
  ];
  const summaryPlan = { band: 0, edges: [], concepts: ["in", "retry"], known: ["in", "retry", "retry-copy", "log"] };
  const list = questions({ nodes: queues, edges: [] }, summaryPlan, rand(5));
  assert.deepEqual(list.map(q => q.parts), Array(2).fill(["Which concept is this? “___ stores pending work.”"]));
  assert.deepEqual(list.map(q => [q.options[q.answer], [...q.options].sort()]), [["Input queue", ["Input queue", "Log"]], ["Retry queue", ["Log", "Retry queue"]]]);
  assert.deepEqual(questions({ nodes: queues, edges: [] }, { ...summaryPlan, known: ["in", "retry"] }, rand(5)), []);
});

test("a checkpoint session re-queues a missed question once and scores only first tries", () => {
  const s = session(2);
  assert.equal(s.answer(false), true);
  assert.deepEqual(s.queue, [0, 1, 0]);
  assert.equal(s.score, 0);
  assert.equal(s.streak, 0);
  assert.equal(s.answer(true), false, "one answer per question");
  s.next();
  s.answer(true);
  s.next();
  s.answer(true);
  s.next();
  assert.equal(s.score, 1);
  assert.equal(s.streak, 2);
  assert.equal(s.current(), -1);
  assert.deepEqual([...s.missed], [0]);
});

test("a question missed again in review does not come back a third time", () => {
  const s = session(1);
  s.answer(false);
  s.next();
  s.answer(false);
  s.next();
  assert.deepEqual(s.queue, [0, 0]);
  assert.equal(s.current(), -1);
  assert.equal(s.score, 0);
});
