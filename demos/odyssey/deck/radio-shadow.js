window.CracktroDeck.slide({
  id: "radio-shadow",
  experience: {
    soundtrack: {
      sideband: { instrument: "pad", notes: [67], cutoff: 1400, bind: {
        gain: { source: "--bandwidth", input: [40, 120], range: [.001, .016], smooth: .18 },
      } },
    },
  },
  build({ art, text, mono, rect, path, disc, g, at, building, laptop, tower, see, frame }) {
    const rates = [120, 40, 120];
    const visual = art("Hypothetical cutaway: the laptop enters and leaves the shadow of a building. The configured rate falls from 120 to 40 kilobytes per second, then recovers to 120.", [
      rect(0, 13, 1440, 484, "cream", 12),
      path("M86 147 607 183 607 327 86 165Z", "mint"),
      path("M823 184 1312 317 1312 397 823 331Z", "peach"),
      path("M823 182 1312 314M823 332l489 65", "warm-line dash"),
      path("M0 370H1440v127H0Z", "ink"), path("M31 387h1379M31 471h1379", "thin"),
      path("M59 426h1312", "thin dash"),
      building(600, 139, 221, 231, 66, "peach"), tower(84, 146),
      rect(93, 311, 300, 58, "teal beam", 9),
      mono(93, 303, "AVAILABLE BANDWIDTH · BEAM THICKNESS"),
      ...rates.map((rate, i) => see(i, text(414, 354, `${rate} KB/s`, i === 1 ? "number warm-text" : "number teal-text"), i)),
      g({ class: "pin" }, at(179, 399, disc(0, 27, 33, "orange"), laptop(-42, -49, .6))),
      mono(171, 471, "OPEN STREET", "middle", "reverse"), mono(680, 471, "RADIO SHADOW", "middle", "reverse"),
      mono(1138, 471, "BACK IN RANGE", "middle", "reverse"),
      mono(1142, 204, "THE APPS KEEP RUNNING", "middle"),
    ]);
    const slide = frame("The walk", "01 / Setting out", "A city block cuts the link",
      "Walk the laptop behind the building, then out the other side.", visual,
      "Synthetic illustration · 120 / 40 / 120 KB/s are scenario settings, not measured street data", rates.length - 1);
    return { ...slide, ambientInputs: () => ({ "--bandwidth": rates[slide.steps()[0]] }) };
  },
});
