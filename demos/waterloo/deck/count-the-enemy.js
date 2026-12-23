window.CracktroDeck.slide({
  id: "count-the-enemy",
  scope: true,
  css: `
    .wl-count-the-enemy .wl-head h2 { font-size: 84px; }
    .wl-count-the-enemy .wl-kicker { margin-bottom: 16px; }
  `,
  build({ h, diorama, terrain, landmarks, guess }) {
    const { FRONT, emperor, visibleLine } = window.WaterlooScenes;
    const options = [2000, 20000, 60000];
    const buttons = options.map(value => h("button", { type: "button", "aria-pressed": "false" }, window.CracktroMeasurements.format({ value: value })));
    const show = () => buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(guess.value === options[i])));
    buttons.forEach((button, i) => button.addEventListener("click", () => { guess.value = options[i]; show(); }));
    const controls = h("div", { class: "wl-controls", role: "group", "aria-label": "Your guess" }, h("span", {}, "Your guess:"), buttons);
    return diorama({
      id: "count-the-enemy", group: "hook", kicker: "18 June 1815", title: "How many men are on that hill?",
      infantry: true,
      alt: "From beside the French command standard, a gold-edged tricolour, you look across a wide valley to a thin line of red coats and a few guns on the far ridge.",
      controls: [controls],
      beats: [
        { time: "11:30", march: .5, light: "noon", cam: FRONT, say: "You are Napoleon. This is everything you can see." },
        { time: "11:30", march: .5, cam: { p: [.9, 5.9, 21], t: [.4, 3.2, -8], f: 24 }, say: "Remember your guess. Napoleon had to decide with no more to go on." },
      ],
      onBeat() { show(); },
      statics({ ground }) { terrain(ground, { wet: .35 }); landmarks(ground, { alliance: false }); },
      layers: ["ground", "army"], capacity: { ground: 10500, army: 2000 },
      paint({ army }) { army.begin(); visibleLine(army); emperor(army); army.end(); },
    });
  },
});
