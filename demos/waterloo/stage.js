// Slide furniture for the voxel dioramas: march clock, field notes, trap badges and the stepped 3D stage.
window.WaterlooStage = services => {
  "use strict";
  const { h, s, stepper } = services;
  const V = window.WaterlooArmies;
  const { clamp, mix, mix3, smooth, span, blendLight, C } = V;
  const VERBS = ["hides", "shields", "exhausts", "blinds", "springs"];
  // One choice for the whole deck: fold a note once and later notes arrive folded.
  let notesFolded = false;

  const pixels = (rows, palette, attrs = {}) => s("svg", { viewBox: `0 0 ${rows[0].length} ${rows.length}`, "aria-hidden": "true",
    focusable: "false", "shape-rendering": "crispEdges", ...attrs },
  rows.flatMap((row, y) => [...row].map((key, x) => palette[key]
    ? s("rect", { x, y, width: 1.02, height: 1.02, fill: palette[key] }) : null)).filter(Boolean));
  const bicorne = () => pixels(["....kkkkk....", "..kkkkkkkkk..", ".kkkkkkkrkkk.", "kkkkkkkkwkkkk", "kkk..sss..kkk", ".....sss.....", "...ggggggg..."],
    { k: "#05050a", r: "#ff4a35", w: "#fff", s: "#e3ab7d", g: "#a4a8b3" }, { class: "wl-hat" });
  const column = () => pixels(["yyyy.........", "yyky.........", "yyyy...k..k..", "w......k..k..", "w.pp..pp.pp..", "w.pp..pp.pp..", "w.gg..gg.gg.."],
    { y: "#f2c230", k: "#101018", w: "#b98a55", p: "#8fa3c0", g: "#b9bcc4" }, { class: "wl-column" });

  function marchClock(initial) {
    const time = h("b", { class: "wl-time" }), marker = h("span", { class: "wl-marker" }, column());
    const words = h("span", { class: "wl-clock-words" });
    const el = h("div", { class: "wl-clock", role: "group", "aria-label": "March clock" }, time,
      h("div", { class: "wl-march" }, h("div", { class: "wl-road" }, marker, bicorne()), words));
    const set = ({ time: at, march = 0, words: text }, step = 0, from = march) => {
      time.textContent = at;
      marker.style.setProperty("--march", from === march ? String(march) :
        `calc(${from} + ${march - from} * round(down, min(1, var(--reveal-${step}, 0) * var(--beat-seconds) / 1.1) * 12, 1) / 12)`);
      words.textContent = text ?? (march <= 0 ? "Blücher: not moving yet" : march >= 1 ? "Blücher: here" : "Blücher: on the march");
    };
    set(initial);
    return { el, set };
  }

  function fieldNotes(notes) {
    const cards = notes.map(note => {
      const body = h("p", {}, note.text);
      const button = h("button", { type: "button", "aria-expanded": "true" }, note.title, h("i", { "aria-hidden": "true" }));
      const el = h("article", { class: "wl-note" }, h("h3", {}, button), body);
      const card = { el, at: note.at, to: note.to ?? 99, set(open) { button.setAttribute("aria-expanded", String(open)); body.hidden = !open; } };
      button.addEventListener("click", () => {
        const open = button.getAttribute("aria-expanded") !== "true";
        card.set(open);
        notesFolded = !open;
      });
      return card;
    });
    const el = h("aside", { class: "wl-notes", "aria-label": "Field notes" }, cards.map(card => card.el));
    return { el, step(n) {
      const last = Math.max(...cards.filter(card => card.at <= n && card.to >= n).map(card => card.at));
      let opened = false;
      for (const card of cards) {
        card.el.hidden = card.at > n || card.to < n;
        const open = !notesFolded && card.at === last && !opened;
        opened ||= open;
        card.set(open);
      }
    } };
  }

  function trapBadges(label = "The hill") {
    const items = VERBS.map(verb => h("li", {}, verb));
    const el = h("div", { class: "wl-badges" }, h("span", {}, label), h("ul", {}, items));
    return { el, set(lit = []) {
      items.forEach((item, i) => item.toggleAttribute("data-lit", lit.includes(VERBS[i])));
      el.hidden = !lit.length;
    } };
  }

  /**
   * A stepped voxel scene. `beats[0]` is on screen at entry; each press plays the next one.
   * Inside a beat the camera moves first and the troops second, so the eye follows one thing at a time.
   */
  function diorama(cfg) {
    const { id, group, key, under, kicker, title, beats, notes = [], layers = ["ground", "army"], capacity = {}, disc, live = false, ms = 2600, controls = [], side,
      battle = false, infantry = battle, badges = beats.some(beat => beat.badges), labels = [], alt = title, foot } = cfg;
    const count = beats.length - 1;
    const description = h("p", { class: "wl-description", id: `description-${id}` });
    const host = h("div", { class: "wl-view", role: "img", "aria-labelledby": `description-${id}` }, description, cfg.overlay?.el ?? null);
    const subject = cfg.subject && h("button", { type: "button", hidden: true,
      id: `${id}-subject`, "aria-label": cfg.subject.label });
    const tags = labels.map(label => h("span", { class: `wl-tag ${label.cls ?? ""}`, hidden: true }, label.text));
    const clock = beats.some(beat => beat.time) ? marchClock(beats[0]) : null;
    const field = notes.length ? fieldNotes(notes) : null;
    const trap = badges ? trapBadges() : null;
    const right = side || field ? h("div", { class: "wl-right" }, side ?? null, field?.el ?? null) : null;
    const beatTag = h("b", { class: "wl-when" }), line = h("p", { class: "wl-line" }), order = h("p", { class: "wl-drums" });
    const el = h("section", { class: `slide wl wl-${id}`, "data-battle": battle ? "" : null }, host,
      subject, h("div", { class: "wl-tags" }, tags),
      h("header", { class: "wl-head" }, kicker ? h("p", { class: "wl-kicker" }, kicker) : null, h("h2", {}, title)),
      clock?.el ?? null, right,
      h("div", { class: "wl-foot" }, trap?.el ?? null, controls, h("div", { class: "wl-say" }, beatTag, h("div", {}, line, order)), foot ? h("p", { class: "wl-source" }, foot) : null));
    el.style.setProperty("--beat-seconds", String(ms / 1000));
    let beat = 0;
    const steps = stepper(count, { el, describe: beats.slice(1).map(b => [[b.when, b.say].filter(Boolean).join(": "), b.drums && `Drums: ${b.drums}.`].filter(Boolean).join(" ")), onStep(n) {
      beat = n;
      const now = beats[n];
      beatTag.textContent = now.when ?? ""; beatTag.hidden = !now.when;
      const phrases = [now.say, cfg.onBeat?.(n)].filter(x => typeof x === "string" && x);
      line.replaceChildren(...phrases.flatMap((text, i) => [i ? " " : "", h("span", {}, text)]));
      line.closest(".wl-say").hidden = !line.textContent;
      order.textContent = now.drums ? `Drums: ${now.drums}` : ""; order.hidden = !now.drums;
      description.replaceChildren(h("span", {}, now.alt ?? alt), ...(now.alt ? [] : [". ", h("span", {}, now.say ?? "")]));
      if (clock) clock.set(now, n, beats[n - 1]?.march);
      if (field) field.step(n);
      if (trap) trap.set(now.badges);
    } });

    const first = cfg.first ?? 1800;
    const lighting = beats.map(beat => {
      // Relative labels ("Later", "+5 h") inherit the last historical light.
      if (!/^\d\d:\d\d$/.test(beat.time)) return beat.light;
      const [hours, minutes] = beat.time.split(":").map(Number);
      return V.battleLight(hours + minutes / 60);
    });
    const haze = lighting.some(light => light?.haze);
    let hour = lighting[0] ?? "noon", entered, k;
    function camera(frame, stage) {
      const raw = beats.map((_, i) => i ? frame.reveal(i) : 0);
      raw[0] = raw[1] > 0 ? 1 : clamp(frame.t * 1000 / first);
      // The entrance runs on time, not on a step, so it asks for its own repaints.
      if (raw[0] !== entered) { entered = raw[0]; view.redraw(); }
      k = (i, a = 0, b = 1) => span(i ? clamp((raw[i] - .38) / .62) : raw[0], a, b);
      const shot = i => i ? smooth(raw[i] / .5) : 1;
      k.shot = shot; k.raw = raw; k.t = frame.t;
      k.ambientTime = frame.ambientTime ?? frame.t;
      const cam = { p: beats[0].cam.p, t: beats[0].cam.t, f: beats[0].cam.f ?? 38 };
      let from = lighting[0] ?? "noon", to = from, blend = 0;
      beats.forEach((next, i) => {
        if (!i) return;
        if (next.cam) {
          const w = shot(i);
          cam.p = mix3(cam.p, next.cam.p, w); cam.t = mix3(cam.t, next.cam.t, w); cam.f = mix(cam.f, next.cam.f ?? 38, w);
        }
        if (lighting[i] && raw[i] > 0) { from = blend >= 1 || from === to ? to : from; to = lighting[i]; blend = smooth(raw[i]); }
      });
      hour = blendLight(from, to, blend);
      const { p, t, f } = cfg.camera?.(cam, k, stage) ?? cam;
      return { position: p, target: t, fov: f };
    }
    const view = V.scene(el, {
      host, camera, light: () => hour, disc, live, brush: V.Brush, statics: cfg.statics, volumes: cfg.volumes, pixel: cfg.pixel,
      subject: subject && { button: subject, centre: cfg.subject.centre, size: cfg.subject.size,
        visible: () => !cfg.subject.visible || cfg.subject.visible(k) },
      layers: Object.fromEntries(layers.map(name => [name, { capacity: capacity[name] ?? (name === "ground" ? 7200 : 14000), glow: name === "glow" }])),
      paint: (brushes, frame, stage) => cfg.paint(brushes, k, stage),
      paintAmbient(brushes, sample) {
        if (infantry) {
          const strength = sample?.ambient?.troops?.strength;
          const { army } = brushes;
          if (strength || army.breath) view.redraw();
          army.breath = strength ? { time: sample.ambientTime, strength } : null;
        }
        cfg.paintAmbient?.(brushes, k, sample);
      },
      draw: labels.length || cfg.overlay ? project => {
        cfg.overlay?.draw(project, k);
        const boxes = [];
        const head = el.querySelector(".wl-head"), foot = el.querySelector(".wl-foot");
        const top = head.offsetTop + head.offsetHeight + 16, bottom = foot.offsetTop - 16;
        const width = right?.offsetHeight ? right.offsetLeft - 16 : 1920;
        labels.forEach((label, i) => {
          const [a, b = count] = label.at ?? [0];
          const point = beat >= a && beat <= b ? project(typeof label.pos === "function" ? label.pos(beat) : label.pos) : null;
          const inside = point && point[0] > 60 && point[0] < 1860 && point[1] > 60 && point[1] < 1070;
          tags[i].hidden = !inside;
          if (inside) boxes.push({ id: String(i), x: Math.round(point[0] - tags[i].offsetWidth / 2),
            y: Math.max(top, Math.min(Math.round(point[1] - tags[i].offsetHeight), bottom - tags[i].offsetHeight)),
            width: tags[i].offsetWidth, height: tags[i].offsetHeight });
        });
        const plan = window.CracktroLocalization?.correctPositions(boxes, width, bottom, 8);
        for (const box of plan?.boxes ?? boxes) tags[Number(box.id)].style.transform = `translate(${box.x}px, ${box.y}px)`;
        el.toggleAttribute("data-label-overflow", !!plan?.overflow.length);
      } : undefined,
    });
    if (labels.length) window.addEventListener("cracktro:language", () => view.redraw());
    const graph = count ? {
      operators: { beats: { op: "StepRise", params: { count } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: { reveal: [{ row: 0, value: 0, interp: "linear" }, { row: ms, value: 1 }] } },
      stepMs: ms, stillMs: first,
    } : {
      operators: { pulse: { op: "Loop", params: { host: true }, context: { "--seconds": "expr:t" } } },
      stillMs: first,
    };
    return {
      id, group, key, under, el, graph, ...view, onNext: steps.onNext, onPrev: steps.onPrev, steps: steps.steps, describe: steps.describe,
      ...((infantry || live || haze) && { ambient: { targets: {
        ...(haze ? { haze: "drift" } : {}),
        ...(infantry ? { troops: "breathe" } : {}),
        ...(live ? { weather: "drift" } : {}),
      } } }),
      stepNav: controls.length > 0 || notes.length > 0, notes: cfg.speaker,
      enter(dir) { steps.enter(dir); return view.enter(dir); },
      still() { steps.still(); return view.still(); },
    };
  }

  function bust(id, description, paint, { position, target, pixel, capacity }) {
    const host = h("div", { class: "bust-image", role: "img", "aria-labelledby": `${id}-description` },
      h("p", { class: "wl-description", id: `${id}-description` }, description));
    const button = h("button", { type: "button", hidden: true, id: `${id}-portrait`,
      "aria-label": id === "napoleon" ? "View Napoleon’s portrait" : "View the grenadier’s uniform" });
    const mount = el => V.scene(el, {
      host, brush: V.Brush, layers: { figure: { capacity } }, pixel,
      subject: { button, centre: target, size: id === "napoleon" ? [47, 45, 16] : [36, 58, 20] },
      paint({ figure }) { paint(figure.begin()); figure.end(); },
      camera: () => ({ position, target, fov: 24 }),
      light: () => ({ ...V.lights.noon, dir: [-.6, .7, .85], fog: [250, 500], top: V.lights.dusk.top, low: V.lights.dusk.low }),
      disc: { at: target.map((v, i) => v - position[i]), size: .18 },
    });
    return { host: h("div", { class: "bust" }, host, button), mount };
  }

  const guess = { value: 0 };
  // A narrow space groups thousands unambiguously in both editions.
  const count = value => window.CracktroMeasurements.format({ value }).replaceAll(",", "\u202f");
  return { ...V, h, s, C, guess, count, diorama, bust, marchClock, fieldNotes, trapBadges, bicorne, column, pixels, VERBS };
};
