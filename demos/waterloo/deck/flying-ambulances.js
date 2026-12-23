window.CracktroDeck.slide({
  id: "flying-ambulances",
  scope: true,
  css: `
    .wl-flying-ambulances .wl-tag { text-align: center; }
  `,
  build({ h, hbib, C, diorama, mix, mix3, smooth, clamp, hash, shade }) {
    const FIELD = { p: [-12, 7.4, 18], t: [-11.4, .4, -3], f: 38 }, ROAD = { p: [5, 8.4, 27], t: [5.4, .6, -3], f: 46 };
    const WARD = { p: [15, 4.6, 14], t: [15, .7, -3], f: 38 }, TRAY = { p: [20, 4.7, -.3], t: [20, 1.35, -5.3], f: 38 };
    const NIGHT = { sun: [.4, .46, .68], amb: [.34, .38, .6], top: [.03, .04, .12], low: [.12, .15, .3], fog: [34, 95], dir: [-.4, .8, .5] };
    const LAMP = [15, 4.4, -2.6], SIZE = 1.9;
    // The three patients are invented: only the way of choosing between them is sourced.
    const patients = [
      { x: 10.4, need: "Broken arm, talking", who: "Officer: expected to go first", coat: C.guard },
      { x: 15, need: "Weak pulse, silent", who: "British private: goes first", coat: C.allied },
      { x: 19.6, need: "Cut hand, sitting up", who: "French private: can wait", coat: C.french },
    ];
    const short = ["Broken arm", "Weak pulse", "Cut hand"];
    let chosen = -1, cart = -38, slide;
    const buttons = short.map((text, i) => h("button", { type: "button", "aria-pressed": "false", onclick: () => choose(i) }, `${i + 1} ${text}`));
    const controls = h("div", { class: "wl-controls", role: "group", "aria-label": "Who goes first?", hidden: true }, h("span", {}, "Your choice:"), buttons);
    function choose(i) {
      chosen = i;
      buttons.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      slide.redraw();
    }
    const waiting = [[-20.5, -5, .7], [-17.2, -2.4, 1.9], [-15.6, -9, 1.2], [-9.4, -6.4, 2.3], [-6.2, -1.4, .5], [-22.5, -11, 2], [-3.4, -8.8, 1.5], [-11.6, -13, .8], [-19.4, -16, 1.7], [-25, 4.4, 2.2], [-6, -17, 1]];
    const FIRST = [-11.6, .2];
    const tone = (x, z) => shade(mix3(C.mudWet, C.grass, .25 + hash(x * .37, z * .61) * .3), .84 + hash(z, x) * .2);
    /** Lantern light is painted into the boxes: warm and bright near the lamp, brown far from it. */
    const lit = (color, distance, reach) => { const v = clamp(1.25 - distance / reach, .2, 1.15); return [color[0] * v, color[1] * v * .88, color[2] * v * .62]; };
    const moonlit = (x, z) => tone(x, z).map((value, i) => value * [.6, .68, .94][i]);
    function pool(brush, x, z, reach) {
      for (let gx = Math.ceil(x - reach); gx < x + reach; gx++) for (let gz = Math.ceil(z - reach); gz < z + reach; gz++) {
        const d = Math.hypot(gx - x, gz - z);
        if (d < reach) brush.at(gx, .03, gz).box(0, 0, 0, 1.01, .06, 1.01, mix3(moonlit(gx, gz), lit(tone(gx, gz), 0, 1), clamp(1.15 * (1 - d / reach))));
      }
    }
    const lantern = (brush, x, y, z, s = 1) => brush.at(x, y, z, 0, s).box(0, .22, 0, .26, .3, .26, C.lantern).box(0, .42, 0, .34, .1, .34, C.woodDark).box(0, .03, 0, .34, .08, .34, C.woodDark);
    /** A man sitting up and waiting, a grey blanket round his shoulders and over his legs. */
    function resting(brush, x, z, yaw, coat) {
      const heading = (yaw - 1.35) * .8;
      brush.at(x, 0, z, heading, 1.45).box(0, .2, .5, .66, .34, 1.05, C.coat);
      brush.figureAt(x, 0, z, heading, 1.45, .3).box(0, .62, -.1, .6, .86, .4, coat).box(0, .6, -.3, .82, .84, .2, C.coat);
      brush.box(.36, .62, -.08, .14, .78, .44, C.coat).box(-.36, .62, -.08, .14, .78, .44, C.coat).box(0, 1.24, -.1, .36, .4, .36, C.skin).box(0, 1.5, -.1, .42, .2, .42, C.dark);
    }
    const person = (brush, x, z, yaw, army, options) => brush.soldier(x, 0, z, yaw, { army, pose: "none", scale: SIZE, lod: 1, ...options });
    /** Two wheels, one low covered body, two shafts: light enough for one horse. */
    function ambulance(brush, x, z, loaded) {
      brush.horse(x + 4.2, 0, z, Math.PI / 2, { scale: 1.95, phase: x * .55, color: C.snow, mane: C.grey2 });
      brush.at(x, 0, z, Math.PI / 2, 1);
      for (const side of [-1, 1]) {
        brush.box(side * .5, 1.42, 3, .12, .14, 3.6, C.wood);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + x / 1.15;
          brush.box(side * 1.12, 1.15 + Math.sin(a) * 1.02, Math.cos(a) * 1.02, .18, .24, .58, C.wood, Math.PI / 2 - a);
        }
        for (let i = 0; i < 3; i++) brush.box(side * 1.12, 1.15, 0, .1, .12, 1.95, C.brass, i * Math.PI / 3 - x / 1.15);
        brush.box(side * 1.12, 1.15, 0, .26, .34, .34, C.woodDark);
      }
      brush.box(0, 1.5, 0, 1.8, .28, 3.1, C.woodDark).box(0, 2.25, -.1, 1.7, 1.3, 2.7, C.cream).box(0, 3, -.1, 1.9, .24, 2.9, C.french).box(0, 3.2, -.1, 1.3, .2, 2.7, C.french);
      brush.box(.87, 2.3, -.1, .06, .62, 1.5, loaded ? C.lantern : C.dark);
    }
    function barn(brush, on) {
      if (!on) return;
      const far = (x, y, z) => Math.hypot(x - LAMP[0], (y - LAMP[1]) * .8, z - LAMP[2]);
      for (let x = 8; x <= 22; x++) {
        for (let y = 0; y < 5; y++) brush.at(x, y + .5, -7).box(0, 0, 0, .96, 1, .3, lit(shade(C.wood, .8 + hash(x) * .5), far(x, y, -7), 9.5));
        for (let z = -6; z <= 0; z++) brush.at(x, .06, z).box(0, 0, 0, 1.01, .14, 1.01, lit(shade(C.thatch, .72 + hash(x, z) * .4), far(x, 0, z), 11));
      }
      for (const x of [7.5, 22.5]) for (let z = -6; z <= 0; z++) for (let y = 0; y < 5; y++)
        brush.at(x, y + .5, z).box(0, 0, 0, .3, 1, .96, lit(shade(C.wood, .7 + hash(z, x) * .4), far(x, y, z), 9.5));
      lantern(brush, LAMP[0], LAMP[1] - .4, LAMP[2], 1.5);
      brush.box(0, .72, 0, .05, .6, .05, C.dark);
    }
    function patient(brush, one, i, known, picked) {
      const z = -1.4, cover = known ? 0 : 1;
      brush.at(one.x, 0, z).box(0, .3, 0, 3.7, .4, 1.7, C.thatch).box(0, .52, 0, 3.4, .08, 1.5, C.wheat);
      if (picked) brush.box(0, .16, .95, 4, .3, .2, C.gold).box(0, .16, -.95, 4, .3, .2, C.gold).box(-1.95, .16, 0, .2, .3, 2, C.gold).box(1.95, .16, 0, .2, .3, 2, C.gold);
      brush.figureAt(one.x, 0, z, 0, 1, .82, i === 1 ? .016 : .035);
      if (i === 1) {
        brush.box(-1.35, .72, 0, .66, .3, 1, C.white).box(-1.3, 1, 0, .56, .5, .56, C.skin).box(-1.56, 1.05, 0, .18, .5, .6, C.woodDark);
        brush.box(-.55, .86, 0, .95, .56, .96, cover ? C.coat : one.coat).box(.75, .82, 0, 1.75, .46, 1.12, C.coat);
        return;
      }
      brush.box(-.5, 1.2, 0, .74, 1.2, .96, cover ? C.coat : one.coat).box(-.5, 2.08, 0, .54, .56, .54, C.skin).box(-.5, 2.38, -.04, .6, .16, .6, C.woodDark).box(-.5, 2.2, -.26, .58, .4, .14, C.woodDark);
      brush.box(.7, .82, 0, 1.8, .46, 1.1, C.coat);
      if (i === 0) {
        brush.box(-.34, 1.2, .54, .74, .3, .18, C.white).box(-.66, 1.5, .52, .16, .6, .1, C.white);
        brush.box(-.64, 2.1, .28, .08, .1, .04, C.dark).box(-.36, 2.1, .28, .08, .1, .04, C.dark);
        if (known) brush.box(-.5, 1.84, .4, .8, .12, .24, C.gold).box(-.5, 1.84, -.4, .8, .12, .24, C.gold).box(-.5, 2.56, 0, 1.3, .2, .42, C.black).box(-.5, 2.74, 0, .8, .2, .34, C.black);
      } else {
        brush.box(.05, 1.2, .5, .6, .24, .24, cover ? C.coat : one.coat).box(.42, 1.24, .5, .32, .34, .34, C.white);
        brush.box(-.64, 2.1, .28, .08, .1, .04, C.dark).box(-.36, 2.1, .28, .08, .1, .04, C.dark);
        if (known) brush.box(-.5, 2.62, 0, .6, .56, .6, C.dark).box(-.5, 2.62, .32, .2, .2, .06, C.brass);
      }
    }
    function table(brush) {
      brush.at(19, 0, -5.5).box(0, 1.5, 0, 5, .2, 1.9, lit(C.wood, 2, 9));
      for (const x of [-2.2, 2.2]) brush.box(x, .75, .6, .24, 1.5, .24, C.woodDark);
      // The tray leans towards the viewer so every instrument shows its outline.
      brush.at(19, 1.72, -5.4, 0, 1, .55);
      brush.box(0, 0, 0, 4.7, .12, 1.8, C.woodDark).box(0, .08, 0, 4.4, .06, 1.55, C.cream);
      brush.box(-1.35, .16, -.32, 1.05, .08, .26, C.steel).box(-.68, .18, -.3, .42, .14, .4, C.wood);
      for (let i = 0; i < 6; i++) brush.box(-1.8 + i * .18, .15, -.13, .09, .07, .12, C.steel);
      for (const z of [.26, .54]) brush.box(-1.5, .16, z, .74, .07, .13, C.steel).box(-.9, .17, z, .5, .12, .16, C.dark);
      brush.box(.62, .16, .14, .95, .08, .28, C.brick).box(.62, .24, .14, .34, .2, .4, C.brass).box(.62, .4, .14, .1, .16, .5, C.brass);
      for (const [x, z] of [[1.6, -.2], [1.95, .28], [1.42, .42]]) brush.box(x, .24, z, .34, .26, .34, C.white).box(x, .38, z, .14, .02, .14, C.grey);
      lantern(brush, 21.9, 1.6, -5.9, 1.4);
    }
    slide = diorama({
      id: "flying-ambulances", group: "after", kicker: "After the battle", title: "Surgeons race the clock too", ms: 3200,
      alt: "A dark field with wounded men under blankets, and one lantern",
      foot: ["The three patients are invented examples. The rule for choosing is ",
        hbib("pmc-triage", "Larrey's"), ". ", hbib("nam-uxbridge-saw", "The National Army Museum"),
        " records the saw used to amputate Lord Uxbridge's leg."],
      controls: [controls],
      notes: [
        { at: 4, to: 4, title: "Across four battles", text: "The estimate of 2,000 amputations covers Ligny, Quatre Bras, Wavre and Waterloo together. Many wounded men died of infection days or weeks later." },
        { at: 4, to: 4, title: "Uxbridge's leg", text: "A cannon shot shattered Lord Uxbridge's right leg at Waterloo. He is celebrated for telling Wellington, 'By God, sir, I've lost my leg!' — but the exchange is an anecdote. A later report of the moment says 'I have got it at last.' " },
        { at: 5, title: "Saved by a patient", text: "The Prussians captured Larrey. Accounts say Blücher spared him, because Larrey had once treated his son." },
        { at: 5, title: "Mistaken identity", text: "One account says the Prussians first took Larrey for Napoleon." },
      ],
      beats: [
        { light: NIGHT, cam: FIELD, drums: "end of the day", say: "Night falls. Many wounded men wait on the field for days before anyone treats them.",
          alt: "Night. Men sit under grey blankets across a dark field. A comrade sits by one of them with a single lantern." },
        { cam: ROAD, say: "Your chief surgeon, Dominique Larrey, has an answer: the flying ambulance. This light cart brings help fast.",
          alt: "A light two-wheeled covered cart, pulled by one horse, brings a wounded man across the field to a lit barn." },
        { cam: WARD, say: "The barn is a hospital now. Three patients, one surgeon. Who goes first?",
          alt: "Inside the barn, by lantern light, a surgeon stands behind three patients under grey blankets. One has a broken arm, one lies silent with a weak pulse, one has a cut hand." },
        { say: "The weak pulse. Larrey's rule is that the most dangerously hurt go first, whatever their rank.",
          alt: "The blankets come down. The surgeon stands by the silent man, a British private. The man with the broken arm is a French officer in a gold-trimmed coat, and he waits." },
        { cam: TRAY, say: "At Waterloo on 18 June, surgeons performed perhaps 500 amputations on Allied troops. Ether was still 30 years away. Lord Uxbridge's leg was shattered and amputated. The famous line—'By God, sir, I've lost my leg!'—is an anecdote.",
          alt: "A clean tray of instruments on a table: a saw, two knives, a tourniquet and rolls of linen." },
        { when: "Next morning", light: "dawn", cam: FIELD, say: "Your army has run. Many of its wounded are still on the field.",
          alt: "The same field in grey morning light. The cart and the lantern have gone. The men under the blankets are still waiting." },
      ],
      onBeat(n) {
        controls.hidden = n !== 2;
        if (n !== 3 || chosen < 0) return "";
        return chosen === 1 ? "You chose him too." : `You chose the ${short[chosen].toLowerCase()}.`;
      },
      layers: ["ground", "army", "glow"], capacity: { ground: 4600, army: 900, glow: 1900 },
      labels: [
        { at: [1, 1], text: "Flying ambulance", cls: "fr", pos: () => [cart, 3.7, 2.6] },
        ...patients.map((one, i) => ({ at: [2, 2], text: `${i + 1} ${one.need}`, cls: "plain", pos: [one.x, 3.55, -1.8] })),
        ...patients.map((one, i) => ({ at: [3, 3], text: one.who, cls: i === 1 ? "al" : "fr", pos: [one.x, 3.55, -1.8] })),
        { at: [4, 4], text: "Saw", cls: "plain", pos: [17.7, 2.3, -5.9] }, { at: [4, 4], text: "Knives", cls: "plain", pos: [17.7, 1.02, -4.6] },
        { at: [4, 4], text: "Tourniquet, a tight strap", cls: "plain", pos: [19.6, 2.3, -5.6] }, { at: [4, 4], text: "Linen", cls: "plain", pos: [20.7, 1.02, -4.6] },
      ],
      statics({ ground }) {
        for (let x = -44; x < 46; x++) for (let z = -34; z < 14; z++) if (z > -26 || x % 2 === 0) ground.at(x, -.25, z).box(0, 0, 0, z > -26 ? 1 : 2, .5, 1, tone(x, z));
        for (let i = 0; i < 24; i++) ground.tree(-44 + i * 3.9, 0, -31 + hash(i) * 5, 2 + hash(i, 2), hash(i, 3));
        // The barn's outside catches only moonlight; its open front shows the lit ward.
        for (let row = 0; row < 6; row++) for (let x = 7; x <= 23; x += 2) ground.at(x, 5.2 + row * .55, .5 - row * .72).box(0, 0, 0, 2.02, .56, .9, shade(C.thatch, .62 + row % 2 * .1 + hash(x, row) * .16));
        for (const x of [7.4, 22.6]) ground.at(x, 2.5, .4).box(0, 0, 0, .5, 5, .5, C.woodDark);
        ground.at(15, 4.95, .5).box(0, 0, 0, 16, .4, .5, C.woodDark).box(0, -2.4, -7.9, 15.6, 5, .3, C.woodDark);
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const after = k.raw[5] > .5, trip = smooth(k(1, 0, .42)) * .55 + smooth(k(1, .58, 1)) * .45, taken = k(1) > .5;
        waiting.forEach(([x, z, yaw], i) => resting(army, x, z, yaw, [C.french, C.allied, C.french, C.guard, C.prussian][i % 5]));
        if (!taken && !after) {
          pool(glow, FIRST[0] + 1, FIRST[1], 5.2);
          resting(glow, FIRST[0] - .6, FIRST[1] - .8, 1.35, C.french);
          glow.at(FIRST[0] + 1.6, 0, FIRST[1] - 2, .1, SIZE).box(0, .16, .3, .4, .2, .6, C.white);
          glow.figureAt(FIRST[0] + 1.6, 0, FIRST[1] - 2, .1, SIZE, .2)
            .box(0, .5, 0, .4, .56, .3, C.french).box(0, .9, 0, .22, .2, .22, C.skin).box(0, 1.06, 0, .26, .2, .26, C.dark);
          lantern(glow, FIRST[0] + 2.6, 0, FIRST[1] + .2, 1.5);
        }
        if (!after) {
          barn(glow, true);
          const known = k(3) > .25, go = smooth(k(3, 0, .5));
          patients.forEach((one, i) => patient(glow, one, i, known, k.raw[2] > .3 && chosen === i && !known));
          const sx = mix(12.7, 15.6, go);
          person(glow, sx, -3.3, 0, "guard", { scale: 3, hat: false, phase: go < 1 ? go * 4 : 0 });
          glow.box(0, .46, .14, .3, .6, .03, C.white).box(0, .93, -.02, .24, .1, .24, C.woodDark).box(-.05, .84, .12, .03, .04, .02, C.dark).box(.05, .84, .12, .03, .04, .02, C.dark).box(-.13, .78, -.03, .05, .3, .2, C.woodDark).box(.13, .78, -.03, .05, .3, .2, C.woodDark);
          table(glow);
          if (k.raw[1] > 0) {
            const x = cart = mix(-38, -.6, trip), z = 2.6;
            pool(glow, x + 2, z, 5.6);
            ambulance(glow, x, z, taken);
            person(glow, x + 5.2, z + 1.7, Math.PI / 2, "french", { phase: x * .3 });
            lantern(glow, x + 5.9, 1.1, z + 1.7, 1.4);
          }
        }
        army.end(); glow.end();
      },
    });
    return slide;
  },
});
