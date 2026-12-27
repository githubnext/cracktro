(() => {
  // Every time is an estimate; see the evidence for this slide in slides.md.
  const SIDES = { French: "#8fa8ff", Allies: "#ff8b78", Prussians: "#f2c230", "Allies and Prussians": "#f2c230" };
  /** @type {[string, string, keyof typeof SIDES, string, boolean?][]} */
  const EVENTS = [
    ["11:30", "The first guns fire", "French", "you attack Hougoumont farm", true],
    ["13:00", "The big battery opens", "French", "your guns, side by side"],
    ["13:15", "Troops on the horizon", "Prussians", "far off, on your right"],
    ["13:30", "D'Erlon attacks", "French", "infantry climbs the ridge"],
    ["16:00", "Ney's cavalry charges", "French", "horses against squares"],
    ["16:30", "Bülow attacks", "Prussians", "they hit your right side"],
    ["18:00", "La Haye Sainte falls", "French", "you take the centre farm"],
    ["19:30", "The Guard attacks", "French", "your last reserve"],
    ["20:15", "The whole line advances", "Allies", "your army breaks"],
    ["21:30", "The handshake", "Allies and Prussians", "they meet", true],
  ];

  window.CracktroDeck.slide({
    id: "hour-by-hour",
    scope: true,
    css: `
      .hour-sky { position: absolute; inset: 0; background:
        linear-gradient(180deg, #12121d 24%, #12121d55 74%), linear-gradient(var(--sky, #35508c), var(--horizon, #35508c)); }
      .wl-hour-by-hour .hs { position: absolute; left: 0; top: 40px; color: var(--text); mask-image: none; }
      .wl-hour-by-hour .hs-date { display: none; }
      .hour-clock { position: absolute; right: 64px; top: 54px; font: 800 92px/1 var(--mono); color: var(--soft); }
      .wl .hour-map { position: absolute; right: 64px; top: 264px; width: 580px; padding: 8px; transform-origin: top right; }
      .hour-field { position: relative; height: 408px; }
      .hour-key { display: flex; justify-content: space-evenly; padding: 14px 0 6px; font: 700 25px/1.2 var(--sans); }
      .hour-key span::before { content: ""; display: inline-block; width: 18px; height: 18px; margin-right: 9px; background: var(--c); }
      .hour-key.units { padding-top: 2px; }
      .hour-key.units span::before { width: 30px; background: currentColor; }
      .hour-key.units .foot::before { background: repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 11px); }
      .hour-key.units .horse::before { clip-path: polygon(0 55%, 50% 0, 100% 55%, 100% 100%, 50% 50%, 0 100%); }
      .hour-sky.full ~ .hour-map { top: 16px; right: 340px; transform: scale(.46); }
      .hour-sky.full ~ .hour-clock { top: 90px; font-size: 74px; }
      .hour-sky.full ~ .hs { width: 1920px !important; }
      .wl-hour-by-hour :is(.hs-axis,.hs-fill) { height: 8px; top: calc(var(--axis) - 4px); border-radius: 0; }
      .wl-hour-by-hour .hs-axis { background: var(--line); }
      .wl-hour-by-hour .hs-fill { background: var(--text); }
      .wl-hour-by-hour .hs-head { width: 28px; height: 28px; margin-left: -14px; top: calc(var(--axis) - 14px); border-radius: 0; box-shadow: 0 0 0 6px var(--ink), 0 0 0 10px var(--gold); }
      .wl-hour-by-hour .hs-tick { z-index: 2; width: 4px; margin-left: -2px; background: var(--soft); }
      .wl-hour-by-hour .hs-tick span { left: 2px; padding: 3px 6px; background: var(--plate); font: 700 22px/1 var(--mono); color: var(--text); }
      .wl-hour-by-hour .hs-dot { border-radius: 0; background: var(--ink); border: 4px solid var(--soft); }
      .wl-hour-by-hour .hs-ev.on .hs-dot { background: var(--c); border-color: var(--c); }
      .wl-hour-by-hour .hs-stem { width: 4px; left: -2px; background: var(--c); }
      .wl-hour-by-hour .hs-card { z-index: 1; max-width: 500px; border: 0; border-left: 10px solid var(--c); border-radius: 0; background: var(--plate); padding: 14px 24px 16px 20px; }
      .wl-hour-by-hour .hs-txt time { font: 800 26px/1.1 var(--mono); color: var(--gold); }
      .wl-hour-by-hour .hs-txt time::before { content: "about "; font-weight: 600; font-size: 24px; color: var(--soft); }
      html[lang="fr"] .wl-hour-by-hour .hs-txt time::before { content: "vers "; }
      .wl-hour-by-hour .hs-txt b, .wl-hour-by-hour .hs-card.big b { font: 800 34px/1.1 var(--sans); color: var(--text); white-space: normal; }
      .wl-hour-by-hour .hs-card.big b { font-size: 38px; }
      .wl-hour-by-hour .hs-txt span { font: 600 25px/1.2 var(--sans); color: var(--text); white-space: normal; }
      .hour-sky.full ~ .hs .hs-track { transform: none !important; }
      .hour-sky.full ~ .hs :is(.hs-head,.hs-tick,.hs-fill) { display: none; }
      .hour-sky.full ~ .hs .hs-axis { left: 150px !important; width: 1620px !important; top: 491px; background: var(--text); }
      .hour-sky.full ~ .hs .hs-ev { left: calc(150px + var(--event) * 180px) !important; top: 495px; }
      .hour-sky.full ~ .hs .hs-stem { height: 36px !important; }
      .hour-sky.full ~ .hs .hs-card { width: 340px; height: 250px; padding: 14px 16px; border: 0; }
      .hour-sky.full ~ .hs .hs-card.up { left: -86px; bottom: 42px !important; border-bottom: 8px solid var(--c); }
      .hour-sky.full ~ .hs .hs-card.down { left: -254px; top: 42px !important; border-top: 8px solid var(--c); }
      .hour-sky.full ~ .hs .hs-txt { gap: 9px; }
      .hour-sky.full ~ .hs .hs-txt time { font-size: 36px; }
      .hour-sky.full ~ .hs .hs-card .hs-txt b { font-size: 30px; }
      .hour-sky.full ~ .hs .hs-txt span { font-size: 23px; }
      .hour-note { position: absolute; left: 64px; bottom: 96px; }
      .hour-note p { font-size: 28px; line-height: 1.3; }
      .hour-note p + p { margin-top: 6px; font: 600 20px/1.3 var(--mono); color: var(--soft); }
    `,
    build({ h, hbib, scene, Brush, C, terrain, landmarks, ground, battleLight, rgb, smooth, mix, parts }) {
      const sky = h("div", { class: "hour-sky", "aria-hidden": "true" });
      const field = h("div", { class: "hour-field", "aria-hidden": "true" });
      const map = h("div", { class: "hour-map wl-panel" }, field,
        h("div", { class: "hour-key" }, ["French", "Allies", "Prussians"].map(side =>
          h("span", { style: `--c:${SIDES[side]}` }, side))),
        h("div", { class: "hour-key units" },
          h("span", { class: "foot" }, "Infantry"), h("span", { class: "horse" }, "Cavalry")));
      const times = EVENTS.map(([time]) => Date.parse(`1815-06-18T${time}:00Z`));
      let battleTime = times[0], paintedTime, lighting = battleLight(11.5);
      // The widget's own clock shows whole hours; this one shows the time under the marker.
      const clock = h("div", { class: "hour-clock", "aria-hidden": "true" });
      const timeline = window.CracktroDeck.aw.history({
        scale: 290, start: 160, width: 1240, lead: .59, height: 830, axis: 450, stems: [54, 234],
        label: "The battle of Waterloo hour by hour. Every time is an estimate.",
        events: EVENTS.map(([time, title, side, what, big]) => ({ date: `1815-06-18T${time}`, title, sub: `${side}: ${what}`, color: SIDES[side], big })),
        onProgress: (day, ms) => {
          battleTime = ms;
          const time = new Date(Math.round(ms / 3e5) * 3e5);
          lighting = battleLight(time.getUTCHours() + time.getUTCMinutes() / 60);
          const color = channels => `rgb(${channels.map(c => Math.round(c * 255)).join(" ")})`;
          sky.style.setProperty("--sky", color(lighting.top));
          sky.style.setProperty("--horizon", color(lighting.low));
          sky.classList.toggle("full", day === 1);
          clock.textContent = time.toISOString().slice(11, 16);
        },
      });
      timeline.el.setAttribute("data-cr-chart", "");
      // The final stop folds the same translated cards into ten evenly spaced beats.
      timeline.el.querySelectorAll(".hs-ev").forEach((event, i) => {
        if (event instanceof HTMLElement) event.style.setProperty("--event", String(i));
      });
      timeline.el.querySelectorAll(".hs-stem").forEach(stem => stem.setAttribute("data-cr-chart-mark", ""));
      const el = h("section", { class: "slide wl wl-hour-by-hour" }, sky,
        h("header", { class: "wl-head" }, h("h2", {}, "Ten hours from first gun to handshake")),
        timeline.el, clock, map,
        h("div", { class: "wl-panel hour-note" },
          h("p", {}, "Every time here is an estimate. Accounts differ, some by more than an hour."),
          h("p", {}, "Main source: ", hbib("buttery-chronology", "David Buttery, Waterloo Battlefield Guide"))));
      const french = rgb(SIDES.French), allies = rgb(SIDES.Allies), prussians = rgb(SIDES.Prussians);
      const ink = rgb("#12121d");
      // Sample the same historical minute in either direction, including jumps and autoplay.
      const progress = i => smooth((battleTime - times[i - 1]) / (times[i] - times[i - 1]));
      const view = scene({
        host: field, brush: Brush, pixel: 1,
        layers: { ground: { capacity: 4800 }, army: { capacity: 240, glow: true } },
        camera: () => ({ position: [4, 74, 32], target: [4, 0, 3], fov: 34 }),
        light: () => ({ ...lighting, fog: [160, 300] }),
        statics({ ground: land }) {
          terrain(land, { x0: -36, x1: 44, z0: -30, z1: 30 });
          landmarks(land);
        },
        paint({ army }) {
          army.begin();
          const block = (x, z, color, yaw = 0, mounted = false) => {
            army.at(x, ground(x, z), z, yaw).box(0, .8, 0, 4, 1.6, 2.6, ink);
            if (mounted) {
              for (let j = -2; j <= 2; j++) army.box(j * .72, 1.8, Math.abs(j) * .65 - .65, .72, .5, 1.2, color);
            } else {
              for (const dx of [-1.2, 0, 1.2]) army.box(dx, 1.8, 0, 1, .5, 2, color);
            }
          };
          const battery = progress(1), infantry = progress(3), cavalry = progress(4), flank = progress(5);
          const farm = progress(6), guard = progress(7), advance = progress(8), pursuit = progress(9);
          for (let i = -4; i <= 4; i++) {
            const x = i * 5;
            block(x, -13 + 6 * advance + (i <= 0 ? 20 : 10) * pursuit, allies);
            const mounted = i >= -2 && i <= 0;
            const assault = mounted ? 17 * (cavalry - flank) + 12 * farm :
              i < -2 ? 6 : 3 * battery + 14 * (infantry - cavalry);
            block(x, mix(11 - assault, 15 + Math.abs(i), advance) + 12 * pursuit, french, 0, mounted);
          }
          for (const x of [-7, -2, 3]) block(x, 18 - 24 * guard + 20 * advance + 16 * pursuit, french);
          if (battleTime >= times[2]) {
            for (let i = 0; i < 5; i++) {
              block(mix(32 - 10 * flank, 5 + i * 4, pursuit), mix(i * 4, 13, pursuit), prussians, Math.PI / 2);
            }
          }
          // Stagger the guns so a timeline stop shows both flight and impact.
          const volley = (phase, x, from, to) => {
            for (let i = -1; i <= 1; i++) {
              const lane = x + i * 5, t = phase + i * .17;
              if (t <= 0 || t >= 1) continue;
              const y = ground(lane, from);
              army.puff(lane, y, from, t, 3);
              const flight = t * 2;
              if (flight < 1) {
                const z = mix(from, to, flight);
                army.at(lane, mix(y, ground(lane, to), flight) + 1 + 8 * flight * (1 - flight), z)
                  .box(0, 0, 0, .86, .86, .86, C.black)
                  .box(-.16, .45, -.16, .28, .08, .28, C.steel);
              } else {
                const hit = flight - 1, floor = ground(lane, to);
                army.puff(lane, floor, to, hit, 1.6, { color: C.soil, light: C.wheat });
                army.death(lane, floor, to, hit, 2.5);
              }
            }
          };
          volley(.45 + battery, -15, 2, -10);
          volley(battery + progress(2) - .55, 12, 5, -10);
          volley(infantry + cavalry - .55, 12, -11, -8);
          volley(cavalry + flank - .55, -5, -11, -8);
          volley(guard + advance - .55, -2, -11, -8);
          army.end();
        },
      });
      return {
        id: "hour-by-hour", group: "battle", el,
        enter(dir) { paintedTime = undefined; timeline.reset(dir); },
        graph: {
          operators: { clock: { op: "Host", params: { host: true }, context: { "--history-ms": "expr:t * 1000" } } },
          scene3D: view.scene3D, soundtrack: parts["hour-by-hour"],
        },
        tick(time, frame) {
          timeline.tick(frame.values["--history-ms"]);
          if (paintedTime === battleTime) return;
          paintedTime = battleTime;
          // Reduced motion can reuse a graph frame across different timeline stops.
          view.redraw();
        },
        onNext: () => timeline.next(),
        onPrev: () => timeline.prev(),
        onKey: event => timeline.key(event),
        steps: () => timeline.steps(),
        describe: step => EVENTS[step - 1] ? `About ${EVENTS[step - 1][0]}, ${EVENTS[step - 1][2]}: ${EVENTS[step - 1][1]}` : "The full day",
        still() { timeline.reset(-1); view.redraw(); },
      };
    },
  });
})();
