// Room activities (room/activity.mjs, room.md "Activities"): the quiz and vote lifecycle, operator commands and their
// authorization, slide sync, the timer's final-second slowdown on the server clock, scoring and answer locking,
// resets and repeated or stale commands, late joins and reconnects, what participants may see, 64 participants
// answering at once, and that engine/quiz.js and the phone page count down exactly like the server.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { startPreview } from "../serve.mjs";
import { ACTIVITIES, TIMER, points, realMs, shownLeft } from "./activity.mjs";
import { JS as PHONE_JS } from "./phone/page.mjs";
import { startRoom } from "./server.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const quizEngine = createRequire(import.meta.url)("../engine/quiz.js");

const QUIZ = { type: "quiz", id: "q1", question: "Which?", answers: ["A", "B", "C", "D"], correct: 1, seconds: 20 };

/** A room on a fake clock, with participants that talk HTTP like phones. */
async function harness(t) {
  const clock = { t: 1_000_000 };
  const live = await startRoom({ host: "127.0.0.1", port: 0, now: () => clock.t });
  t.after(() => live.server.close());
  const base = `http://127.0.0.1:${live.server.address().port}`;
  const streams = [];
  t.after(() => streams.forEach(s => s.close()));
  const post = async (path, token, body) => {
    const res = await fetch(base + path, {
      method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  async function join(login) {
    clock.t += 25; // the room-wide join budget refills at 50 per second
    const p = await live.room.join({ key: live.room.joinKey(), login, resolved: true }, null);
    return {
      ...p,
      input: body => post("/api/input", p.token, body),
      answer: (choice, extra = {}) => post("/api/input", p.token, { activity: live.room.state().activity?.id, choice, ...extra }),
      async events() {
        const s = await events(`${base}/api/events`, { authorization: `Bearer ${p.token}` });
        streams.push(s);
        return s;
      },
    };
  }
  const cmd = body => live.room.command(body);
  const act = (action, extra = {}) => cmd({ op: "activity", id: live.room.state().activity.id, action, ...extra });
  const advance = ms => (clock.t += ms);
  return { live, room: live.room, base, clock, post, join, cmd, act, advance, state: () => live.room.state() };
}

/** Reads a server-sent event stream: next() resolves to the next data event. */
async function events(url, headers) {
  const controller = new AbortController();
  const res = await fetch(url, { headers, signal: controller.signal });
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
          const data = block.split("\n").filter(l => l.startsWith("data:")).map(l => l.slice(5).trim()).join("");
          if (data) (waiting.shift() || (e => queue.push(e)))({ raw: data, data: JSON.parse(data) });
        }
      }
    } catch {}
    for (const w of waiting.splice(0)) w(null);
  })();
  return {
    next: () => (queue.length ? Promise.resolve(queue.shift()) : new Promise(r => waiting.push(r))),
    /** The next event whose data satisfies `match`. */
    async until(match) {
      for (let e; (e = await this.next());) if (match(e.data)) return e;
      return null;
    },
    close: () => controller.abort(),
  };
}

test("the timer's final seconds run slower and the server deadline matches what screens show", () => {
  const timer = { seconds: 20, ...TIMER };
  assert.equal(realMs(timer), 25_000, "20 s with the default 5 slow seconds at half speed runs 25 s");
  assert.equal(shownLeft(timer, 0), 20);
  assert.equal(shownLeft(timer, 15_000), 5, "the first 15 displayed seconds take 15 s");
  assert.equal(shownLeft(timer, 17_000), 4, "then each displayed second takes two");
  assert.equal(shownLeft(timer, 25_000), 0);
  assert.equal(shownLeft(timer, 99_000), 0);
  assert.equal(shownLeft({ seconds: 10, slow: 0, factor: 1 }, 4_000), 6, "slow: false counts down evenly");
  assert.equal(points(timer, 0), 1000);
  assert.equal(points(timer, 15_000), 625, "500 for being right plus 500 × 5/20 for speed");
  assert.equal(points(timer, 25_000), 500);
  assert.equal(points(null, 123), 1000, "untimed questions give full points");
});

test("engine/quiz.js and the phone page count down with the server's own function", () => {
  const source = fn => fn.toString().replace(/\s+/g, " ");
  assert.equal(source(quizEngine.shownLeft), source(shownLeft), "engine/quiz.js keeps a verbatim copy");
  assert.ok(PHONE_JS.includes(`const shownLeft = ${shownLeft};`), "the phone script inlines the same source");
  for (const timer of [{ seconds: 20, slow: 5, factor: 2 }, { seconds: 7, slow: 3, factor: 4 }, { seconds: 30, slow: 0, factor: 1 }]) {
    for (let t = -500; t < realMs(timer) + 2000; t += 333) assert.equal(quizEngine.shownLeft(timer, t), shownLeft(timer, t));
    assert.equal(quizEngine.realMs(timer), realMs(timer));
  }
  assert.deepEqual(quizEngine.TIMER, TIMER);
});

test("a quiz waits for Start, then runs open ⇄ paused → locked → revealed → leaderboard", async t => {
  const h = await harness(t);
  const ada = await h.join("ada");
  h.cmd({ op: "activity", activity: QUIZ });
  let a = h.state().activity;
  assert.equal(a.phase, "ready");
  assert.deepEqual(a.actions, ["start"]);
  assert.deepEqual(a.commands, ["start", "pause", "resume", "lock", "reveal", "leaderboard", "reset"]);
  assert.equal((await ada.answer(1)).status, 409, "no answers before Start");

  h.act("start");
  assert.deepEqual(h.state().activity.actions, ["pause", "lock", "reveal", "reset"]);
  h.advance(4000);
  h.act("pause");
  assert.equal(h.state().activity.phase, "paused");
  assert.match((await ada.answer(1)).body.error, /Paused/);
  h.advance(60_000);
  h.act("resume");
  a = h.state().activity;
  assert.equal(a.phase, "open");
  assert.equal(a.timer.elapsed, 4000, "time paused does not count");
  assert.equal((await ada.answer(1)).status, 200);
  h.act("lock");
  assert.equal(h.state().activity.phase, "locked");
  h.act("reveal");
  assert.equal(h.state().activity.phase, "revealed");
  h.act("leaderboard");
  assert.equal(h.state().activity.phase, "leaderboard");
  assert.equal(h.state().leaders[0].login, "ada");
  assert.throws(() => h.act("explode"), e => e.status === 400);
});

test("operator commands need the presenter token", async () => {
  const preview = await startPreview({ cwd: ROOT, dir: "room/examples/quiz", serve: ".", port: 0, room: { host: "127.0.0.1", port: 0 } });
  try {
    const api = new URL("/.cracktro/room/api/command", preview.url);
    const send = headers => fetch(api, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ op: "activity", activity: QUIZ }) });
    assert.equal((await send({})).status, 401);
    assert.equal((await send({ authorization: "Bearer not-the-presenter-token-0000" })).status, 401);
    const ok = await send({ authorization: `Bearer ${preview.room.room.hostToken}` });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).activity.id, "q1");
    // a participant token is not a presenter token
    const p = await preview.room.room.join({ key: preview.room.room.joinKey(), login: "eve", resolved: true }, null);
    assert.equal((await send({ authorization: `Bearer ${p.token}` })).status, 401);
  } finally {
    preview.server.close();
  }
});

test("answers close at the stretched deadline on the server clock, without a tick", async t => {
  const h = await harness(t);
  const [early, late, never] = [await h.join("early"), await h.join("late"), await h.join("never")];
  h.cmd({ op: "activity", activity: QUIZ });
  h.act("start");
  assert.equal((await early.answer(1)).status, 200);
  h.advance(24_900); // displayed 0.05 s left: still open
  assert.equal((await late.answer(1)).status, 200);
  h.advance(100);
  assert.match((await never.answer(1)).body.error, /closed/);
  const a = h.state().activity;
  assert.equal(a.phase, "locked", "the deadline locked the question lazily");
  assert.equal(a.timer.elapsed, 25_000);
  const scores = Object.fromEntries(h.state().participants.map(p => [p.login, p.score]));
  assert.deepEqual(scores, { early: 1000, late: 501, never: 0 });
});

test("scoring: only correct answers score, a quiz answer is final, a vote may change and never scores", async t => {
  const h = await harness(t);
  const [right, wrong] = [await h.join("right"), await h.join("wrong")];
  h.cmd({ op: "activity", activity: QUIZ });
  h.act("start");
  h.advance(5000);
  assert.equal((await right.answer(1)).body.you.answer, 1);
  assert.equal((await right.answer(1)).status, 200, "sending the same answer again is harmless");
  assert.match((await right.answer(2)).body.error, /locked in/);
  assert.equal((await wrong.answer(3)).status, 200);
  assert.equal((await wrong.answer(9)).status, 400);
  assert.equal(h.state().participants.find(p => p.login === "right").score, 0, "points are awarded when answers lock");
  h.act("reveal");
  const score = login => h.state().participants.find(p => p.login === login).score;
  assert.equal(score("right"), 875);
  assert.equal(score("wrong"), 0);
  h.act("reveal");
  h.act("lock");
  assert.equal(score("right"), 875, "repeated commands never award twice");

  h.cmd({ op: "activity", activity: { type: "vote", id: "v1", question: "Pick", answers: ["x", "y", "z"] } });
  h.act("start");
  assert.equal((await right.answer(0)).status, 200);
  assert.equal((await right.answer(2)).body.you.answer, 2, "a vote changes until answers lock");
  h.act("reveal");
  assert.deepEqual(h.state().activity.counts, [0, 0, 1]);
  assert.equal(score("right"), 875, "votes are unscored");
});

test("reset drops submissions, takes the points back and makes older commands and inputs stale", async t => {
  const h = await harness(t);
  const ada = await h.join("ada");
  h.cmd({ op: "activity", activity: QUIZ });
  h.act("start");
  await ada.answer(1);
  h.act("reveal");
  const round = h.state().activity.round;
  assert.equal(h.state().participants[0].score, 1000);
  h.act("reset", { round });
  h.act("reset", { round }); // a double click: the second carries the old round and is ignored
  let a = h.state().activity;
  assert.equal(a.phase, "ready");
  assert.equal(a.round, round + 1);
  assert.equal(a.answered, 0);
  assert.equal(h.state().participants[0].score, 0, "the reset question's points are gone");
  h.act("reveal", { round }); // stale: issued before the reset
  assert.equal(h.state().activity.phase, "ready");
  h.act("start", { round: round + 1 });
  assert.equal((await ada.input({ activity: "q1", round, choice: 1 })).status, 409, "an answer for the old round is refused");
  assert.equal((await ada.input({ activity: "q1", round: round + 1, choice: 1 })).status, 200);
  h.act("reveal");
  assert.equal(h.state().participants[0].score, 1000, "replaying the question scores it once");
  // the deck re-registers the same activity on every visit: nothing restarts
  h.cmd({ op: "activity", activity: QUIZ });
  a = h.state().activity;
  assert.equal(a.phase, "revealed");
  assert.equal(h.state().participants[0].score, 1000);
  // a question that has not started takes an edited config; one under way keeps its own
  h.cmd({ op: "activity", activity: { ...QUIZ, id: "q2" } });
  h.cmd({ op: "activity", activity: { ...QUIZ, id: "q2", question: "Edited?" } });
  assert.equal(h.state().activity.question, "Edited?");
  h.act("start");
  h.cmd({ op: "activity", activity: { ...QUIZ, id: "q2", question: "Too late" } });
  assert.equal(h.state().activity.question, "Edited?");
  assert.equal(h.state().activity.phase, "open");
});

test("bad activity configs are refused", async t => {
  const h = await harness(t);
  const bad = activity => assert.throws(() => h.cmd({ op: "activity", activity }), e => e.status === 400, JSON.stringify(activity));
  bad({ ...QUIZ, answers: ["only"] });
  bad({ ...QUIZ, answers: ["a", "b", "c", "d", "e"] });
  bad({ ...QUIZ, correct: 4 });
  bad({ ...QUIZ, correct: undefined });
  bad({ ...QUIZ, type: "vote" });
  bad({ ...QUIZ, type: "eval" });
  bad({ ...QUIZ, id: "../x" });
  bad({ ...QUIZ, seconds: 2 });
  bad({ ...QUIZ, slow: { seconds: 30 } });
  bad({ ...QUIZ, answers: [{ text: "a", color: "red" }, "b"] });
  bad({ ...QUIZ, answers: [{ text: "a", shape: "logo" }, "b"] });
  bad({ ...QUIZ, question: "x".repeat(281) });
  assert.equal(h.state().activity, null);
  h.cmd({ op: "activity", activity: { ...QUIZ, answers: [{ text: "a", name: "Claude", color: "#FF8C42", shape: "triangle" }, "b"] } });
  assert.deepEqual(h.state().activity.answers[0], { text: "a", name: "Claude", color: "#ff8c42", shape: "triangle" });
});

test("slides sync to phones, and an activity shows only on its own slide", async t => {
  const h = await harness(t);
  const ada = await h.join("ada"), stream = await ada.events();
  assert.equal((await stream.next()).data.slide, null);
  h.cmd({ op: "slide", index: 2, total: 9, id: "quiz-one", title: "  Question\n one " });
  const seen = (await stream.until(d => d.slide)).data;
  assert.deepEqual(seen.slide, { index: 2, total: 9, title: "Question one" }, "phones get no slide ids");
  const version = h.state().version;
  h.cmd({ op: "slide", index: 2, total: 9, id: "quiz-one", title: "Question one" });
  assert.equal(h.state().version, version, "repeating the same slide sends nothing");
  assert.throws(() => h.cmd({ op: "slide", index: 9, total: 9 }), e => e.status === 400);
  assert.throws(() => h.cmd({ op: "slide", index: 0, total: 9, id: "<script>" }), e => e.status === 400);

  h.cmd({ op: "activity", activity: { ...QUIZ, slide: "quiz-one" } });
  h.act("start");
  assert.equal((await stream.until(d => d.activity?.phase === "open")).data.activity.id, "q1");
  h.cmd({ op: "slide", index: 3, total: 9, id: "next" });
  const away = (await stream.until(d => d.slide.index === 3)).data;
  assert.equal(away.activity, null, "phones follow the talk away from the question");
  assert.equal(h.state().activity.visible, false);
  assert.equal((await ada.answer(1)).status, 409);
  h.cmd({ op: "slide", index: 2, total: 9, id: "quiz-one" });
  assert.equal((await stream.until(d => d.slide.index === 2)).data.activity.phase, "open");
  h.cmd({ op: "activity", activity: null });
  assert.equal((await stream.until(d => d.activity === null)).data.activity, null);
});

test("participants never see the correct answer or the distribution before the reveal", async t => {
  const h = await harness(t);
  const ada = await h.join("ada"), bob = await h.join("bob");
  const stream = await bob.events();
  await stream.next();
  h.cmd({ op: "activity", activity: { ...QUIZ, correct: 3 } });
  h.act("start");
  const answered = await ada.answer(3);
  for (const view of [answered.body, (await stream.until(d => d.activity?.phase === "open")).data]) {
    assert.equal(view.activity.correct, null);
    assert.equal(view.activity.counts, null);
    assert.ok(!("participants" in view), "no roster");
    assert.ok(!("join" in view), "no join key");
  }
  assert.equal(answered.body.you.answer, 3, "you see your own answer");
  h.act("lock");
  const locked = (await stream.until(d => d.activity?.phase === "locked")).data;
  assert.equal(locked.activity.correct, null);
  assert.equal(locked.activity.counts, null);
  assert.equal(locked.you.answer, null, "bob's view has only bob's answer");
  assert.ok(!locked.you.points, "no points before the reveal");
  h.act("reveal");
  const shown = (await stream.until(d => d.activity?.phase === "revealed")).data;
  assert.equal(shown.activity.correct, 3);
  assert.deepEqual(shown.activity.counts, [0, 0, 0, 1]);
  assert.equal(shown.you.points, 0);
  assert.ok(shown.raw === undefined && JSON.stringify(shown).length < 1500, "participant updates stay small");
  // the presenter sees everything all along
  assert.equal(h.state().activity.correct, 3);
});

test("late joiners and reconnecting phones get the current activity, timer and their own answer", async t => {
  const h = await harness(t);
  const ada = await h.join("ada");
  h.cmd({ op: "slide", index: 1, total: 3, id: "q", title: "Q" });
  h.cmd({ op: "activity", activity: { ...QUIZ, slide: "q" } });
  h.act("start");
  h.advance(6000);
  await ada.answer(1);
  const late = await h.join("late"); // joining moves the fake clock 25 ms
  const first = (await (await late.events()).next()).data;
  assert.equal(first.activity.phase, "open");
  assert.deepEqual(first.activity.timer, { seconds: 20, slow: 5, factor: 2, elapsed: 6025, running: true });
  assert.deepEqual(first.slide, { index: 1, total: 3, title: "Q" });
  assert.equal(first.you.answer, null);
  const again = (await (await ada.events()).next()).data;
  assert.equal(again.you.answer, 1, "a reconnecting phone sees its answer");
  h.act("reveal");
  const replay = (await (await ada.events()).next()).data;
  assert.equal(replay.activity.correct, 1);
  assert.equal(replay.you.points, 850);
});

test("room dots stay private and editable across slides, quizzes and reconnects", async t => {
  const h = await harness(t);
  const ada = await h.join("ada");
  const items = ["Search", "Offline", "Sync", "Export", "Themes", "Chat"];
  const { round, limit } = h.cmd({ op: "dots", items }).dots;
  assert.equal(limit, 2);
  const vote = (dot, preference) => ada.input({ dot, preference, round });
  const first = await vote(0, "most");
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.dots, { items, round, limit });
  assert.equal((await vote(0, "most")).body.version, first.body.version, "a duplicate request is a no-op");
  await vote(1, "most");
  assert.equal((await vote(2, "most")).status, 409, "the most preferred budget is spent");
  assert.equal((await vote(2, "least")).status, 200, "least preferred has its own budget");
  assert.equal((await vote(2, "most")).status, 409, "a refused switch keeps the original dot");
  h.cmd({ op: "activity", activity: { ...QUIZ, slide: "quiz" } });
  h.cmd({ op: "slide", index: 1, total: 2, id: "quiz" });
  h.act("start");
  h.advance(1000);
  await ada.answer(1);
  assert.equal((await vote(1, "least")).body.you.answer, 1, "switching dots leaves the quiz answer alone");
  assert.equal((await vote(2, null)).status, 200);
  const bob = await h.join("bob");
  const late = (await (await bob.events()).next()).data;
  assert.deepEqual(late.you.dots, items.map(() => null));
  assert.deepEqual(late.dots, { items, round, limit }, "no other ballots or totals on phones");
  await bob.input({ round, dot: 0, preference: "least" });
  assert.deepEqual(h.cmd({ op: "dots", items }).dots.counts.slice(0, 3),
    [{ most: 1, least: 1 }, { most: 0, least: 1 }, { most: 0, least: 0 }]);
  h.cmd({ op: "slide", index: 0, total: 2, id: "intro" });
  const again = (await (await ada.events()).next()).data;
  assert.equal(again.activity, null);
  assert.deepEqual(again.you.dots, ["most", "least", null, null, null, null]);
  assert.equal((await vote(3, "most")).status, 200);
  h.cmd({ op: "kick", participant: bob.id });
  assert.deepEqual(h.state().dots.counts[0], { most: 1, least: 0 });
  assert.equal(h.state().participants[0].score, 0);
});

test("dot voting validates options and inputs; only presenter clears start a fresh round", { timeout: 10000 }, async t => {
  const h = await harness(t);
  const ada = await h.join("ada");
  for (const items of [null, ["A"], ["A", " A "], ["A", ""], ["A", 2], ["A", "B".repeat(81)], Array.from({ length: 25 }, String)]) {
    assert.throws(() => h.cmd({ op: "dots", items }), { status: 400 });
  }
  const items = ["A", "B", "C"];
  const { round } = h.cmd({ op: "dots", items }).dots;
  const stream = await ada.events();
  await stream.next();
  for (const dot of [-1, 0.5, items.length, "0"]) assert.equal((await ada.input({ dot, preference: "least", round })).status, 400);
  assert.equal((await ada.input({ dot: 0, preference: "clear", round })).status, 400);
  assert.equal((await ada.input({ dot: 0, preference: "most" })).status, 409);
  const vote = { dot: 0, preference: "most", round };
  await ada.input(vote);
  const clear = { op: "dots", action: "clear", round };
  assert.notEqual((await ada.input(clear)).status, 200);
  assert.equal(h.state().dots.counts[0].most, 1);
  const fresh = h.cmd(clear).dots;
  assert.equal(fresh.round, round + 1);
  assert.deepEqual(fresh.items, items);
  assert.equal(fresh.counts[0].most, 0);
  const reset = (await stream.until(d => d.dots.round === fresh.round)).data;
  assert.deepEqual(reset.you.dots, [null, null, null]);
  h.advance(1000);
  assert.equal((await ada.input(vote)).status, 409, "an in-flight dot cannot undo a clear");
  assert.equal((await ada.input({ ...vote, round: fresh.round })).status, 200);
  assert.equal(h.cmd(clear).dots.counts[0].most, 1, "a repeated clear cannot wipe the new ballot");
  const replaced = h.cmd({ op: "dots", round: fresh.round, items: ["New", "Other"] }).dots;
  assert.equal(replaced.counts[0].most, 0);
  assert.equal((await ada.input({ ...vote, round: fresh.round })).status, 409);
});

test("the leaderboard ranks cumulative scores, ties share a rank, and each phone gets its own rank", async t => {
  const h = await harness(t);
  const people = [];
  for (const login of ["a", "b", "c", "d"]) people.push(await h.join(login));
  h.cmd({ op: "activity", activity: QUIZ });
  h.act("start");
  await people[0].answer(1);
  await people[1].answer(1);
  h.advance(10_000);
  await people[2].answer(1);
  await people[3].answer(0);
  h.act("reveal");
  h.cmd({ op: "activity", activity: { type: "leaderboard", id: "board" } });
  assert.deepEqual(h.state().activity.actions, ["reveal"]);
  const stream = await people[3].events();
  assert.equal((await stream.next()).data.activity.leaders, null, "hidden until revealed");
  h.act("reveal");
  const view = (await stream.until(d => d.activity?.phase === "revealed")).data;
  assert.deepEqual(view.activity.leaders.map(p => [p.login, p.score, p.rank]), [["a", 1000, 1], ["b", 1000, 1], ["c", 750, 3], ["d", 0, 4]]);
  assert.equal(view.you.rank, 4);
  assert.ok(!view.activity.leaders.some(p => "token" in p));
});

test("64 participants answer at once: every answer counts once and every phone hears the reveal", async t => {
  const h = await harness(t);
  const people = [];
  for (let i = 0; i < 64; i++) people.push(await h.join(`p${i}`));
  // Waves of concurrent connections stay under the OS accept queue (128 on macOS), which resets connects beyond it.
  const waves = async (items, fn) => {
    const out = [];
    for (let i = 0; i < items.length; i += 32) out.push(...(await Promise.all(items.slice(i, i + 32).map(fn))));
    return out;
  };
  const streams = await waves(people, p => p.events());
  await Promise.all(streams.map(s => s.next()));
  h.cmd({ op: "activity", activity: QUIZ });
  h.act("start");
  await Promise.all(streams.map(s => s.until(d => d.activity?.phase === "open")));
  // everyone answers, and each phone sends its answer twice (a double tap)
  const replies = (await waves(people.map((p, i) => [p, i]), ([p, i]) => Promise.all([p.answer(i % 4), p.answer(i % 4)]))).flat();
  assert.ok(replies.every(r => r.status === 200), "duplicate taps are harmless");
  assert.equal(h.state().activity.answered, 64);
  h.act("reveal");
  const reveals = await Promise.all(streams.map(s => s.until(d => d.activity?.phase === "revealed")));
  assert.equal(reveals.length, 64);
  for (const [i, e] of reveals.entries()) {
    assert.deepEqual(e.data.activity.counts, [16, 16, 16, 16]);
    assert.equal(e.data.you.points, i % 4 === 1 ? 1000 : 0);
    assert.ok(e.raw.length < 1500, `payload ${e.raw.length} bytes`);
  }
  assert.equal(h.state().participants.reduce((sum, p) => sum + p.score, 0), 16 * 1000);
});

test("every activity type implements the whole contract", () => {
  for (const [type, def] of Object.entries(ACTIVITIES)) {
    assert.equal(def.type, type);
    for (const fn of ["create", "actions", "command", "input", "view", "shared", "you", "deadline", "expire", "reset"]) assert.equal(typeof def[fn], "function", `${type}.${fn}`);
    assert.ok(def.commands.includes("reset"), `${type} can be reset`);
  }
});
