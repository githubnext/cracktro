// Cracktro story-rank extractor: runs inside a loaded cracktro deck page (classic script, no dependencies).
// Walks every slide through all its in-slide steps and records what the audience sees: heading, step count,
// visible text at the first step and at the runtime's final frame (controller.capture, the frame PDF export draws),
// visual mark counts, evidence/illustrative cues and step motion (steps that changed the slide and those that moved;
// ../story-rank.md "Step motion").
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
  const moving = (el, animations) => animations.some(a => {
    const target = a.effect?.target;
    return target && target !== el && !target.closest(".kicker, .ch, [data-ct-image], img, video") &&
      !target.querySelector?.("[data-ct-image], video") &&
      !("transitionProperty" in a);
  });
  // Step motion: an animation a step starts on a descendant for at least 200 ms that moves geometry, or animates a CSS
  // custom property while the boxes it drives actually move. Opacity or colour fades (including a colour held in a
  // custom property) and instant class swaps are still states switching, not motion.
  const GEOMETRY = ["transform", "translate", "scale", "rotate", "clipPath", "strokeDashoffset", "offsetDistance", "d",
    "left", "top", "width", "height", "x", "y", "cx", "cy", "r"];
  const varies = (frames, key) => new Set(frames.map(frame => frame[key]).filter(value => value !== undefined)).size > 1;
  // The runtime seeks paused --cr-tween copies. Require the same visible effect
  // to advance through an intermediate frame, not just jump to its final state.
  function activeAnimations(el, previous) {
    return (el.getAnimations?.({ subtree: true }) ?? []).filter(a => {
      if (a.playState === "running") return true;
      if (!previous || a.playState !== "paused" || !Number.isFinite(a.currentTime)) return false;
      const { duration, iterations, progress } = a.effect.getComputedTiming();
      if (!(duration >= 200 && Number.isFinite(duration) && Number.isFinite(iterations)) ||
          !a.effect.target?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
      const last = previous.get(a);
      previous.set(a, { time: a.currentTime, progress });
      if (!last || a.currentTime <= last.time || progress === last.progress ||
          !(progress > 0 && progress < 1)) return false;
      const frames = a.effect.getKeyframes();
      return [...GEOMETRY, "opacity"].some(key => varies(frames, key));
    });
  }
  // new running step animations: [animation, "geometry" | "custom"]
  const stepAnimations = (el, animations) => animations.flatMap(a => {
    const target = a.effect?.target;
    if (!target || target === el || target.closest?.(".kicker, .ch, [data-ct-image], img, video")) return [];
    const duration = a.effect.getComputedTiming?.().duration;
    if (!(duration >= 200 && Number.isFinite(duration))) return [];
    const frames = a.effect.getKeyframes?.() ?? [];
    const keys = [...new Set(frames.flatMap(Object.keys))].filter(key => varies(frames, key));
    if (keys.some(key => GEOMETRY.includes(key))) return [[a, "geometry"]];
    return keys.some(key => key.startsWith("--")) ? [[a, "custom"]] : [];
  });
  // Where an element and the descendants inheriting its custom properties sit on screen, rounded to whole pixels.
  const boxes = target => [target, ...Array.from(target.querySelectorAll?.("*") ?? []).slice(0, 400)]
    .map(e => {
      const r = e.getBoundingClientRect?.();
      return r ? [r.x, r.y, r.width, r.height].map(Math.round).join(",") : "";
    })
    .join(";");
  // Counts changes under the slide (nodes, attributes including the inline styles worker graphs write, text) without
  // reading its markup; a write that leaves the value as it was is not a change. Null where the page cannot observe.
  const markAttributes = new Set([...GEOMETRY, "x1", "x2", "y1", "y2", "points", "opacity", "clip-path", "stroke-dashoffset"]);
  const changes = (el, stepMs) => {
    if (typeof MutationObserver !== "function") return null;
    let count = 0;
    const marks = Number.isFinite(stepMs) && stepMs >= 200 ? new Set() : null;
    const tally = records => {
      for (const r of records) {
        if (r.type !== "attributes") {
          if (r.type === "childList" ? r.addedNodes.length + r.removedNodes.length > 0 : r.oldValue !== r.target.data) count++;
          continue;
        }
        const value = r.target.getAttribute?.(r.attributeName);
        if (r.oldValue === value) continue;
        count++;
        if (marks && r.oldValue != null && value != null && markAttributes.has(r.attributeName) &&
            r.target.matches?.("[data-cr-chart-mark]")) marks.add(r.target);
      }
    };
    const observer = new MutationObserver(tally);
    observer.observe(el, { subtree: true, childList: true, attributes: true, characterData: true, attributeOldValue: true, characterDataOldValue: true });
    return {
      count(onMark) {
        tally(observer.takeRecords());
        if (onMark) marks?.forEach(onMark);
        marks?.clear();
        return count;
      },
      stop: () => observer.disconnect(),
    };
  };
  // Pixels outside the slide element: the deck's own background canvases (present before the walk starts) and layers a
  // slide mounts on the stage, such as a city or graph viewer.
  const MEDIA = "canvas, iframe, video";
  const stageMedia = () => typeof document === "undefined" ? [] :
    Array.from(document.querySelectorAll(MEDIA)).filter(m => !m.closest(".slide") && m.checkVisibility?.() !== false);
  const chartSelector = "[data-cr-chart]";
  function chartMotion(el, seen, animations) {
    for (const chart of Array.from(el.querySelectorAll?.(chartSelector) || [])) {
      if (!seen.has(chart)) seen.set(chart, false);
    }
    for (const animation of animations) {
      const effect = animation.effect;
      const target = effect?.target;
      if (!target?.matches?.("[data-cr-chart-mark]") ||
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
    const localization = await deck.localization;
    if (localization?.sourceLocale) {
      localization.language(localization.sourceLocale);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    const motion = { ...motionOf(deck, accessibility), ...(accessibility ? { accessibility: true } : {}) };
    const list = deck.list();
    const records = [];
    const chrome = new Set(stageMedia());
    if (run) run.total = list.length;
    for (let i = 0; i < list.length; i++) {
      const meta = list[i];
      if (run) run.at = i;
      if (only && !only.includes(meta.id)) continue;
      const cls = deck.slides[i].el.classList;
      if (cls?.contains("cr-bib-auto") || cls?.contains("cr-ontology")) continue;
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
      // A preview-route deck builds deferred slides on arrival: read the slide only after go(i) replaced the shell.
      const s = deck.slides[i];
      if (reenter && deck.current() === 0 && typeof s.enter === "function") s.enter(1);
      // Sample before settling: a short in-slide build may already be over at capture.
      const charts = new Map();
      const images = new Set();
      const previous = accessibility || motion.reduced ? null : new WeakMap();
      let animations;
      const sample = () => {
        animations = activeAnimations(s.el, previous);
        chartMotion(s.el, charts, animations);
        for (const frame of Array.from(s.el.querySelectorAll("[data-ct-image]")))
          images.add(frame.dataset.ctImage);
        return moving(s.el, animations);
      };
      let animated = sample() || typeof s.tick === "function";
      await wait(settle);
      animated = sample() || animated;
      const first = text(s.el);
      // A slide whose markup changes on its own, or that draws pixels the extractor does not read (a canvas, an iframe
      // or a video, possibly mounted late by a lazy engine), cannot show whether a step moved or swapped: its steps are
      // not judged.
      const opaque = () => s.el.querySelectorAll(MEDIA).length > 0 || stageMedia().some(m => !chrome.has(m));
      // An entrance (a worker cue, a kinetic heading) may still be finishing: give it up to 2.5 s to come to rest.
      // Accessibility reviews are not ranking inputs and their steps are not judged.
      const watch = accessibility || motion.reduced ? null : changes(s.el, s.graph?.stepMs);
      let quiet = false;
      if (watch) {
        let before = watch.count();
        await wait(step / 2);
        animated = sample() || animated;
        quiet = before === watch.count();
        for (let k = 0; k < 25 && !quiet; k++) {
          before = watch.count();
          await wait(100);
          quiet = before === watch.count();
        }
      }
      let observable = !!watch && quiet && !opaque();
      let changed = 0, stepMoving = 0;
      let steps = 0;
      while (steps < maxSteps && typeof s.onNext === "function") {
        const before = watch?.count() ?? 0;
        const running = new Set(s.el.getAnimations?.({ subtree: true }));
        if (!s.onNext()) break;
        steps++;
        animated = sample() || animated;
        let moved = false;
        // custom-property animations of this step and where their boxes started
        const custom = new Map();
        const look = () => {
          for (const [a, kind] of stepAnimations(s.el, animations)) {
            if (running.has(a)) continue;
            if (kind === "geometry") moved = true;
            else if (!custom.has(a)) custom.set(a, boxes(a.effect.target));
          }
          for (const [a, start] of custom) if (boxes(a.effect.target) !== start) moved = true;
        };
        look();
        const counts = [watch?.count() ?? 0];
        // Sampled graph steps write SVG attributes, not Web Animations. One
        // write (or a different mark on every step) is still a state swap.
        const touched = new Set();
        const sampleMark = mark => {
          const chart = mark.closest(chartSelector);
          if (chart === mark || charts.get(chart) !== false ||
              !mark.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return;
          if (touched.has(mark)) charts.set(chart, true);
          else touched.add(mark);
        };
        for (let k = 0; k < 3; k++) {
          await wait(step / 3);
          animated = sample() || animated;
          look();
          counts.push(watch?.count(sampleMark) ?? 0);
        }
        if (!moved && counts[3] === before) continue;
        changed++;
        // one change after onNext is a swap rendered on the next frame; scripted motion keeps changing across samples
        if (moved || counts.slice(1).filter((c, k) => c !== counts[k]).length >= 2) stepMoving++;
      }
      watch?.stop();
      await wait(settle);
      animated = sample() || animated;
      observable &&= !opaque();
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
        definition: !!meta.definition,
        parent: meta.parent,
        steps,
        stepped: typeof s.onNext === "function" || typeof s.onKey === "function",
        animated,
        chartMotion: { total: charts.size, animated: [...charts.values()].filter(Boolean).length },
        // steps that changed the frame and those that moved getting there; null when the slide cannot be observed
        stepMotion: observable ? { changed, moving: stepMoving } : null,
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
