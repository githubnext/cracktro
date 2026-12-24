// CracktroQuiz: live quiz, vote and leaderboard slides for the live room (room-activities.md, "Live quizzes" and
// "Activities"). Optional engine file, loaded after runtime.js and room.js:
//
//   CracktroQuiz.slide({ id, question, answers, correct, seconds })   a scored question (2-4 answers)
//   CracktroQuiz.vote({ id, question, answers })                       an unscored vote (2-6 answers, untimed by default)
//   CracktroQuiz.leaderboard({ id, title })                            the room's cumulative scores
//   CracktroQuiz.synth(def, { volume })                                CracktroDeck.synth plus the quiz soundtrack
//
// With a presenter token (serve.mjs --room) each slide registers its activity with the room when it is shown, renders
// the authoritative room state (phase, timer parameters, answered count, distribution, correct answer, leaders) and
// → drives it: Start, then Reveal, then the next slide. The presenter window's toolbar (engine/room.js) has every
// command. Without a room (standalone, Pages, a second viewer) the same slide runs a local countdown and reveal; the
// reading view lists the question and answers, and a PDF still shows the revealed answer.
//
// The room server owns timing: the deck only receives timer parameters and the elapsed time at each state change and
// derives the countdown with shownLeft, a verbatim copy of room/activity.mjs (room/activity.test.mjs checks they agree).
// Answers are data: text and names only ever reach the DOM as text, colours must be #rrggbb and icons are author files.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroQuiz = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  const doc = root.document;

  /** Default answer identities, in answer order. No logos: a silhouette, a name and an accent colour. */
  const IDENTITIES = Object.freeze([
    Object.freeze({ name: "Claude", color: "#ff8c42", shape: "triangle" }),
    Object.freeze({ name: "Copilot", color: "#a371f7", shape: "diamond" }),
    Object.freeze({ name: "Codex", color: "#f0f6fc", shape: "circle" }),
    Object.freeze({ name: "Pi", color: "#39ff14", shape: "square" }),
  ]);
  // votes may have five or six answers
  const EXTRA = [{ color: "#ffd33d", shape: "star" }, { color: "#58a6ff", shape: "hexagon" }];
  const SHAPE_PATHS = Object.freeze({
    triangle: "M12 2 23 21H1Z", diamond: "M12 1 23 12 12 23 1 12Z", circle: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Z",
    square: "M2 2h20v20H2Z", star: "M12 1l3.2 7 7.6.8-5.7 5.1 1.6 7.5L12 17.6 5.3 21.4l1.6-7.5L1.2 8.8 8.8 8Z",
    hexagon: "M6 2h12l6 10-6 10H6L0 12Z",
  });
  const TIMER = Object.freeze({ slow: 5, factor: 2 });
  const COLOR = /^#[0-9a-fA-F]{6}$/;
  const ID = /^[A-Za-z0-9_.-]{1,64}$/;
  const TIMERS = ["bar", "ring", "digits"];

  // ---------- timing (verbatim from room/activity.mjs) ----------
  const realMs = ({ seconds, slow, factor }) => ((seconds - slow) + slow * factor) * 1000;
  function shownLeft({ seconds, slow, factor }, elapsed) {
    const fast = (seconds - slow) * 1000, t = Math.max(0, elapsed);
    if (t <= fast) return seconds - t / 1000;
    return Math.max(0, slow - (t - fast) / (factor * 1000));
  }
  const points = (timer, elapsed) => (timer ? Math.round(500 + (500 * shownLeft(timer, elapsed)) / timer.seconds) : 1000);

  function timerOf(seconds, slow) {
    if (seconds === null || seconds === undefined || seconds === false) return null;
    if (!(Number.isFinite(seconds) && seconds >= 5 && seconds <= 600)) throw new Error("CracktroQuiz: seconds must be 5-600");
    if (slow === false || slow === null) return { seconds, slow: 0, factor: 1 };
    const s = slow === undefined || slow === true ? {} : slow;
    const out = { seconds, slow: s.seconds ?? TIMER.slow, factor: s.factor ?? TIMER.factor };
    if (!(out.slow >= 1 && out.slow <= 10 && out.slow < seconds)) throw new Error("CracktroQuiz: slow.seconds must be 1-10 and below seconds");
    if (!(out.factor >= 1 && out.factor <= 4)) throw new Error("CracktroQuiz: slow.factor must be 1-4");
    return out;
  }

  // ---------- soundtrack ----------
  // An original Cracktro quiz theme on the deck's synth kit: one lookahead sequencer, so a phase change lands on the
  // next sixteenth and the loops stay seamless. Modes: lobby (half-time kick, pad, the hook on bells), question (four
  // on the floor and an acid bass, tempo and layers rising with `tension`), final (146 BPM, snare roll and riser),
  // paused (a low pad), reveal (a stinger, then an afterglow loop) and celebrate (the hook in major over full drums).
  // It plays on the persistent echo-free bus, stops while the deck is muted and starts only once the browser allows
  // audio (the deck unlocks it on the first key or click).
  const HOOK = [69, 72, 76, 74, 72, 69, 67, 69]; // A C E D C A G A: the Cracktro quiz hook
  const HOOK_MAJOR = [69, 73, 76, 78, 76, 73, 71, 81];
  const BASS = [45, 45, 57, 45, 48, 45, 55, 52, 45, 45, 57, 45, 50, 48, 43, 45];
  function soundtrack(kit, options = {}) {
    let volume = Math.min(1, Math.max(0, options.volume ?? 0.8));
    let mode = null, tension = 0, bus = null, timer = null, next = 0, step = 0, stopping = null;
    const bpm = () => ({ lobby: 118, question: 126 + 14 * tension, final: 146, paused: 100, reveal: 120, celebrate: 132 })[mode] || 120;
    const noiseHit = (t, dur, vol, type, f, q = 1) => {
      const ac = kit.ac, src = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = kit.noise();
      bf.type = type;
      bf.frequency.setValueAtTime(f, t);
      bf.Q.value = q;
      src.connect(bf);
      bf.connect(g);
      g.connect(bus);
      kit.env(g, t, 0.002, vol, dur);
      src.start(t, Math.random() * 0.5);
      src.stop(t + dur + 0.05);
    };
    const kick = (t, vol = 0.8) => kit.osc("sine", 150, t, 0.32, vol, { f1: 46, dest: bus, a: 0.002 });
    const hat = (t, vol) => noiseHit(t, 0.05, vol, "highpass", 8200);
    const clap = t => [0, 0.012, 0.024].forEach(d => noiseHit(t + d, d ? 0.03 : 0.14, 0.16, "bandpass", 1500, 1.3));
    function play(i, t, s16) {
      const bar = (step / 16) | 0, n = i % 8;
      switch (mode) {
        case "lobby":
          if (i === 0 || i === 8) kick(t, 0.55);
          if (i % 4 === 2) hat(t, 0.05);
          if (i === 0 && bar % 2 === 0) kit.pad([57, 60, 64, 69], t, s16 * 30, 0.05, "sawtooth", 1400, bus);
          if (bar % 2 === 1 && i % 2 === 0) kit.bell(HOOK[n] + 12, t, 0.035, 0.6, bus);
          break;
        case "question":
          if (i % 4 === 0) kick(t);
          if (i % 4 === 2) hat(t, 0.09);
          if (tension > 0.6 && i % 2 === 1) hat(t, 0.035);
          if (tension > 0.35 && (i === 4 || i === 12)) clap(t);
          kit.tone(BASS[i], t, { type: "sawtooth", dur: s16 * 0.9, vol: 0.07, cutoff: 500 + 2400 * tension, dest: bus });
          if (tension > 0.5 && i % 2 === 0) kit.tone(HOOK[n] + 12, t, { type: "square", dur: s16 * 1.6, vol: 0.025, cutoff: 3600, dest: bus });
          break;
        case "final":
          if (i % 4 === 0) kick(t, 0.9);
          hat(t, i % 2 ? 0.05 : 0.09);
          if (i >= 8 || i % 4 === 2) noiseHit(t, 0.06, 0.05 + 0.006 * i, "bandpass", 1800 + 140 * i, 2);
          kit.tone(BASS[i] + 5, t, { type: "sawtooth", dur: s16 * 0.8, vol: 0.08, cutoff: 3200, dest: bus });
          if (i % 2 === 0) kit.tone(HOOK[n] + 17, t, { type: "square", dur: s16 * 1.2, vol: 0.03, cutoff: 4200, dest: bus });
          break;
        case "paused":
          if (i === 0) kit.pad([45, 52, 57], t, s16 * 15, 0.04, "triangle", 900, bus);
          break;
        case "reveal":
          if (i === 0 && bar % 2 === 0) kit.pad([57, 61, 64, 69], t, s16 * 30, 0.04, "sawtooth", 1800, bus);
          if (i % 4 === 2) hat(t, 0.04);
          if (i === 0 || i === 8) kick(t, 0.4);
          break;
        case "celebrate":
          if (i % 4 === 0) kick(t);
          if (i % 4 === 2) hat(t, 0.1);
          if (i === 4 || i === 12) clap(t);
          kit.tone(BASS[i] + 4 * (BASS[i] % 12 === 0 ? 1 : 0), t, { type: "sawtooth", dur: s16 * 0.9, vol: 0.06, cutoff: 2600, dest: bus });
          if (i % 2 === 0) kit.bell(HOOK_MAJOR[n] + 12, t, 0.05, 0.5, bus);
          break;
      }
    }
    function schedule() {
      const ac = kit.ac;
      if (!ac || !bus) return;
      if (kit.muted) return stop(0.1);
      if (ac.state !== "running") {
        next = ac.currentTime + 0.05;
        return;
      }
      while (next < ac.currentTime + 0.12) {
        const s16 = 60 / bpm() / 4;
        play(step % 16, next, s16);
        next += s16;
        step++;
      }
    }
    function start() {
      if (kit.muted || !kit.init() || !kit.dry) return false;
      const ac = kit.ac, t = ac.currentTime;
      clearTimeout(stopping);
      stopping = null;
      if (!bus) {
        bus = ac.createGain();
        bus.gain.setValueAtTime(0.0001, t);
        bus.connect(kit.dry);
        next = t + 0.05;
        step = 0;
      }
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), t + 0.3);
      timer ||= setInterval(schedule, 25);
      schedule();
      return true;
    }
    function stop(fade = 0.5) {
      clearInterval(timer);
      timer = null;
      mode = null;
      const b = bus, ac = kit.ac;
      bus = null;
      if (!b || !ac) return;
      const t = ac.currentTime;
      b.gain.cancelScheduledValues(t);
      b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), t);
      b.gain.exponentialRampToValueAtTime(0.0001, t + fade);
      stopping = setTimeout(() => b.disconnect(), fade * 1000 + 100);
    }
    const stinger = fn => kit.play(t => bus && fn(t));
    return {
      /** Switches the loop: "lobby", "question", "final", "paused", "reveal", "celebrate", or null to fade out. */
      mode(name) {
        if (!name) return stop();
        if (name === mode && timer) return;
        const before = mode;
        mode = name;
        if (!start()) return (mode = null);
        if (name === "question" && before !== "paused" && before !== "final") stinger(t => [69, 76, 81].forEach((m, i) => kit.bell(m, t + i * 0.07, 0.07, 0.8, bus)));
        if (name === "reveal") stinger(t => {
          noiseHit(t, 1.4, 0.12, "highpass", 5000);
          kit.pad([57, 61, 64, 69, 73], t, 2.4, 0.09, "sawtooth", 3000, bus);
          HOOK_MAJOR.slice(0, 4).forEach((m, i) => kit.bell(m + 12, t + 0.1 + i * 0.09, 0.07, 1.2, bus));
        });
        if (name === "celebrate") stinger(t => HOOK_MAJOR.forEach((m, i) => kit.tone(m, t + i * 0.11, { type: "square", dur: 0.2, vol: 0.05, cutoff: 5000, dest: bus })));
      },
      /** 0..1: how far into the question; raises tempo and layers. */
      tension(k) {
        tension = Math.min(1, Math.max(0, +k || 0));
      },
      /** Answers lock: a low hit. */
      lock: () => stinger(t => (kick(t, 1), kit.tone(33, t, { type: "sawtooth", dur: 0.6, vol: 0.09, cutoff: 700, dest: bus }))),
      volume(v) {
        volume = Math.min(1, Math.max(0, +v || 0));
        if (bus && kit.ac) bus.gain.setTargetAtTime(Math.max(0.0001, volume), kit.ac.currentTime, 0.05);
        return volume;
      },
      get current() {
        return mode;
      },
    };
  }
  /** CracktroDeck.synth with the quiz soundtrack as `sound.quiz`; `options.volume` (0..1, default 0.8). */
  function synth(def = {}, options = {}) {
    const D = root.CracktroDeck;
    const wrap = d => ({
      soundtrack: false, // The quiz already owns a continuous sequencer.
      ...d,
      extend(kit, sound) {
        return { ...(d.extend ? d.extend(kit, sound) : {}), quiz: soundtrack(kit, options) };
      },
    });
    return D.synth(typeof def === "function" ? kit => wrap(def(kit)) : wrap(def));
  }

  // ---------- shared CSS ----------
  const CSS = `
.cq { display: flex; flex-direction: column; gap: 26px; padding: 64px 96px 72px; color: #f0f6fc; }
.cq-top { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; margin: 0; font: 600 24px/1.2 var(--mono); color: #9198a1; text-transform: uppercase; letter-spacing: .08em; }
.cq-live b { color: #f0f6fc; font-variant-numeric: tabular-nums; }
.cq-q { margin: 0; font: 700 64px/1.12 var(--display); text-wrap: balance; max-width: 1680px; }
.cq-clock { display: flex; align-items: center; gap: 28px; height: 72px; --p: 1; }
.cq-clock[hidden] { display: none; }
.cq-track { position: relative; flex: 1; height: 16px; border-radius: 8px; background: #ffffff1a; overflow: hidden; }
.cq-fill { position: absolute; inset: 0; transform-origin: left; transform: scaleX(var(--p)); background: linear-gradient(90deg, #39ff14, #ffd33d); border-radius: inherit; }
.cq-num { min-width: 2.2ch; font: 800 72px/1 var(--mono); text-align: right; font-variant-numeric: tabular-nums; }
.cq-clock.slow .cq-fill { background: linear-gradient(90deg, #ff5f56, #ff8c42); }
.cq-clock.slow .cq-num { color: #ff7b72; }
.cq-clock.slow:not(.calm) .cq-num { animation: cq-beat var(--beat, 1s) ease-out infinite; }
.cq-clock.paused .cq-num, .cq-clock.paused .cq-track { opacity: .45; }
.cq-clock.digits .cq-track { display: none; }
.cq-clock.digits .cq-num { font-size: 96px; }
.cq-clock.ring { justify-content: flex-end; }
.cq-clock.ring .cq-track { flex: 0 0 72px; height: 72px; border-radius: 50%; background: conic-gradient(#39ff14 calc(var(--p) * 360deg), #ffffff1a 0); }
.cq-clock.ring.slow .cq-track { background: conic-gradient(#ff7b72 calc(var(--p) * 360deg), #ffffff1a 0); }
.cq-clock.ring .cq-fill { display: none; }
@keyframes cq-beat { 0% { transform: scale(1.18); } 100% { transform: scale(1); } }
.cq-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin: 0; padding: 0; list-style: none; flex: 1; align-content: start; }
.cq-grid.n5, .cq-grid.n6 { grid-template-columns: 1fr 1fr 1fr; }
.cq-a { position: relative; display: grid; grid-template-columns: 64px 1fr auto; grid-template-rows: auto auto; align-items: center; column-gap: 22px; row-gap: 10px; min-height: 150px; padding: 22px 28px;
  border: 2px solid color-mix(in srgb, var(--c) 55%, transparent); border-radius: 18px; background: color-mix(in srgb, var(--c) 10%, #0d1117cc); overflow: hidden;
  transition: opacity .5s, transform .5s, border-color .5s, box-shadow .5s; }
.cq-shape { grid-row: 1 / 3; width: 64px; height: 64px; fill: var(--c); filter: drop-shadow(0 0 12px color-mix(in srgb, var(--c) 60%, transparent)); }
.cq-icon { grid-row: 1 / 3; width: 64px; height: 64px; object-fit: contain; }
.cq-name { font: 700 22px/1 var(--mono); color: var(--c); text-transform: uppercase; letter-spacing: .1em; }
.cq-text { grid-column: 2 / 4; font: 600 36px/1.2 var(--sans); }
.cq-count { grid-row: 1; grid-column: 3; font: 700 26px/1 var(--mono); font-variant-numeric: tabular-nums; opacity: 0; transition: opacity .4s; }
.cq-bar { position: absolute; left: 0; bottom: 0; height: 8px; width: 100%; transform-origin: left; transform: scaleX(0); background: var(--c); transition: transform .9s cubic-bezier(.2, .8, .2, 1); }
.cq[data-show~="counts"] .cq-count { opacity: 1; }
.cq[data-show~="counts"] .cq-bar { transform: scaleX(var(--share, 0)); }
.cq[data-show~="correct"] .cq-a:not(.right) { opacity: .32; transform: scale(.97); }
.cq[data-show~="correct"] .cq-a.right { border-color: var(--c); box-shadow: 0 0 0 4px var(--c), 0 0 60px color-mix(in srgb, var(--c) 55%, transparent); }
.cq[data-show~="correct"]:not(.calm) .cq-a.right { animation: cq-win .9s cubic-bezier(.2, 1.4, .4, 1) both; }
.cq-a.right::after { content: "✓ Correct"; position: absolute; top: 14px; right: 18px; padding: 6px 12px; border-radius: 999px; background: var(--c); color: #0d1117; font: 800 18px/1 var(--mono); opacity: 0; }
.cq[data-show~="correct"] .cq-a.right::after { opacity: 1; }
.cq[data-show~="correct"] .cq-a.right .cq-count { grid-column: 3; margin-top: 34px; }
@keyframes cq-win { 0% { transform: scale(.96); } 55% { transform: scale(1.04); } 100% { transform: scale(1); } }
.cq-foot { margin: 0; min-height: 30px; font: 500 24px/1.25 var(--mono); color: #9198a1; }
.cq-board { position: absolute; inset: 0; display: none; flex-direction: column; justify-content: center; gap: 18px; padding: 72px 240px; background: #0d1117f2; }
.cq[data-show~="board"] .cq-board { display: flex; }
.cq-board h3 { margin: 0 0 12px; font: 800 64px/1 var(--display); text-align: center; }
.cq-leaders { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; }
.cq-leader { display: grid; grid-template-columns: 72px 1fr auto; align-items: center; gap: 20px; padding: 12px 24px; border-radius: 14px; background: #ffffff0d; font: 600 34px/1.2 var(--sans);
  --d: 0s; }
.cq-leader:nth-child(1) { background: linear-gradient(90deg, #ffd33d40, #ffffff0d); }
.cq-leader b { font: 800 34px/1 var(--mono); color: #ffd33d; text-align: center; }
.cq-leader span:last-child { font: 700 34px/1 var(--mono); font-variant-numeric: tabular-nums; }
.cq-leader .who { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cq-board.on:not(.calm) .cq-leader { animation: cq-rise .6s cubic-bezier(.2, .9, .3, 1.2) var(--d) both; }
@keyframes cq-rise { from { opacity: 0; transform: translateY(40px) scale(.96); } to { opacity: 1; transform: none; } }
.cq-empty { margin: 0; font: 500 30px/1.4 var(--sans); color: #9198a1; text-align: center; }
.cq-confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cq-confetti i { position: absolute; top: -40px; width: 18px; height: 18px; background: var(--c); animation: cq-fall var(--t, 3s) linear var(--d, 0s) both; }
@keyframes cq-fall { to { transform: translate(var(--x, 0), 1200px) rotate(720deg); } }
.cq-lb { position: relative; }
.cq-lb .cq-board { position: static; display: flex; background: none; padding: 0 200px; flex: 1; }
.cq.calm .cq-confetti { display: none; }
@media (prefers-reduced-motion: reduce) {
  .cq-a, .cq-bar, .cq-count { transition: none; }
  .cq .cq-a.right, .cq-clock.slow .cq-num, .cq-board .cq-leader { animation: none !important; }
  .cq-confetti { display: none; }
}`;
  let cssUsed = false;
  const takeCss = () => (cssUsed ? "" : ((cssUsed = true), CSS));

  // ---------- room plumbing ----------
  const room = () => root.CracktroRoom || null;
  const hasToken = () => {
    const s = room()?.status?.();
    return s === "live" || s === "connecting" || s === "offline";
  };
  const deckFlag = name => Boolean(root.CracktroDeck?.[name]);
  // Commands go out only from a live room on a slide shown live (not an export or embed); otherwise → moves on.
  const canCommand = id => room()?.status?.() === "live" && liveSlide === id && !deckFlag("embed");
  const calm = () => Boolean(root.CracktroDeck?.reducedMotion?.());
  // The room state and when it arrived: timers are derived from (elapsed + time since arrival).
  let seen = null, anchor = 0, subscribed = false;
  const views = new Set();
  function subscribe() {
    if (subscribed || !room()?.on) return;
    subscribed = true;
    room().on(state => {
      if (state && state !== seen) {
        seen = state;
        anchor = performance.now();
      }
      for (const v of views) v.sync();
    });
  }
  // Commands only run while a slide is shown live: never while a PDF, capture or video steps through the deck, and
  // never in an embed (`cracktro:slide` carries `exporting`).
  let liveSlide = "";
  if (doc) root.addEventListener?.("cracktro:slide", e => (liveSlide = e.detail && !e.detail.exporting ? e.detail.id || "" : ""));
  // One request registers the activity (idempotent) and runs the action, guarded by the round the deck last saw.
  const command = (activity, action, seenActivity) =>
    room().command({ op: "activity", activity, id: activity.id, action, ...(seenActivity ? { round: seenActivity.round } : {}) });
  const send = promise => promise?.catch?.(error => root.console?.warn(error.message));

  function displayName(p) {
    return p.anonymous ? p.login.charAt(0).toUpperCase() + p.login.slice(1) : `@${p.login}`;
  }
  function boardList(h, leaders, limit) {
    if (!leaders || !leaders.length) return h("p", { class: "cq-empty" }, "No scores yet.");
    return h("ol", { class: "cq-leaders" }, leaders.slice(0, limit).map((p, i) => {
      const li = h("li", { class: "cq-leader" }, h("b", {}, String(p.rank)), h("span", { class: "who" }, displayName(p)), h("span", {}, String(p.score)));
      li.style.setProperty("--d", `${(Math.min(limit, leaders.length) - 1 - i) * 0.12}s`);
      return li;
    }));
  }
  function confetti(h, colors) {
    const box = h("div", { class: "cq-confetti", "aria-hidden": "true" });
    for (let i = 0; i < 48; i++) {
      const bit = h("i", {});
      bit.style.left = `${(i * 37) % 100}%`;
      bit.style.setProperty("--c", colors[i % colors.length]);
      bit.style.setProperty("--d", `${((i * 53) % 20) / 10}s`);
      bit.style.setProperty("--t", `${2.4 + ((i * 29) % 15) / 10}s`);
      bit.style.setProperty("--x", `${((i * 71) % 300) - 150}px`);
      if (i % 3 === 0) bit.style.borderRadius = "50%";
      box.append(bit);
    }
    return box;
  }

  // ---------- music hooks: the quiz soundtrack when the deck has it, else the built-in techno bed ----------
  const LEVELS = { lobby: 0.3, paused: 0.15, final: 1, reveal: 0.4, celebrate: 0.7 };
  function musicFor(sound, enabled) {
    if (!enabled || !sound) return { mode() {}, tension() {}, lock() {} };
    const q = enabled !== "techno" && sound.quiz;
    let last = -1;
    const bed = level => {
      const k = Math.round(level * 20) / 20;
      if (k !== last) sound.techno?.((last = k));
    };
    return {
      mode(name) {
        if (q) return q.mode(name);
        if (!name) return bed(0);
        if (name !== "question") bed(LEVELS[name] ?? 0.4);
      },
      tension(k) {
        if (q) return q.tension(k);
        bed(0.55 + 0.3 * k);
      },
      lock() {
        if (q) q.lock();
      },
    };
  }

  // ---------- the question slide ----------
  function resolveAnswers(answers, identities, scored) {
    const [lo, hi] = scored ? [2, 4] : [2, 6];
    if (!Array.isArray(answers) || answers.length < lo || answers.length > hi) throw new Error(`CracktroQuiz: a ${scored ? "quiz" : "vote"} needs ${lo}-${hi} answers`);
    const base = identities === "letters" ? [] : Array.isArray(identities) ? identities : IDENTITIES;
    return answers.map((a, i) => {
      const o = typeof a === "string" ? { text: a } : { ...a };
      const id = base[i] || (identities === "letters" ? { ...IDENTITIES[i], name: undefined } : null) || EXTRA[i - IDENTITIES.length] || {};
      const out = { text: o.text, name: o.name ?? id.name, color: o.color ?? id.color ?? "#f0f6fc", shape: o.shape ?? id.shape ?? "circle", icon: o.icon ?? id.icon };
      if (typeof out.text !== "string" || !out.text.trim() || out.text.length > 80) throw new Error(`CracktroQuiz: answer ${i + 1} text must be 1-80 characters`);
      if (out.name !== undefined && (typeof out.name !== "string" || !out.name.trim() || out.name.length > 24)) throw new Error(`CracktroQuiz: answer ${i + 1} name must be 1-24 characters`);
      if (!COLOR.test(out.color)) throw new Error(`CracktroQuiz: answer ${i + 1} color must be #rrggbb`);
      if (!SHAPE_PATHS[out.shape]) throw new Error(`CracktroQuiz: answer ${i + 1} shape must be one of ${Object.keys(SHAPE_PATHS).join(", ")}`);
      return out;
    });
  }
  const letter = i => String.fromCharCode(65 + i);
  const label = (a, i) => a.name || letter(i);

  /** Registers a live question slide (CracktroDeck.slide) and returns its activity config. */
  function slide(cfg) {
    const { activity, build } = questionModule(cfg, () => liveSlide === cfg.id && !deckFlag("embed"));
    root.CracktroDeck.slide({ id: cfg.id, css: takeCss(), build });
    return activity;
  }

  function questionModule(cfg, isLive) {
    const scored = cfg.vote !== true;
    const { id, question, kicker = scored ? "Live quiz" : "Live vote", timer: look = "bar", music = true, notes, group } = cfg;
    if (typeof id !== "string" || !ID.test(id)) throw new Error("CracktroQuiz: id must be 1-64 letters, digits, '_', '.' or '-'");
    if (typeof question !== "string" || !question.trim() || question.length > 280) throw new Error(`CracktroQuiz: #${id} question must be 1-280 characters`);
    if (look !== false && !TIMERS.includes(look)) throw new Error(`CracktroQuiz: #${id} timer must be ${TIMERS.join(", ")} or false`);
    const answers = resolveAnswers(cfg.answers, cfg.identities, scored);
    const correct = scored ? cfg.correct : null;
    if (scored && !(Number.isInteger(correct) && correct >= 0 && correct < answers.length)) throw new Error(`CracktroQuiz: #${id} correct must be an answer index`);
    const timing = timerOf(cfg.seconds === undefined ? (scored ? 20 : null) : cfg.seconds, cfg.slow);
    const activity = {
      type: scored ? "quiz" : "vote", id, slide: id, question,
      answers: answers.map(({ text, name, color, shape }) => ({ text, ...(name ? { name } : {}), color, shape })),
      ...(scored ? { correct } : {}), seconds: timing ? timing.seconds : null,
      ...(timing ? { slow: timing.slow ? { seconds: timing.slow, factor: timing.factor } : false } : {}),
      ...(!scored && typeof cfg.change === "boolean" ? { change: cfg.change } : {}),
    };
    const answerList = answers.map((a, i) => `${label(a, i)}: ${a.text}`);
    return {
      activity,
      build: services => {
        const { h, s } = services;
        const tiles = answers.map((a, i) => {
          const tile = h("li", { class: "cq-a", "aria-label": `${label(a, i)}: ${a.text}` },
            a.icon ? h("img", { class: "cq-icon", src: a.icon, alt: "" }) : s("svg", { class: "cq-shape", viewBox: "0 0 24 24", "aria-hidden": "true" }, s("path", { d: SHAPE_PATHS[a.shape] })),
            h("span", { class: "cq-name" }, label(a, i)),
            h("span", { class: "cq-text" }, a.text),
            h("span", { class: "cq-count" }, ""),
            h("span", { class: "cq-bar", "aria-hidden": "true" }));
          tile.style.setProperty("--c", a.color);
          return tile;
        });
        const live = h("span", { class: "cq-live", role: "status" });
        const num = h("span", { class: "cq-num", role: "timer", "aria-label": "Seconds left" });
        const fill = h("span", { class: "cq-fill" });
        const clockEl = h("div", { class: `cq-clock ${look || ""}`, hidden: true }, h("span", { class: "cq-track", "aria-hidden": "true" }, fill), num);
        const foot = h("p", { class: "cq-foot", "aria-live": "polite" });
        const boardBox = h("div", { class: "cq-board", "aria-label": "Leaderboard" });
        const el = h("section", { class: "slide cq", "data-phase": "ready", "data-show": "" },
          h("p", { class: "cq-top" }, h("span", {}, kicker), live),
          h("h2", { class: "cq-q" }, question),
          clockEl,
          h("ol", { class: `cq-grid n${answers.length}` }, tiles),
          foot, boardBox);
        const music$ = () => musicFor(services.sound, music);
        let mus = music$();

        // local (standalone) state, used without a presenter token
        const local = { phase: "ready", since: 0, spent: 0 };
        let shown = false, ticked = -1, lastPhase = "", boardKey = "";
        const inRoom = () => hasToken();
        const remote = () => {
          const a = seen?.activity;
          return a && a.id === id ? a : null;
        };
        // the state this slide shows: the room's for this activity, the local one otherwise
        function view() {
          if (inRoom()) {
            const a = remote();
            if (a) return { phase: a.phase, timer: a.timer, answered: a.answered, counts: a.counts, correct: a.correct, count: seen.count, leaders: seen.leaders, round: a.round, at: anchor };
            return { phase: "ready", timer: timing && { ...timing, elapsed: 0, running: false }, answered: 0, counts: null, correct: null, count: seen?.count ?? 0 };
          }
          const now = performance.now();
          return {
            phase: local.phase, local: true, correct,
            timer: timing && { ...timing, elapsed: local.spent + (local.since ? now - local.since : 0), running: Boolean(local.since) },
          };
        }
        const elapsedOf = v => (v.timer ? v.timer.elapsed + (v.timer.running && !v.local ? performance.now() - v.at : 0) : 0);
        function register() {
          if (!inRoom() || !isLive()) return;
          send(room().activity(activity));
        }
        function act(action) {
          if (room()?.status?.() !== "live" || !isLive()) return false;
          send(command(activity, action, remote()));
          return true;
        }
        function render() {
          const v = view();
          const phase = v.phase;
          el.dataset.phase = phase;
          el.classList.toggle("calm", calm());
          clockEl.classList.toggle("calm", calm());
          const showCounts = !v.local && (phase === "locked" || phase === "revealed" || phase === "leaderboard") && Array.isArray(v.counts);
          const showCorrect = scored && (phase === "revealed" || phase === "leaderboard");
          el.dataset.show = [showCounts && "counts", showCorrect && "correct", phase === "leaderboard" && "board"].filter(Boolean).join(" ");
          tiles.forEach((t, i) => t.classList.toggle("right", showCorrect && i === (v.local ? correct : v.correct ?? correct)));
          if (showCounts) {
            const total = v.counts.reduce((x, y) => x + y, 0) || 1;
            tiles.forEach((t, i) => {
              t.style.setProperty("--share", (v.counts[i] / total).toFixed(3));
              t.querySelector(".cq-count").textContent = `${v.counts[i]} · ${Math.round((100 * v.counts[i]) / total)}%`;
            });
          }
          live.textContent = "";
          if (!v.local) live.append(h("b", {}, String(v.answered ?? 0)), ` / ${v.count ?? 0} answered`);
          foot.textContent = v.local
            ? { ready: "Press → to start the countdown", open: "Press → to reveal the answer", paused: "Paused", locked: "Press → to reveal", revealed: scored ? `Answer: ${label(answers[correct], correct)}, ${answers[correct].text}` : "" }[phase] || ""
            : { ready: "Waiting for Start · press → or use the toolbar", open: scored ? (timing ? "Answer on your phone: fast and right scores most" : "Answer on your phone") : "Vote on your phone", paused: "Paused", locked: "Answers locked", revealed: scored ? "" : "Thanks for voting", leaderboard: "" }[phase] || "";
          if (phase === "leaderboard") {
            const key = JSON.stringify(v.leaders || []);
            if (key !== boardKey) {
              boardKey = key;
              boardBox.replaceChildren(h("h3", {}, "Leaderboard"), boardList(h, v.leaders, 5));
              boardBox.classList.remove("on");
              void boardBox.offsetWidth;
              boardBox.classList.add("on");
              boardBox.classList.toggle("calm", calm());
            }
          }
          if (phase !== lastPhase) {
            const before = lastPhase;
            lastPhase = phase;
            if (shown) {
              if (phase === "locked" && before === "open") mus.lock();
              mus.mode({ ready: "lobby", open: "question", paused: "paused", locked: "paused", revealed: "reveal", leaderboard: "celebrate" }[phase]);
            }
          }
          paintClock(v);
        }
        function paintClock(v) {
          if (!look || !v.timer || v.phase === "ready" || v.phase === "revealed" || v.phase === "leaderboard") {
            clockEl.hidden = true;
            return;
          }
          clockEl.hidden = false;
          const t = v.timer, done = v.phase === "locked" ? 0 : shownLeft(t, elapsedOf(v));
          const text = String(Math.ceil(done));
          if (num.textContent !== text) num.textContent = text;
          clockEl.style.setProperty("--p", (done / t.seconds).toFixed(4));
          const slowNow = t.slow > 0 && done <= t.slow && v.phase !== "locked";
          clockEl.classList.toggle("slow", slowNow);
          clockEl.classList.toggle("paused", v.phase === "paused");
          clockEl.style.setProperty("--beat", `${t.factor}s`);
          if (!shown || v.phase !== "open") return;
          // tension follows the displayed countdown; in the final seconds the break timer's tick sounds each second
          if (slowNow) mus.mode("final");
          else mus.tension(1 - done / t.seconds);
          const beat = Math.floor(done);
          if (slowNow && beat >= 1 && beat !== ticked && (done - beat) * t.factor < 0.25) {
            ticked = beat;
            services.sound?.clock?.tick?.(beat, (done - beat) * t.factor);
          }
          if (v.local && done <= 0) lockLocal();
        }
        function lockLocal() {
          local.spent += local.since ? performance.now() - local.since : 0;
          local.since = 0;
          local.phase = "locked";
          render();
        }
        const steps = v => ({ ready: 0, open: 1, paused: 1, locked: 1 })[v.phase] ?? 2;
        const self = {
          sync() {
            if (shown) render();
          },
        };
        return {
          el,
          notes: notes || `${scored ? "Live quiz" : "Live vote"}. → starts the question, → again ${scored ? "reveals the answer" : "shows the results"}, then moves on. The presenter toolbar pauses, locks, shows the leaderboard or resets.${scored ? ` Correct: ${label(answers[correct], correct)}, ${answers[correct].text}.` : ""}`,
          group,
          reading: {
            summary: question,
            blocks: [
              { type: "table", caption: scored ? "Answers" : "Choices", columns: ["", "Answer"], rows: answers.map((a, i) => [label(a, i), a.text]) },
              ...(scored ? [{ type: "text", text: `Correct answer: ${label(answers[correct], correct)}, ${answers[correct].text}.` }] : []),
              { type: "text", text: scored ? (timing ? `Live quiz: ${timing.seconds} seconds; a correct answer scores 500 points plus up to 500 for speed.` : "Live quiz: a correct answer scores 1000 points.") : "Live vote: unscored." },
            ],
          },
          enter() {
            shown = true;
            ticked = -1;
            lastPhase = "";
            boardKey = "";
            mus = music$();
            subscribe();
            views.add(self);
            // the cracktro:slide event follows enter(); register once it has marked this slide live
            setTimeout(register, 0);
            render();
          },
          leave() {
            shown = false;
            views.delete(self);
            mus.mode(null);
            if (local.phase !== "ready" && local.phase !== "revealed") local.phase = "ready";
          },
          tick() {
            if (!shown) return;
            const v = view();
            if (v.phase === "open" || v.phase === "paused") paintClock(v);
          },
          still() {
            // the PDF page: the answers with the correct one revealed (a vote shows its choices)
            el.dataset.phase = "revealed";
            el.dataset.show = scored ? "correct" : "";
            tiles.forEach((t, i) => t.classList.toggle("right", scored && i === correct));
            clockEl.hidden = true;
            foot.textContent = scored ? `Answer: ${label(answers[correct], correct)}, ${answers[correct].text}` : answerList.join(" · ");
            live.textContent = "";
          },
          steps() {
            return [inRoom() && (room()?.status?.() !== "live" || !isLive()) ? 2 : Math.min(2, steps(view())), 2];
          },
          remaining: () => 0,
          onNext() {
            const v = view();
            const at = steps(v);
            if (at >= 2) return false;
            if (v.local) {
              if (at === 0) {
                local.phase = "open";
                local.since = performance.now();
                local.spent = 0;
              } else {
                local.phase = "revealed";
                local.since = 0;
              }
              render();
              return true;
            }
            return act(at === 0 ? "start" : "reveal");
          },
          onPrev() {
            if (inRoom() || local.phase === "ready") return false;
            local.phase = "ready";
            local.since = local.spent = 0;
            render();
            return true;
          },
        };
      },
    };
  }
  const vote = cfg => slide({ ...cfg, vote: true });

  // Generated checkpoints already own a slide; mount the same quiz view without registering a new deck module.
  function mountQuestion(el, cfg, services, isLive) {
    const view = questionModule(cfg, isLive).build(services);
    if (!doc.getElementById("cracktro-mounted-quiz-css"))
      doc.head.append(services.h("style", { id: "cracktro-mounted-quiz-css", textContent: `${CSS}\n.ck-room > .cq { position: absolute; inset: 0; background: #0d1117; }` }));
    view.el.classList.remove("slide");
    el.append(view.el);
    return view;
  }

  /** Registers a leaderboard slide: → reveals the room's cumulative scores (top `count`, default 10). */
  function leaderboard(cfg = {}) {
    const D = root.CracktroDeck;
    const { id = "leaderboard", title = "Leaderboard", kicker = "Live quiz", count = 10, music = true, notes, group } = cfg;
    if (!ID.test(id)) throw new Error("CracktroQuiz: id must be 1-64 letters, digits, '_', '.' or '-'");
    if (typeof title !== "string" || !title.trim() || title.length > 280) throw new Error("CracktroQuiz: title must be 1-280 characters");
    const activity = { type: "leaderboard", id, slide: id, title };
    D.slide({
      id,
      css: takeCss(),
      build: services => {
        const { h } = services;
        const board = h("div", { class: "cq-board", role: "region", "aria-label": title });
        const foot = h("p", { class: "cq-foot", "aria-live": "polite" });
        const party = h("div", {});
        const el = h("section", { class: "slide cq cq-lb" }, h("p", { class: "cq-top" }, h("span", {}, kicker)), h("h2", { class: "cq-q" }, title), board, foot, party);
        let shown = false, key = "", mus = musicFor(services.sound, music), lastPhase = "";
        const colors = IDENTITIES.map(i => i.color);
        const remote = () => (seen?.activity?.id === id ? seen.activity : null);
        function render() {
          const room$ = hasToken();
          const phase = room$ ? remote()?.phase || "ready" : "local";
          const revealed = phase === "revealed";
          const k = JSON.stringify([phase, revealed ? seen?.leaders : null]);
          if (k === key) return;
          key = k;
          el.classList.toggle("calm", calm());
          if (!room$) {
            board.replaceChildren(h("p", { class: "cq-empty" }, "Scores appear here when the live room is on."));
            foot.textContent = "";
          } else if (!revealed) {
            board.replaceChildren(h("p", { class: "cq-empty" }, "Who knows their agents best?"));
            foot.textContent = "Press → to reveal the leaderboard";
          } else {
            board.replaceChildren(boardList(h, seen.leaders, count));
            board.classList.remove("on");
            void board.offsetWidth;
            board.classList.add("on");
            board.classList.toggle("calm", calm());
            foot.textContent = `${seen.count} players`;
          }
          if (phase !== lastPhase) {
            lastPhase = phase;
            party.replaceChildren(...(revealed && !calm() ? [confetti(h, colors)] : []));
            if (shown) mus.mode(revealed ? "celebrate" : "lobby");
          }
        }
        const self = { sync: () => shown && render() };
        return {
          el,
          group,
          notes: notes || "Leaderboard. → reveals the room's cumulative quiz scores; the presenter toolbar can hide them again.",
          reading: { summary: `${title}: the room's cumulative live quiz scores, shown during the talk.` },
          enter() {
            shown = true;
            key = lastPhase = "";
            mus = musicFor(services.sound, music);
            subscribe();
            views.add(self);
            setTimeout(() => {
              if (hasToken() && liveSlide === id && !deckFlag("embed")) send(room().activity(activity));
            }, 0);
            render();
          },
          leave() {
            shown = false;
            views.delete(self);
            mus.mode(null);
          },
          still() {
            board.replaceChildren(h("p", { class: "cq-empty" }, "The live leaderboard is shown during the talk."));
            party.replaceChildren();
          },
          steps: () => [hasToken() && (remote()?.phase === "revealed" || !canCommand(id)) ? 1 : 0, hasToken() ? 1 : 0],
          onNext() {
            if (!hasToken() || remote()?.phase === "revealed" || !canCommand(id)) return false;
            send(command(activity, "reveal", remote()));
            return true;
          },
        };
      },
    });
    return activity;
  }

  return Object.freeze({ IDENTITIES, SHAPE_PATHS, TIMER, realMs, shownLeft, points, slide, vote, leaderboard, synth, soundtrack, mountQuestion });
});
