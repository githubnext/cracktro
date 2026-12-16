// Room activities: the server-authoritative state behind live quizzes, unscored votes and the leaderboard (room.md,
// "Activities"). Every activity type implements the same small contract, and room/server.mjs drives the current one:
//
//   type                      the id decks and phones name it by (data only: clients never send code)
//   commands                  every operator command it supports; actions(state) lists those valid right now
//   create(config)            validates a deck's config and returns the initial state (throws ActivityError on bad input)
//   command(state, action, ctx)  applies an operator command; true when the state changed. Commands that do not fit
//                             the current phase are no-ops, so repeating one (two deck windows, a double click) is safe
//   input(state, who, data, ctx) applies one participant input; true when the state changed (throws when refused)
//   view(state, ctx)          the presenter projection (may hold privileged data, such as the correct answer)
//   shared(state, ctx)        the projection every participant gets: computed once per update, never privileged
//   you(state, who, ctx)      the small per-participant part (their own answer, their points)
//   deadline(state, ctx)      absolute ms at which expire() must run, or 0
//   expire(state, ctx)        the deadline passed (a quiz locks its answers)
//   reset(state, ctx)         back to the start: submissions dropped and any awarded points taken back
//
// ctx is { now, participants, award(pid, points), leaders(), rank(pid) }. This module never touches the file system (room.test.mjs).

/** Errors carry an HTTP status for room/server.mjs. */
export class ActivityError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const refuse = (status, message) => new ActivityError(status, message);

export const ACTIVITY_ID = /^[A-Za-z0-9_.-]{1,64}$/;
export const SHAPES = Object.freeze(["triangle", "diamond", "circle", "square", "star", "hexagon"]);
const COLOR = /^#[0-9a-fA-F]{6}$/;
export const ACTIVITY_LIMITS = Object.freeze({
  question: 280, answer: 80, name: 24, quizAnswers: [2, 4], voteAnswers: [2, 6],
  seconds: [5, 600], slowSeconds: [1, 10], slowFactor: [1, 4], leaders: 10,
});

/**
 * The quiz timer's dramatic final seconds: the last `slow` displayed seconds each take `factor` real seconds. The room
 * deadline is the stretched real length, so what phones and the big screen show and when answers close always agree.
 * Default: a 20 s question shows 20 → 5 in 15 s, then 5 → 0 in 10 s, and closes 25 s after Start.
 */
export const TIMER = Object.freeze({ slow: 5, factor: 2 });

/** Real milliseconds a timer runs: (seconds − slow) + slow × factor. */
export const realMs = ({ seconds, slow, factor }) => ((seconds - slow) + slow * factor) * 1000;
/**
 * Displayed seconds left (fractional) after `elapsed` real ms of running time. Pure and shared verbatim with the phone
 * page and engine/quiz.js (room.test.mjs checks they agree), so every screen derives the same countdown from the
 * same parameters instead of receiving ticks.
 */
export function shownLeft({ seconds, slow, factor }, elapsed) {
  const fast = (seconds - slow) * 1000, t = Math.max(0, elapsed);
  if (t <= fast) return seconds - t / 1000;
  return Math.max(0, slow - (t - fast) / (factor * 1000));
}
/**
 * Points for a correct answer: 500 for being right plus up to 500 for speed, in proportion to the displayed time left
 * when it arrived: round(500 + 500 × shownLeft / seconds). An untimed question gives 1000. Wrong or missing: 0.
 */
export const points = (timer, elapsed) => (timer ? Math.round(500 + (500 * shownLeft(timer, elapsed)) / timer.seconds) : 1000);

const text = (value, max, what) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw refuse(400, `${what} must be 1-${max} characters`);
  return value.trim();
};
const within = (value, [lo, hi], what) => {
  if (!(Number.isFinite(value) && value >= lo && value <= hi)) throw refuse(400, `${what} must be ${lo}-${hi}`);
  return value;
};

// Dot voting runs alongside the current activity, never on its timer or score sheet.
export function dotBoard(items, round) {
  if (!Array.isArray(items) || items.length < 2 || items.length > 24) throw refuse(400, "Enter 2-24 options, one per line");
  const labels = items.map(item => text(item, ACTIVITY_LIMITS.answer, "Each option"));
  if (new Set(labels).size !== labels.length) throw refuse(400, "Enter distinct options");
  const limit = Math.floor(labels.length / 3) || 1;
  const shared = { items: labels, limit, round };
  const ballots = new Map();
  const empty = labels.map(() => null);
  return {
    shared,
    you: id => ballots.get(id) ?? empty,
    remove: id => ballots.delete(id),
    vote(id, index, preference) {
      if (!Number.isInteger(index) || index < 0 || index >= labels.length || !["most", "least", null].includes(preference)) {
        throw refuse(400, "Choose an option and a most or least preferred dot, or remove it");
      }
      const ballot = ballots.get(id) ?? empty;
      if (ballot[index] === preference) return false;
      if (preference && ballot.filter(p => p === preference).length >= limit) {
        throw refuse(409, `Remove a ${preference} preferred dot first`);
      }
      ballots.set(id, ballot.with(index, preference));
      return true;
    },
    view() {
      const counts = labels.map(() => ({ most: 0, least: 0 }));
      for (const ballot of ballots.values()) ballot.forEach((p, i) => { if (p) counts[i][p]++; });
      return { ...shared, counts };
    },
  };
}

/** An answer: its text plus an optional identity (name, #rrggbb colour, silhouette) the screens draw it with. */
function answer(input, i) {
  const a = typeof input === "string" ? { text: input } : input;
  if (!a || typeof a !== "object") throw refuse(400, `answer ${i + 1} must be a string or { text, name, color, shape }`);
  const out = { text: text(a.text, ACTIVITY_LIMITS.answer, `answer ${i + 1}`) };
  if (a.name !== undefined) out.name = text(a.name, ACTIVITY_LIMITS.name, `answer ${i + 1} name`);
  if (a.color !== undefined) {
    if (typeof a.color !== "string" || !COLOR.test(a.color)) throw refuse(400, `answer ${i + 1} color must be #rrggbb`);
    out.color = a.color.toLowerCase();
  }
  if (a.shape !== undefined) {
    if (!SHAPES.includes(a.shape)) throw refuse(400, `answer ${i + 1} shape must be one of ${SHAPES.join(", ")}`);
    out.shape = a.shape;
  }
  return out;
}

function timerOf(seconds, slow) {
  if (seconds === null || seconds === undefined) return null;
  within(seconds, ACTIVITY_LIMITS.seconds, "seconds");
  if (slow === false || slow === null) return { seconds, slow: 0, factor: 1 };
  const s = slow === undefined || slow === true ? {} : slow;
  if (typeof s !== "object") throw refuse(400, "slow must be false or { seconds, factor }");
  const out = {
    seconds,
    slow: within(s.seconds ?? TIMER.slow, ACTIVITY_LIMITS.slowSeconds, "slow.seconds"),
    factor: within(s.factor ?? TIMER.factor, ACTIVITY_LIMITS.slowFactor, "slow.factor"),
  };
  if (out.slow >= seconds) throw refuse(400, "slow.seconds must be less than seconds");
  return out;
}

// The running clock: `spent` ms before the current run plus the run since `since` (0 while stopped).
const elapsed = (s, now) => s.spent + (s.since ? now - s.since : 0);

/**
 * Quiz and vote share one lifecycle: ready → open ⇄ paused → locked → revealed (→ leaderboard, quiz only).
 * Questions wait for an explicit start. A quiz answer is final; a vote may change until answers lock.
 */
function choice({ type, scored }) {
  const [lo, hi] = scored ? ACTIVITY_LIMITS.quizAnswers : ACTIVITY_LIMITS.voteAnswers;
  const commands = ["start", "pause", "resume", "lock", "reveal", ...(scored ? ["leaderboard"] : []), "reset"];
  const counts = s => {
    const c = s.config.answers.map(() => 0);
    for (const v of s.answers.values()) c[v.choice]++;
    return c;
  };
  const timerView = (s, now) => s.config.timer && { ...s.config.timer, elapsed: elapsed(s, now), running: Boolean(s.since) };
  function lock(s, ctx) {
    if (s.phase !== "open" && s.phase !== "paused") return false;
    s.spent = elapsed(s, ctx.now());
    s.since = 0;
    s.phase = "locked";
    if (scored) {
      for (const [pid, v] of s.answers) {
        if (v.choice !== s.config.correct || !ctx.participants.has(pid)) continue;
        const p = points(s.config.timer, v.at);
        s.awarded.set(pid, p);
        ctx.award(pid, p);
      }
    }
    return true;
  }
  return {
    type,
    commands,
    create(config = {}) {
      const { question, answers, correct = null, seconds = scored ? 20 : null, slow, change } = config;
      if (!Array.isArray(answers) || answers.length < lo || answers.length > hi) throw refuse(400, `a ${type} needs ${lo}-${hi} answers`);
      const list = answers.map(answer);
      if (scored && !(Number.isInteger(correct) && correct >= 0 && correct < list.length)) throw refuse(400, "quiz correct must be an answer index");
      if (!scored && correct !== null) throw refuse(400, "a vote has no correct answer");
      if (change !== undefined && typeof change !== "boolean") throw refuse(400, "change must be a boolean");
      return {
        config: {
          question: text(question, ACTIVITY_LIMITS.question, "question"), answers: list, correct: scored ? correct : null,
          timer: timerOf(seconds, slow), change: scored ? false : change ?? true,
        },
        phase: "ready", spent: 0, since: 0, answers: new Map(), awarded: new Map(),
      };
    },
    actions(s) {
      return {
        ready: ["start"], open: ["pause", "lock", "reveal", "reset"], paused: ["resume", "lock", "reveal", "reset"],
        locked: ["reveal", "reset"], revealed: [...(scored ? ["leaderboard"] : []), "reset"], leaderboard: ["reset"],
      }[s.phase];
    },
    command(s, action, ctx) {
      const now = ctx.now();
      switch (action) {
        case "start":
          if (s.phase !== "ready") return false;
          s.phase = "open";
          s.since = now;
          return true;
        case "pause":
          if (s.phase !== "open") return false;
          s.spent = elapsed(s, now);
          s.since = 0;
          s.phase = "paused";
          return true;
        case "resume":
          if (s.phase !== "paused") return false;
          s.since = now;
          s.phase = "open";
          return true;
        case "lock":
          return lock(s, ctx);
        case "reveal":
          lock(s, ctx);
          if (s.phase !== "locked") return false;
          s.phase = "revealed";
          return true;
        case "leaderboard":
          if (!scored || s.phase !== "revealed") return false;
          s.phase = "leaderboard";
          return true;
        case "reset":
          return this.reset(s, ctx);
        default:
          throw refuse(400, `a ${type} supports ${commands.join(", ")}`);
      }
    },
    input(s, who, data, ctx) {
      const now = ctx.now();
      if (s.phase === "paused") throw refuse(409, "Paused; wait for the presenter");
      if (s.phase !== "open" || (s.config.timer && elapsed(s, now) >= realMs(s.config.timer))) throw refuse(409, "Answers are closed");
      const { choice: pick } = data || {};
      if (!Number.isInteger(pick) || pick < 0 || pick >= s.config.answers.length) throw refuse(400, "Unknown answer");
      const prior = s.answers.get(who.id);
      if (prior && prior.choice === pick) return false;
      if (prior && !s.config.change) throw refuse(409, "Your answer is locked in");
      s.answers.set(who.id, { choice: pick, at: elapsed(s, now) });
      return true;
    },
    view(s, ctx) {
      return { ...s.config, phase: s.phase, timer: timerView(s, ctx.now()), answered: s.answers.size, counts: counts(s) };
    },
    shared(s, ctx) {
      const shown = s.phase === "revealed" || s.phase === "leaderboard";
      return {
        question: s.config.question, answers: s.config.answers, change: s.config.change, scored,
        phase: s.phase, timer: timerView(s, ctx.now()), answered: s.answers.size,
        // the correct answer and the distribution never reach phones before the reveal
        counts: shown ? counts(s) : null, correct: shown ? s.config.correct : null,
        leaders: s.phase === "leaderboard" ? ctx.leaders() : null,
      };
    },
    you(s, who, ctx) {
      const mine = s.answers.get(who.id);
      const shown = s.phase === "revealed" || s.phase === "leaderboard";
      return {
        answer: mine ? mine.choice : null,
        ...(scored && shown ? { points: s.awarded.get(who.id) ?? 0 } : {}),
        ...(s.phase === "leaderboard" ? { rank: ctx.rank(who.id) } : {}),
      };
    },
    deadline(s) {
      return s.phase === "open" && s.config.timer ? s.since + realMs(s.config.timer) - s.spent : 0;
    },
    expire(s, ctx) {
      return lock(s, ctx);
    },
    reset(s, ctx) {
      if (s.phase === "ready") return false;
      for (const [pid, p] of s.awarded) ctx.award(pid, -p);
      s.awarded.clear();
      s.answers.clear();
      s.phase = "ready";
      s.spent = s.since = 0;
      return true;
    },
  };
}

/** The leaderboard: no inputs; reveal shows the room's cumulative scores (top ACTIVITY_LIMITS.leaders and your rank). */
const leaderboard = {
  type: "leaderboard",
  commands: ["reveal", "reset"],
  create(config = {}) {
    const { title = "Leaderboard" } = config;
    return { config: { title: text(title, ACTIVITY_LIMITS.question, "title") }, phase: "ready" };
  },
  actions: s => (s.phase === "ready" ? ["reveal"] : ["reset"]),
  command(s, action) {
    if (action === "reveal" || action === "reset") {
      const next = action === "reveal" ? "revealed" : "ready";
      if (s.phase === next) return false;
      s.phase = next;
      return true;
    }
    throw refuse(400, "a leaderboard supports reveal, reset");
  },
  input() {
    throw refuse(409, "Nothing to answer");
  },
  view: s => ({ ...s.config, phase: s.phase }),
  shared: (s, ctx) => ({ ...s.config, phase: s.phase, leaders: s.phase === "revealed" ? ctx.leaders() : null }),
  you: (s, who, ctx) => (s.phase === "revealed" ? { rank: ctx.rank(who.id) } : {}),
  deadline: () => 0,
  expire: () => false,
  reset(s) {
    return this.command(s, "reset");
  },
};

/** Built-in activity types by id. Add a type here, with its phone view in room/phone/page.mjs (room.md, "Activities"). */
export const ACTIVITIES = Object.freeze({
  quiz: choice({ type: "quiz", scored: true }),
  vote: choice({ type: "vote", scored: false }),
  leaderboard,
});
