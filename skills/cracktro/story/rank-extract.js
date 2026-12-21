// Cracktro story-rank extractor: runs inside a loaded cracktro deck page (classic script, no dependencies).
// Walks every slide through all its in-slide steps and records what the audience sees: heading, step count,
// visible text at the first step and at the runtime's final frame (controller.capture, the frame PDF export draws),
// visual mark counts and evidence/illustrative cues.
// Ranking needs full motion: it refuses a page where reducedMotion() is true (open the deck with ?motion=1 in a tab
// without the system reduced-motion setting) unless `{ accessibility: true }` asks for an accessibility review.
// Usage (browser canvas or CDP): evaluate this file, then `CracktroRank.start()` and poll `CracktroRank.state()`
// until `done`; `CracktroRank.result()` returns the records `rank.mjs signals --extract` expects.
// `CracktroRank.shoot([ids])` renders those slides' final frames to JPEGs with controller.capture and POSTs them to
// receive.mjs; result() is then `{ saved, indeterminate }`, the ids it saved and those without a known final frame.
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const words = t => (t ? t.split(" ").length : 0);
  // The runtime animates kickers and headline letters even on an otherwise static slide.
  const moving = el => !!el.getAnimations?.({ subtree: true }).some(a => {
    const target = a.effect?.target;
    return a.playState === "running" && target && target !== el && !target.closest(".kicker, .ch, [data-ct-image], img, video") &&
      !target.querySelector?.("[data-ct-image], video") &&
      !("transitionProperty" in a);
  });
  const chartSelector = "[data-cr-chart]";
  function chartMotion(el, seen) {
    for (const chart of Array.from(el.querySelectorAll?.(chartSelector) || [])) {
      if (!seen.has(chart)) seen.set(chart, false);
    }
    for (const animation of el.getAnimations?.({ subtree: true }) ?? []) {
      const effect = animation.effect;
      const target = effect?.target;
      if (!target?.matches?.("[data-cr-chart-mark]") || animation.playState !== "running" ||
          !target.checkVisibility({ visibilityProperty: true })) continue;
      const chart = target.closest(chartSelector);
      if (target === chart || !seen.has(chart) || seen.get(chart)) continue;
      const { duration, iterations } = effect.getComputedTiming();
      if (!(duration >= 200 && Number.isFinite(duration) && Number.isFinite(iterations))) continue;
      const frames = effect.getKeyframes();
      if (["transform", "scale", "translate", "opacity", "clipPath", "strokeDashoffset"].some(
        key => new Set(frames.map(frame => frame[key]).filter(value => value !== undefined)).size > 1
      )) seen.set(chart, true);
    }
  }
  const NUM = /(?:^|[^\w#-])(\d[\d,.]*\s?(?:%|×|x\b|k\b|M\b|ms\b|s\b|min\b|h\b|d\b)?)/g;
  let run = null;
  // controller.capture and motionState arrived together; an older runtime would fall back to guessed timings
  const deckOf = () => {
    const deck = window.CracktroDeck && window.CracktroDeck.deck();
    if (!deck) throw new Error("CracktroRank: no deck on this page (window.CracktroDeck.deck() is null)");
    if (typeof deck.capture !== "function" || typeof deck.motionState !== "function")
      throw new Error("CracktroRank: this deck's runtime has no controller.capture()/motionState(); update the deck's Cracktro runtime (update.md) and reload");
    return deck;
  };
  const motionOf = (deck, accessibility) => {
    const m = deck.motionState();
    if (m.reduced && !accessibility)
      throw new Error(
        `CracktroRank: reduced motion is on (${m.source === "deck" ? "the deck's animations are off: reload with ?motion=1" : "the system or browser asks for reduced motion: turn it off or emulate prefers-reduced-motion: no-preference"}); ` +
          "slides then show their reduced variant, not what a full-motion audience sees. Pass { accessibility: true } for an accessibility review, which is not a ranking input"
      );
    return { reduced: m.reduced, animationsOff: m.animationsOff, prefersReduced: m.prefersReduced, source: m.source };
  };
  const sameMotion = (deck, m) => {
    const now = deck.motionState();
    if (now.reduced !== m.reduced || now.source !== m.source) throw new Error(`CracktroRank: motion changed during the run (${m.source} -> ${now.source}); rerun the extract`);
  };
  // Exact source of the slide's own methods plus its kicker text: rank.mjs finds the deck.js block holding them to
  // fingerprint the slide's code (animated text differs between runs, code does not). Null for generated slides such
  // as band headers.
  const probe = s => {
    const methods = [];
    for (const k of ["enter", "onNext", "onPrev", "tick", "steps", "onKey", "still"]) if (typeof s[k] === "function") methods.push(String(s[k]).slice(0, 400));
    const kicker = s.el && s.el.querySelector(".kicker");
    return methods.length ? { methods, kicker: kicker ? kicker.textContent.trim() : null } : null;
  };

  async function extract({ settle = 450, step = 180, maxSteps = 40, cap = 1600, only = null, accessibility = false } = {}) {
    const deck = deckOf();
    const motion = motionOf(deck, accessibility);
    const list = deck.list();
    const records = [];
    if (run) run.total = list.length;
    for (let i = 0; i < list.length; i++) {
      const meta = list[i];
      if (run) run.at = i;
      if (only && !only.includes(meta.id)) continue;
      const s = deck.slides[i];
      if (s.el.classList?.contains("cr-bib-auto")) continue;
      // go(i) does nothing on the current slide and a backward jump runs enter(-1), which lands on the last step:
      // arrive from i - 1 so step 0 is recorded; slide 0 has no predecessor, so it is re-entered forwards in place
      const reenter = i === 0 && deck.current() >= 0;
      for (let k = 0; i > 0 && deck.current() >= i && k < 60; k++) {
        deck.go(i - 1);
        await wait(50);
      }
      for (let k = 0; deck.current() !== i && k < 60; k++) {
        deck.go(i);
        await wait(50);
      }
      if (reenter && deck.current() === 0 && typeof s.enter === "function") s.enter(1);
      // Sample before settling: a short in-slide build may already be over at capture.
      const charts = new Map();
      const images = new Set();
      const sample = () => {
        chartMotion(s.el, charts);
        for (const frame of Array.from(s.el.querySelectorAll("[data-ct-image]")))
          images.add(frame.dataset.ctImage);
        return moving(s.el);
      };
      let animated = sample() || typeof s.tick === "function";
      await wait(settle);
      animated = sample() || animated;
      const first = text(s.el);
      let steps = 0;
      while (steps < maxSteps && typeof s.onNext === "function" && s.onNext()) {
        steps++;
        animated = sample() || animated;
        await wait(step);
        animated = sample() || animated;
      }
      await wait(settle);
      animated = sample() || animated;
      const marks = {
        svg: s.el.querySelectorAll("svg *").length,
        canvas: s.el.querySelectorAll("canvas").length,
        img: s.el.querySelectorAll("img").length,
        code: s.el.querySelectorAll("pre, code").length,
        list: s.el.querySelectorAll("li").length,
      };
      // the presented final frame: steps and timed autoplay run out, a looping slide at its still()
      const shot = await deck.capture(i, { image: false });
      sameMotion(deck, motion);
      const last = text({ innerText: shot.text });
      const nums = [...last.matchAll(NUM)].map(m => m[1].trim());
      records.push({
        index: i,
        id: meta.id,
        heading: meta.heading,
        group: meta.group,
        header: meta.header,
        parent: meta.parent,
        steps,
        stepped: typeof s.onNext === "function" || typeof s.onKey === "function",
        animated,
        chartMotion: { total: charts.size, animated: [...charts.values()].filter(Boolean).length },
        simulation: !!s.sims,
        evidence: !!s.evidence || !!s.el.querySelector(".cr-evb, .evb, .fm-evidence"),
        experimental: s.experimental || null,
        notesIllustrative: /illustrative|synthetic|simulated/i.test(s.notes || ""),
        labelIllustrative: /illustrative|synthetic|simulated/i.test(last),
        words: { first: words(first), last: words(last) },
        marks,
        ...(images.size ? { images: [...images] } : {}),
        numbers: [...new Set(nums)].slice(0, 30),
        text: { first: first.slice(0, cap), last: last.slice(0, cap) },
        source: probe(s),
        final: shot.final,
        motion,
      });
    }
    return records;
  }

  // Renders each slide's final frame with controller.capture (the PDF export path: theme background, grid, red wash
  // and slide, steps and autoplay run out, looping slides at their still()) into a 1920x1080 JPEG and POSTs it as a
  // data URL to `${post}/${id}.jpg` (story/receive.mjs). A slide without a known final frame (a tick() without
  // still()) is not guessed at: it is listed in `indeterminate` for a manual screenshot.
  async function capture(ids, { post = "http://127.0.0.1:4330", quality = 0.85, accessibility = false } = {}) {
    const deck = deckOf();
    const motion = motionOf(deck, accessibility);
    const list = deck.list();
    const saved = [],
      indeterminate = [];
    for (const [n, id] of ids.entries()) {
      const i = list.findIndex(m => m.id === id);
      if (i < 0) throw new Error(`CracktroRank: no slide #${id}`);
      if (run) run.at = n;
      const shot = await deck.capture(i, { width: 1920, height: 1080, image: "image/jpeg", quality });
      sameMotion(deck, motion);
      if (shot.final === "indeterminate" || !shot.image) {
        indeterminate.push(id);
        continue;
      }
      const r = await fetch(`${post}/${encodeURIComponent(id)}.jpg`, { method: "POST", body: shot.image });
      if (!r.ok) throw new Error(`CracktroRank: receiver answered ${r.status} for #${id}`);
      saved.push(id);
    }
    return { saved, indeterminate };
  }

  window.CracktroRank = {
    start(opts) {
      run = { done: false, error: null, at: 0, total: 0, records: null };
      extract(opts)
        .then(r => ((run.records = r), (run.done = true)))
        .catch(e => ((run.error = String(e && e.stack ? e.stack : e)), (run.done = true)));
      return true;
    },
    // background capture of slides' final frames; poll state() like start()
    shoot(ids, opts) {
      run = { done: false, error: null, at: 0, total: ids.length, records: null };
      capture(ids, opts)
        .then(r => ((run.records = r), (run.done = true)))
        .catch(e => ((run.error = String(e && e.stack ? e.stack : e)), (run.done = true)));
      return true;
    },
    state: () => run && { done: run.done, error: run.error, at: run.at, total: run.total },
    result: () => run && run.records,
    extract,
    capture,
  };
})();
