// Slide furniture for the voxel dioramas: march clock, field notes, trap badges and the stepped 3D stage.
window.WaterlooStage = services => {
  "use strict";
  const { h, s, stepper } = services;
  const V = window.WaterlooVoxel;
  const { clamp, mix, mix3, smooth, span, C } = V;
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
    const set = ({ time: at, march = 0, words: text }) => {
      time.textContent = at;
      marker.style.setProperty("--march", String(march));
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

  // Seven tint channels blend as one, so the hour can change inside a step.
  const uniforms = { sky: 0, glow: 0, sunR: 1, sunG: 1, sunB: 1, ambR: 1, ambG: 1, ambB: 1, topR: 0, topG: 0, topB: 0,
    lowR: 0, lowG: 0, lowB: 0, fogNear: 50, fogFar: 150, discX: 0, discY: .1, discZ: -1, discSize: 0 };
  function light(scene, a, b, t, disc) {
    const from = V.lights[a], to = V.lights[b];
    const sun = mix3(from.sun, to.sun, t), amb = mix3(from.amb, to.amb, t), top = mix3(from.top, to.top, t), low = mix3(from.low, to.low, t);
    scene.light.set(mix3(from.dir, to.dir, t));
    for (const node of scene.nodes.values()) Object.assign(node.uniforms, {
      sunR: sun[0], sunG: sun[1], sunB: sun[2], ambR: amb[0], ambG: amb[1], ambB: amb[2], topR: top[0], topG: top[1], topB: top[2],
      lowR: low[0], lowG: low[1], lowB: low[2], fogNear: mix(from.fog[0], to.fog[0], t), fogFar: mix(from.fog[1], to.fog[1], t),
      ...(disc ? { discX: disc[0], discY: disc[1], discZ: disc[2], discSize: disc[3] } : {}),
    });
  }

  /**
   * A stepped voxel scene. `beats[0]` is on screen at entry; each press plays the next one.
   * Inside a beat the camera moves first and the troops second, so the eye follows one thing at a time.
   */
  function diorama(cfg) {
    const { id, group, kicker, title, beats, notes = [], layers = ["ground", "army"], capacity = {}, disc, live = false, ms = 2600, controls = [], side,
      battle = false, badges = beats.some(beat => beat.badges), labels = [], alt = title, foot } = cfg;
    const count = beats.length - 1;
    const host = h("div", { class: "wl-view", role: "img" });
    const tags = labels.map(label => h("span", { class: `wl-tag ${label.cls ?? ""}`, hidden: true }, label.text));
    const clock = beats.some(beat => beat.time) ? marchClock(beats[0]) : null;
    const field = notes.length ? fieldNotes(notes) : null;
    const trap = badges ? trapBadges() : null;
    const right = side || field ? h("div", { class: "wl-right" }, side ?? null, field?.el ?? null) : null;
    const beatTag = h("b", { class: "wl-when" }), line = h("p", { class: "wl-line" });
    const el = h("section", { class: `slide wl wl-${id}`, "data-battle": battle ? "" : null }, host,
      h("div", { class: "wl-tags" }, tags),
      h("header", { class: "wl-head" }, kicker ? h("p", { class: "wl-kicker" }, kicker) : null, h("h2", {}, title)),
      clock?.el ?? null, right,
      h("div", { class: "wl-foot" }, trap?.el ?? null, controls, h("div", { class: "wl-say" }, beatTag, line), foot ? h("p", { class: "wl-source" }, foot) : null));
    let beat = 0, revision = 0;
    const steps = stepper(count, { el, describe: beats.slice(1).map(b => [b.when, b.say].filter(Boolean).join(": ")), onStep(n) {
      beat = n;
      const now = beats[n];
      beatTag.textContent = now.when ?? ""; beatTag.hidden = !now.when;
      line.textContent = [now.say, cfg.onBeat?.(n)].filter(x => typeof x === "string" && x).join(" "); line.parentElement.hidden = !line.textContent;
      host.setAttribute("aria-label", now.alt ?? `${alt}. ${now.say}`);
      if (clock) clock.set(now);
      if (field) field.step(n);
      if (trap) trap.set(now.badges);
    } });

    const scene = {
      camera: { type: "perspective", fov: beats[0].cam.f ?? 38, near: .1, far: 600, position: beats[0].cam.p, target: beats[0].cam.t },
      materials: { bit: { program: "bit", color: "#ffffff", uniforms }, sky: { program: "bit", color: "#ffffff", depth: false, uniforms: { ...uniforms, sky: 1 } },
        glow: { program: "bit", color: "#ffffff", uniforms: { ...uniforms, glow: 1 } } },
      objects: [{ id: "sky", material: "sky", scale: [300, 300, 300] },
        ...layers.map(name => ({ id: name, material: name === "glow" ? "glow" : "bit", instances: capacity[name] ?? (name === "ground" ? 7200 : 14000) }))],
    };
    let brushes, owner, key;
    const first = cfg.first ?? 1800;
    function update(view, frame) {
      if (owner !== view) {
        owner = view; key = undefined;
        brushes = Object.fromEntries(layers.map(name => [name, new V.Brush(view.nodes.get(name))]));
        if (cfg.statics) {
          for (const name of layers) brushes[name].begin();
          cfg.statics(brushes, view);
          for (const name of layers) brushes[name].end();
        }
      }
      const t = frame?.t ?? 0;
      const raw = Array.from({ length: count + 1 }, (_, i) => i ? frame?.values?.[`--reveal-${i}`] ?? 0 : 0);
      raw[0] = raw[1] > 0 ? 1 : clamp(t * 1000 / first);
      const k = (i, a = 0, b = 1) => span(i ? clamp((raw[i] - .38) / .62) : raw[0], a, b);
      const shot = i => i ? smooth(raw[i] / .5) : 1;
      k.shot = shot; k.raw = raw; k.t = t;
      const cam = { p: beats[0].cam.p, t: beats[0].cam.t, f: beats[0].cam.f ?? 38 };
      let from = beats[0].light ?? "noon", to = from, blend = 0;
      beats.forEach((next, i) => {
        if (!i) return;
        if (next.cam) {
          const w = shot(i);
          cam.p = mix3(cam.p, next.cam.p, w); cam.t = mix3(cam.t, next.cam.t, w); cam.f = mix(cam.f, next.cam.f ?? 38, w);
        }
        if (next.light && raw[i] > 0) { from = blend >= 1 || from === to ? to : from; to = next.light; blend = smooth(raw[i]); }
      });
      const p = cfg.camera?.(cam, k) ?? cam;
      view.camera.position.set(p.p); view.camera.target.set(p.t); view.camera.fov = p.f;
      view.nodes.get("sky").position.set(p.p);
      light(view, from, to, blend, disc);
      const next = `${raw.join()}|${revision}|${live ? t.toFixed(3) : ""}`;
      if (next === key) return;
      key = next;
      cfg.paint(brushes, k, view);
    }
    const pass = { draw(ctx) {
      labels.forEach((label, i) => {
        const [a, b = count] = label.at ?? [0];
        const point = beat >= a && beat <= b ? ctx.project(typeof label.pos === "function" ? label.pos(beat) : label.pos) : null;
        tags[i].hidden = !point;
        if (point) tags[i].style.transform = `translate(${Math.round(point[0] * 4)}px, ${Math.round(point[1] * 4)}px) translate(-50%, -100%)`;
      });
    } };
    const view = window.CracktroDeck.scene3D(el, scene, { host, update, programs: V.programs, antialias: false, snapshot: () => revision, pass });
    const graph = {
      operators: count ? { beats: { op: "StepRise", params: { count } } } : { pulse: { op: "StepRise", params: { count: 1 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: { reveal: [{ row: 0, value: 0, interp: "linear" }, { row: ms, value: 1 }] } },
      stepMs: ms, stillMs: first,
    };
    return {
      id, group, el, graph, ...view, onNext: steps.onNext, onPrev: steps.onPrev, steps: steps.steps, describe: steps.describe,
      stepNav: controls.length > 0 || notes.length > 0, notes: cfg.speaker,
      redraw() { revision++; },
      enter(dir) { steps.enter(dir); return view.enter(dir); },
      still() { steps.still(); return view.still(); },
    };
  }

  const guess = { value: 0 };
  return { ...V, h, s, C, guess, diorama, marchClock, fieldNotes, trapBadges, bicorne, column, pixels, VERBS };
};
