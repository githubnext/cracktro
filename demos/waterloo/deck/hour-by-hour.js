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
    build({ h, hbib, battleLight }) {
      const sky = h("div", { class: "hour-sky", "aria-hidden": "true" });
      // The widget's own clock shows whole hours; this one shows the time under the marker.
      const clock = h("div", { class: "hour-clock", "aria-hidden": "true" });
      const timeline = window.CracktroDeck.aw.history({
        scale: 290, start: 160, lead: .72, height: 830, axis: 450, stems: [54, 234],
        label: "The battle of Waterloo hour by hour. Every time is an estimate.",
        events: EVENTS.map(([time, title, side, what, big]) => ({ date: `1815-06-18T${time}`, title, sub: `${side}: ${what}`, color: SIDES[side], big })),
        onProgress: (day, ms) => {
          const time = new Date(Math.round(ms / 3e5) * 3e5);
          const { top, low } = battleLight(time.getUTCHours() + time.getUTCMinutes() / 60);
          const color = channels => `rgb(${channels.map(c => Math.round(c * 255)).join(" ")})`;
          sky.style.setProperty("--sky", color(top));
          sky.style.setProperty("--horizon", color(low));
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
        timeline.el, clock,
        h("div", { class: "wl-panel hour-note" },
          h("p", {}, "Every time here is an estimate. Accounts differ, some by more than an hour."),
          h("p", {}, "Main source: ", hbib("buttery-chronology", "David Buttery, Waterloo Battlefield Guide"))));
      return {
        id: "hour-by-hour", group: "battle", el,
        enter: dir => timeline.reset(dir),
        loop: { bindings: { "--history-ms": "t * 1000" } },
        tick: (_, frame) => timeline.tick(frame.values["--history-ms"]),
        onNext: () => timeline.next(),
        onPrev: () => timeline.prev(),
        onKey: event => timeline.key(event),
        steps: () => timeline.steps(),
        describe: step => EVENTS[step - 1] ? `About ${EVENTS[step - 1][0]}, ${EVENTS[step - 1][2]}: ${EVENTS[step - 1][1]}` : "The full day",
        still: () => timeline.reset(-1),
      };
    },
  });
})();
