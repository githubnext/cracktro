(() => {
  "use strict";
  const copy = {
    start: "Follow the stars",
    next: "Next",
    back: "Back",
    again: "Start again",
    language: "Español (Chile)",
    total: "Each light stands for one galaxy",
    inside: "19 in range",
    outside: "8 outside",
    rest: "At rest",
    approach: "Coming closer",
    recede: "Moving away",
    before: "Where they started",
    speed: "Estimated dark matter speed",
    fixed: "Same stars",
    low: "Less ordinary matter near the center",
    high: "More ordinary matter near the center",
    spread: "Lines show statistical uncertainty",
    light: "Lighter",
    heavy: "Heavier",
    other: "Minimum in some studies",
    predicted: "Predicted particle mass",
    allowed: "Allowed masses",
    schematic: "Illustration, not to scale",
    paper: "Read the paper",
    subject: "Dark matter",
    "title.tag": "A night in the Andes",
    "title.heading": "An invisible pull",
    "title.text": "You can’t see the wind, but a kite gives it away. What can stars tell us about dark matter?",
    "title.alt": "A kite catches the wind above the Andes at dusk.",
    "title.a": "Think of a kite tugging on a string. Even with your eyes shut, you know the wind is there.",
    "title.b": "Bruce Hoeneisen looked for a different invisible influence in small galaxies: gravity.",
    "stars.tag": "The observation",
    "stars.heading": "A shift in light reveals motion",
    "stars.text": "A dwarf galaxy is a small family of stars. How can we tell which ones are moving toward us?",
    "stars.action": "Follow the light",
    "stars.result":
      "Look at the dark lines in the rainbow. They shift toward blue as a star approaches and red as it moves away. A bigger shift means a higher speed toward or away from us.",
    "stars.alt":
      "Three strips of starlight. Compared with a star at rest, the dark lines shift toward blue for a star approaching us and red for one moving away.",
    "stars.a": "Think of an ambulance siren changing pitch as it passes. Light has a similar trick.",
    "stars.b": "The shifts are tiny. The colors in the drawing make the two directions easier to follow.",
    "gravity.tag": "The missing mass",
    "gravity.heading": "The stars alone can’t explain the pull",
    "gravity.text":
      "In many dwarf galaxies, stars move so fast that the gravity of the matter we see can’t explain what holds them together.",
    "gravity.action": "Reveal the unseen mass",
    "gravity.result":
      "Astronomers use the stars’ motions to map where extra mass must be. We call it dark matter. The rings show an estimate, not a photo.",
    "gravity.alt": "Broad rings around a group of stars represent where a model places dark matter.",
    "gravity.a": "Gravity depends on all the mass in a galaxy, even the part that gives off no light.",
    "gravity.b":
      "Other teams used the stars to estimate how much dark matter there was at different distances from the center. Hoeneisen used those estimates.",
    "warm.tag": "A thought experiment",
    "warm.heading": "Faster particles can erase clumps",
    "warm.text":
      "Imagine tiny clumps of matter in the young universe. If the particles moved faster in all directions, would those clumps hold their shape?",
    "warm.action": "Speed up the particles",
    "warm.result":
      "Faster particles spread farther. They can smooth out small clumps before gravity builds galaxies. That extra motion is what “warm” means here.",
    "warm.alt":
      "Dots spread out from three clusters. Dashed circles show where they started. This is a sketch, not a simulation.",
    "warm.a":
      "No one put a thermometer in space. Here we are asking how fast the particles moved relative to one another.",
    "warm.b":
      "Small clumps can be the seeds of galaxies. Could tiny galaxies today preserve clues about that early motion?",
    "pattern.tag": "The paper’s result",
    "pattern.heading": "Do all 27 galaxies fit the pattern?",
    "pattern.text":
      "Bruce Hoeneisen asked how fast dark matter might have moved long ago. His model works backward from how tightly it’s packed in each galaxy today.",
    "pattern.action": "Count the galaxies",
    "pattern.result":
      "Not all. For 19 of 27 galaxies, the model puts dark matter’s early motion in the range Hoeneisen highlights. These are estimates, not measured star speeds.",
    "pattern.alt":
      "A loop encloses 19 galaxy symbols with estimates from 45 to 131 meters per second. Eight more lie outside the loop.",
    "pattern.a":
      "This is the range the author highlights. Each symbol counts one galaxy, and the positions are not a map of the sky.",
    "pattern.b": "He suggests these galaxies formed early and changed little. That assumption needs its own test.",
    "leo.tag": "Try it with Leo I",
    "leo.heading": "One assumption changes the answer",
    "leo.text":
      "Keep the same stars in Leo I. What happens to the estimated speed of dark matter if we assume there’s more ordinary matter, like stars and gas, near the center?",
    "leo.action": "Try more ordinary matter",
    "leo.result":
      "With more gravity coming from ordinary matter, the model’s estimate drops from 118 to 102 m/s. The ranges overlap. The starlight we measured hasn’t changed.",
    "leo.alt":
      "Two model estimates for Leo I: 118 plus or minus 11 and 102 plus or minus 8 meters per second. The ranges overlap from 107 to 110.",
    "leo.a":
      "Stars and gas also contribute gravity. We can give them a bigger share in the model and see what happens.",
    "leo.b":
      "These are two calculations with the same observations. The lines show only part of the uncertainty, not all the ways the model could be wrong.",
    "limits.tag": "An open question",
    "limits.heading": "The particle may be too light",
    "limits.text":
      "Hoeneisen thinks the pattern points to warm dark matter. When he uses a standard model to estimate particle mass from motion, he gets a value below the minimum some other studies allow.",
    "limits.alt": "A diagram compares the lower mass suggested by the paper with a higher minimum from other studies.",
    "limits.a":
      "Going from motion to the mass of a particle takes more assumptions. How the galaxies formed is one of them.",
    "limits.b":
      "We need other ways to check this explanation. A good fit to these galaxies alone cannot settle the question.",
    "finale.tag": "Back under the same sky",
    "finale.heading": "We can trace the pull. What’s pulling?",
    "finale.text":
      "A kite gives away the wind. Stars give away the gravity of dark matter. What dark matter is made of is still a mystery.",
    "finale.alt": "The kite string becomes a trail of stars leading into a distant galaxy.",
    "finale.a": "Imagine a new galaxy with an estimate in the same range. Would that tell us what the particle is?",
    "finale.b": "It would give us one more clue. We would still have to rule out other explanations.",
  };
  const celestialCSS = `
.sky-scene.active .vol-move {
  transition: transform 1.15s cubic-bezier(.34,0,.14,1), opacity 1s ease, stroke-dashoffset 1.15s ease;
}
.sky-scene[data-phase="1"] .vol-telescope { transform: translate(-20px,135px) scale(.54); }
.sky-scene[data-phase="1"] .vol-nearer { transform: translateX(-55px); }
.sky-scene[data-phase="1"] .vol-farther { transform: translateX(55px); }
.sky-scene[data-phase="0"] .vol-reveal { opacity: 0; }
.sky-scene .vol-field { transform-origin: 380px 330px; transform: scale(.43); opacity: 0; }
.sky-scene[data-phase="1"] .vol-field { transform: scale(1); opacity: 1; }
.sky-scene.active[data-phase="1"] .vol-contour { stroke-dasharray: 100; animation: vol-trace 1.15s ease-out; }
.sky-scene.active .vol-light { animation: vol-light 1.6s linear; }
@keyframes vol-trace { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes vol-light { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 104; } }
.sky-scene[data-phase="1"] .vol-grain { transform: translate(var(--vol-x),var(--vol-y)); }
.sky-scene[data-phase="1"] .vol-nursery { opacity: 0; }
.sky-scene.active .vol-drop { animation: vol-drop 1.25s ease-out; }
.sky-scene.active .vol-gust { animation: vol-wind 2s ease-out; }
.sky-scene.active .vol-comet { animation: vol-thread 2.4s ease-in-out; }
@keyframes vol-drop { from { transform: translateY(-210px); } }
@keyframes vol-wind { from { transform: translate(-36px,18px); stroke-dashoffset: 68; } }
@keyframes vol-thread { from { transform: translate(calc(-1 * var(--vol-x)),calc(-1 * var(--vol-y))); opacity: .14; } }
`;

  function celestial(s, id) {
    const ink = "#09132c",
      ice = "#75eedc",
      gold = "#ffb578",
      milk = "#fff2da",
      iris = "#8998ef";
    const coral = "#ff6248",
      blue = "#70cfff",
      sun = "#ffda83";
    const prefix = `volantin-${id}-`;
    const paint = (key) => `url(#${prefix}${key})`;
    const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));
    const round = (n) => Math.round(n * 10) / 10;
    let seed = 25763 + id.length;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const g = (attrs, ...nodes) => s("g", attrs, ...nodes);
    const at = (x, y, ...nodes) => g({ transform: `translate(${x} ${y})` }, ...nodes);
    const caption = (x, y, key) => s("text", { x, y, class: "vol-source", "data-i18n": key }, copy[key]);
    const paper = (d, fill, opacity = 1) => s("path", { d, fill, opacity });
    const line = (d, stroke, width = 1, opacity = 1, attrs = {}) =>
      s("path", { d, stroke, "stroke-width": width, opacity, ...attrs });
    const dot = (cx, cy, r, fill, opacity = 1, attrs = {}) => s("circle", { cx, cy, r, fill, opacity, ...attrs });
    const oval = (cx, cy, rx, ry, fill, opacity = 1, attrs = {}) =>
      s("ellipse", { cx, cy, rx, ry, fill, opacity, ...attrs });
    const wash = (x, y, rx, ry, key, opacity) =>
      oval(x, y, rx, ry, paint(key), opacity, { "data-cracktro-overflow": "ignore" });
    const defs = [];
    function gradient(key, stops, direction) {
      defs.push(
        s(
          direction ? "linearGradient" : "radialGradient",
          { id: prefix + key, ...direction },
          stops.map(([offset, color, alpha = 1]) => s("stop", { offset, "stop-color": color, "stop-opacity": alpha })),
        ),
      );
      return paint(key);
    }
    const down = { x1: 0, y1: 0, x2: 0, y2: 1 };
    const across = { x1: 0, y1: 0, x2: 1, y2: 0 };
    for (const [key, color] of Object.entries({ ice, gold, milk, iris, blue, coral })) {
      gradient(key, [
        [0, color],
        [0.24, color, 0.6],
        [0.58, color, 0.17],
        [1, color, 0],
      ]);
    }

    // Group the flecks by ink so even a very dense sky needs only a handful of paths.
    function dust(count, inks, sample) {
      const marks = inks.map(() => "");
      for (let i = 0; i < count; i++) {
        const [x, y] = sample(i);
        marks[Math.floor(rand() * inks.length)] += `M${round(x)} ${round(y)}h.01`;
      }
      return marks.map((d, i) => line(d, ...inks[i]));
    }
    function spark(x, y, r, color = milk, halo = "gold") {
      return g(
        { transform: `translate(${round(x)} ${round(y)}) scale(${round(r)})` },
        dot(0, 0, 2.25, paint(halo), 0.49),
        paper("M0-1.26Q.07-.09 1 0Q.07.09 0 1.26Q-.07.09-1 0Q-.07-.09 0-1.26", color),
        dot(0, 0, 0.15, "#fff"),
      );
    }
    function night(rich) {
      return [
        wash(394, 308, 376, 313, "iris", rich ? 0.23 : 0.1),
        dust(
          rich ? 445 : 205,
          [
            [milk, 1.2, 0.42],
            [iris, 2, 0.48],
            [ice, 1.2, 0.42],
            [gold, 2.3, 0.6],
            [milk, 2.5, 0.52],
          ],
          () => [24 + rand() * 710, 20 + rand() * (rich ? 521 : 602)],
        ),
        many(rich ? 22 : 9, (i) => {
          const a = (6.283 * (i + rand() * 0.6)) / (rich ? 22 : 9);
          return spark(
            380 + Math.cos(a) * (294 + rand() * 57),
            319 + Math.sin(a) * (235 + rand() * 52),
            3 + rand() * 5,
            i % 3 ? milk : ice,
            i % 3 ? "iris" : "ice",
          );
        }),
      ];
    }
    function dwarf(x, y, size) {
      const scatter = () => {
        const a = 6.283 * rand(),
          r = rand() ** 0.74;
        return [Math.cos(a) * r * 221, Math.sin(a) * r * 146];
      };
      return g(
        { transform: `translate(${x} ${y}) rotate(-17) scale(${size})` },
        wash(0, 0, 289, 197, "iris", 0.28),
        wash(0, 0, 211, 137, "gold", 0.21),
        wash(-37, 8, 103, 64, "coral", 0.19),
        wash(48, -19, 127, 77, "milk", 0.13),
        dust(
          870,
          [
            [milk, 1.4, 0.43],
            [gold, 1.8, 0.53],
            [iris, 2.1, 0.56],
            [sun, 2.4, 0.66],
            [milk, 2.8, 0.86],
          ],
          scatter,
        ),
        many(69, (i) => {
          const [cx, cy] = scatter(),
            r = 1.2 + rand() * 2.5;
          return at(
            round(cx * 0.89),
            round(cy * 0.89),
            dot(0, 0, r * 5, paint("gold"), 0.5),
            dot(0, 0, r, i % 4 ? sun : milk),
          );
        }),
        [
          [-151, -34, 9],
          [-118, 38, 12],
          [-79, -74, 8],
          [-78, -11, 14],
          [-48, 64, 8],
          [-29, 25, 10],
          [-13, -42, 6],
          [19, -6, 13],
          [51, 83, 7],
          [77, 16, 9],
          [88, -52, 12],
          [125, 49, 7],
          [163, -11, 10],
        ].map(([cx, cy, r]) => spark(cx, cy, r)),
      );
    }

    function mountains() {
      const ridge = gradient(
        "ridge",
        [
          [0, "#6477b7"],
          [0.42, "#304879"],
          [1, ink],
        ],
        down,
      );
      const snow = gradient(
        "snow",
        [
          [0, milk],
          [0.35, "#bbdfee"],
          [1, "#788fce", 0.3],
        ],
        down,
      );
      const veil = gradient(
        "haze",
        [
          [0, "white", 0],
          [0.1, "white"],
          [0.9, "white"],
          [1, "white", 0],
        ],
        across,
      );
      defs.push(
        s(
          "mask",
          { id: prefix + "edge", "mask-type": "alpha" },
          s("rect", { x: 0, y: 0, width: 760, height: 660, fill: veil }),
        ),
      );
      const peaks = [
        [74, 499, 122, 0.73],
        [186, 466, 131, 1],
        [307, 509, 117, 0.67],
        [415, 479, 138, 0.93],
        [540, 435, 170, 1.29],
        [659, 483, 145, 1.04],
        [751, 462, 158, 1.2],
      ];
      return g(
        { mask: paint("edge"), "data-cracktro-overflow": "ignore" },
        wash(460, 508, 410, 114, "iris", 0.49),
        wash(238, 533, 314, 86, "coral", 0.51),
        paper(
          "M0 519L65 491 91 499 142 459 161 468 188 456 240 489 273 478 310 494 370 461 388 469 408 455 452 474 532 427 566 440 590 466 641 448 680 471 720 443 760 454V629H0Z",
          "#535b94",
          0.69,
        ),
        peaks.map(([x, y, w, h]) =>
          g(
            { transform: `translate(${x} ${y}) scale(${w / 145} ${h})` },
            paper(
              "M-146 121L-89 76-76 70-55 44-42 41-26 18-18 17 0 0 8 7 15 7 29 27 46 38 80 78 156 116V167H-146Z",
              ridge,
            ),
            paper("M0 0L-12 39-9 50-61 112-24 93-53 142H143L80 78 46 38 29 27 15 7 8 7Z", "#1d335e", 0.93),
            paper(
              "M-89 76L-76 70-55 44-42 41-26 18-18 17 0 0 8 7 15 7 29 27 46 38 61 56 34 39 29 41 12 20 18 39 7 29 0 41 3 13-15 36-12 26-36 55-32 41-49 52-63 72-58 56Z",
              snow,
            ),
            paper("M0 0L-12 18-20 20-35 37-26 18-18 17Z", gold),
            line("M-109 94L-77 72-55 44-42 41-26 18-18 17 0 0 8 7 15 7 29 27", milk, 1.35, 0.7),
            line("M-75 92L-44 60M-40 79L-18 48M-31 80L-16 58M8 51L29 73M26 54L54 82M43 62L63 80", iris, 1.6, 0.49),
          ),
        ),
        paper(
          "M0 558L63 539 127 551 163 539 211 557 306 576 397 550 423 560 502 528 556 538 600 515 689 552 760 517V652H0Z",
          "#182b50",
        ),
        paper("M0 565Q79 541 153 577T317 593Q378 565 466 581T611 566L715 540 760 557V660H0Z", ink),
        dust(
          101,
          [
            [gold, 2, 0.61],
            [milk, 1.4, 0.74],
            [gold, 3, 0.7],
          ],
          () => {
            const x = 95 + rand() * 594;
            return [x, 583 + 16 * Math.sin((x - 184) / 55) + rand() * 10];
          },
        ),
      );
    }
    function kite(x, y, scale, angle) {
      const cloth = gradient(
        "silk",
        [
          [0, "#ffce73"],
          [0.47, "#ff883e"],
          [1, "#f84141"],
        ],
        { x1: 0, y1: 0, x2: 1, y2: 1 },
      );
      const border = "M0-176L181 0 0 176-181 0Z";
      defs.push(
        s(
          "pattern",
          { id: prefix + "fiber", width: 49, height: 43, patternUnits: "userSpaceOnUse" },
          dust(
            69,
            [
              [milk, 1, 0.48],
              [ink, 0.8, 0.26],
            ],
            () => [rand() * 49, rand() * 43],
          ),
          line("M2 16l8-3M26 34l11-5M38 8l5-2", milk, 0.8, 0.33),
        ),
      );
      return g(
        { transform: `translate(${x} ${y}) rotate(${angle}) scale(${scale})` },
        wash(0, 0, 245, 243, "coral", 0.25),
        paper(border, cloth),
        paper("M0-176L0-38-181 0Z", "#ffd379", 0.59),
        paper("M0-176L181 0 0-38Z", coral),
        paper("M-181 0L0-38 0 176Z", "#f54744", 0.91),
        paper("M-156-24L-42-135 0-117 42-135 156-24 0-91Z", milk),
        paper("M-155 25L0 94 155 25 124 56 0 125-124 56Z", milk),
        paper("M0-176L0 176 25 151 8-168Z", ink, 0.08),
        paper("M0-74L17-23 72-23 28 9 45 61 0 29-45 61-28 9-72-23-17-23Z", milk),
        paper(border, paint("fiber")),
        line("M0-176V176M-181 0Q0-81 181 0", "#912f37", 3, 0.57),
        line("M-2-171V171M-176 0Q0-77 176 0", milk, 1.7, 0.79),
        line(border, milk, 4.5),
        line("M0-163L168 0 0 163-168 0Z", milk, 1.6, 0.84, { "stroke-dasharray": "5 4" }),
        line("M-80-32L-16 41 80-32M-16 41L0 95", ink, 2.7, 0.44),
        line("M-80-34L-16 39 80-34M-16 39L0 93", milk, 2.3),
        dot(-16, 39, 5, milk),
        dot(-16, 39, 2, coral),
      );
    }
    function ribbons(d, bows) {
      return [
        line(d, gold, 2.4),
        bows.map(([x, y, a, r], i) =>
          g(
            { transform: `translate(${x} ${y}) rotate(${a}) scale(${r})` },
            paper(
              "M0 0Q-12-11-10-26L0-21 11-27Q14-15 0 0Q14 12 13 25L1 20-9 27Q-13 9 0 0",
              [coral, milk, gold, ice][i % 4],
            ),
            paper("M0 0L-10-26 0-21 2-11 11-27ZM0 0L1 20-9 27Z", ink, 0.2),
            line("M-2-2Q-7-11-8-19M2 3Q7 9 9 18", milk, 1.7, 0.7),
            dot(0, 0, 3.8, gold),
          ),
        ),
      ];
    }
    function wind() {
      return g(
        { class: "vol-gust" },
        paper("M36 294C184 302 231 146 340 156C224 156 196 314 36 294", ice, 0.52),
        line("M72 308C163 306 212 225 260 190M480 392C574 413 656 345 697 282", ice, 1.6, 0.68),
        line("M50 278C164 271 202 137 327 144M494 403C609 417 680 329 707 271", milk, 2.2, 0.61, {
          "stroke-dasharray": "1 10 32 9",
        }),
        line("M569 357Q641 343 679 274M91 248Q132 231 183 177", iris, 2.6, 0.72),
      );
    }
    function opening() {
      return [
        night(true),
        wash(138, 107, 117, 112, "gold", 0.34),
        at(
          138,
          107,
          paper("M14-44A46 46 0 1 0 42 18A39 39 0 0 1 14-44", milk),
          line("M-39-39A55 55 0 0 0 9 54", gold, 1.3, 0.68),
        ),
        spark(178, 72, 10),
        spark(89, 373, 9, ice, "ice"),
        spark(635, 151, 14),
        wind(),
        mountains(),
        ribbons("M384 389C279 441 274 282 170 338S132 433 46 443", [
          [350, 398, 2, 0.87],
          [294, 367, 45, 1],
          [235, 327, 11, 0.91],
          [173, 337, -27, 0.87],
          [130, 376, -57, 0.74],
          [100, 423, -32, 0.66],
          [57, 441, -9, 0.51],
        ]),
        kite(450, 226, 1, 22),
        line("M421 256C443 363 588 375 652 560", ink, 4.3, 0.67),
        line("M421 256C443 363 588 375 652 560", milk, 2.1, 0.96),
      ];
    }

    function telescope() {
      const tube = gradient(
        "tube",
        [
          [0, "#83a6cb"],
          [0.16, milk],
          [0.44, "#dfebda"],
          [0.74, "#80bfc7"],
          [1, "#316184"],
        ],
        down,
      );
      const brass = gradient(
        "brass",
        [
          [0, "#c36141"],
          [0.21, milk],
          [0.5, gold],
          [1, "#944444"],
        ],
        down,
      );
      const glass = gradient(
        "glass",
        [
          [0, ink],
          [0.49, "#286b95"],
          [0.8, ice],
          [1, ink],
        ],
        down,
      );
      const legs = [
        [108, 621],
        [304, 627],
        [433, 612],
      ];
      return [
        wash(267, 603, 264, 46, "iris", 0.21),
        legs.map(([x, y]) => {
          const d = `M267 473L${x} ${y}`;
          return [
            line(d, ink, 21),
            line(d, "#486390", 15),
            line(d, ice, 3, 0.76),
            line(`M267 473L${267 + (x - 267) * 0.56} ${473 + (y - 473) * 0.56}`, gold, 13),
            line(`M${x - 7} ${y}h14`, milk, 5),
          ];
        }),
        line("M181 555L287 571 359 550", iris, 4),
        line("M267 481V452M235 461H300", milk, 15),
        g(
          { transform: "translate(267 461) rotate(-48)" },
          paper("M-128-11H-78V11H-128Z", tube),
          paper("M-133-17H-116V17H-133Z", brass),
          paper("M-91-24H-39V24H-91Z", "#384e78"),
          line("M-84-21V21M-75-21V21", ice, 2),
          paper("M-56-34L111-53V53L-56 34Z", tube),
          paper("M-49-22L98-39V-31L-49-15Z", milk, 0.85),
          paper("M-64-37H-45V37H-64ZM84-54H99V54H84Z", brass),
          paper("M-8-45H13V45H-8Z", "#1c3356"),
          line("M-30-33V-61H35V-44", iris, 6),
          paper("M-54-72H51V-55H-54Z", tube),
          paper("M38-76H58V-51H38ZM-61-70H-49V-57H-61Z", brass),
          paper("M109-66H153V66H109Z", "#26436c"),
          paper("M106-65H115V65H106Z", brass),
          line("M120-56H151M120-50H149", ice, 2, 0.8),
          oval(154, 0, 17, 66, ink, 1, { stroke: gold, "stroke-width": 5 }),
          oval(155, 0, 11, 57, glass),
          line("M155-45Q162-17 158 4", milk, 3, 0.83),
          dot(0, 0, 26, ink),
          dot(0, 0, 21, paint("brass")),
          dot(0, 0, 13, "#2c446b"),
          dot(0, 0, 6, ice),
        ),
      ];
    }
    function sight(y, near) {
      const color = near ? blue : gold;
      const head = near ? "M216-13L193 0 216 13" : "M490-13L513 0 490 13";
      return at(
        0,
        y,
        line("M176 0H510", color, 15, 0.075),
        line("M176 0H510", color, 2.5, 0.64, { "stroke-dasharray": "5 8", class: "vol-light" }),
        line(near ? "M195 0H259" : "M446 0H511", color, 4.5),
        line(head, color, 5),
        at(
          near ? 434 : 272,
          0,
          g(
            { transform: "rotate(48)" },
            dot(0, 0, 89, paint("milk"), 0.57),
            dot(0, 0, 46, paint("milk"), 0.75),
            spark(0, 0, 43, milk, "milk"),
            line("M-25 0H25M0-25V25", milk, 1.8, 0.81),
            dot(0, 0, 16, milk),
            dot(0, 0, 10, "#ffffee"),
          ),
        ),
      );
    }
    function stars() {
      const spectrum = gradient(
        "spectrum",
        [
          [0, "#7475ef"],
          [0.2, blue],
          [0.4, ice],
          [0.62, sun],
          [0.8, gold],
          [1, coral],
        ],
        across,
      );
      return [
        night(false),
        wash(318, 344, 304, 277, "blue", 0.13),
        g(
          { class: "vol-telescope vol-move" },
          g({ transform: "translate(267 461) rotate(-48)" }, sight(-60, true), sight(60, false)),
          telescope(),
        ),
        g(
          { class: "vol-reveal vol-move" },
          ["approach", "rest", "recede"].map((key, i) => {
            const y = 140 + i * 163;
            return [
              caption(530, y - 22, key),
              s("rect", { x: 337, y, width: 386, height: 61, rx: 7, fill: spectrum }),
              g(
                { class: `vol-move ${["vol-nearer", "", "vol-farther"][i]}` },
                ...[453, 487, 530, 610].map((x) => line(`M${x} ${y}v61`, ink, x === 530 ? 12 : 5)),
              ),
              line(`M530 ${y + 64}v24`, milk, 3),
              i === 1
                ? null
                : line(`M530 ${y + 77}h${i ? 55 : -55}l${i ? -10 : 10} -8m0 16l${i ? 10 : -10} -8`, milk, 3),
            ];
          }),
        ),
      ];
    }
    function gravity() {
      return [
        night(false),
        g(
          { class: "vol-field vol-move" },
          wash(380, 330, 375, 305, "ice", 0.24),
          g(
            { transform: "translate(380 330) rotate(-17)" },
            many(10, (i) => {
              const rx = 76 + i * 31,
                ry = 54 + i * 24.5;
              const ring =
                many(120, (j) => {
                  const a = (j * Math.PI) / 60,
                    r = 1 + 0.017 * Math.sin(3 * a + 0.23 * i) + 0.012 * Math.cos(5 * a - 0.22 * i);
                  return `${j ? "L" : "M"}${round(rx * r * Math.cos(a))} ${round(ry * r * Math.sin(a))}`;
                }).join("") + "Z";
              return [
                line(ring, ice, i % 3 ? 7 : 12, 0.069),
                line(ring, ice, i % 3 ? 1.7 : 3, i % 3 ? 0.6 : 0.96, { pathLength: 100, class: "vol-contour" }),
              ];
            }),
          ),
        ),
        dwarf(380, 330, 1.01),
      ];
    }
    function warm() {
      const sites = [
        [215, 228],
        [538, 222],
        [376, 454],
      ];
      const sparks = [ice, gold, milk].map((color, i) =>
        gradient(`grain${i}`, [
          [0, milk],
          [0.13, color],
          [0.19, color],
          [0.205, color, 0.41],
          [0.53, color, 0.12],
          [1, color, 0],
        ]),
      );
      return [
        night(false),
        wash(380, 330, 341, 259, "ice", 0.1),
        g(
          { class: "vol-nursery vol-move" },
          sites.map(([x, y]) => [wash(x, y, 145, 123, "ice", 0.22), wash(x, y, 94, 88, "gold", 0.17)]),
        ),
        many(264, (i) => {
          const [x, y] = sites[i % 3];
          // A jittered, area-uniform disk is the final state; start each mote near its own nursery.
          const a = 2.39996323 * i + rand() * 0.15,
            r = Math.sqrt((i + rand()) / 264);
          const tx = 380 + Math.cos(a) * r * 332,
            ty = 330 + Math.sin(a) * r * 262;
          const spread = 0.025 + 0.18 * rand();
          const cx = round(x + (tx - x) * spread + rand() * 36 - 18),
            cy = round(y + (ty - y) * spread + rand() * 36 - 18);
          return dot(cx, cy, round(11 + rand() * 12), sparks[i % 3], 0.98, {
            class: "vol-grain vol-move",
            "--vol-x": `${round(tx - cx)}px`,
            "--vol-y": `${round(ty - cy)}px`,
          });
        }),
        g(
          { class: "vol-reveal vol-move" },
          sites.map(([x, y], i) => {
            const color = [ice, gold, milk][i];
            return at(
              x,
              y,
              dot(0, 0, 77, ink, 0.78, { stroke: color, "stroke-width": 3, "stroke-dasharray": "5 8" }),
              many(5, (j) =>
                g(
                  { transform: `rotate(${j * 72 + i * 22})` },
                  line("M14 0Q52 -14 113 0l-14 -13M113 0l-18 7", color, 3, 0.94),
                  dot(115, 0, 5, color),
                ),
              ),
            );
          }),
          line("M437 505L523 604H748", milk, 1.8),
          caption(636, 590, "before"),
        ),
      ];
    }
    function limits() {
      return [
        night(false),
        dwarf(201, 150, 0.59),
        line("M201 350V487", ice, 3, 0.8, { "stroke-dasharray": "4 9" }),
        caption(201, 291, "predicted"),
        s("text", { x: 201, y: 327, class: "vol-source" }, "Hoeneisen (2026)"),
        paper("M430 272H696L731 392 696 512H430Z", gold, 0.18),
        line("M430 512V225H680", gold, 3),
        line("M430 512V272", gold, 8),
        caption(546, 205, "other"),
        s("text", { x: 546, y: 163, class: "vol-source" }, "Liu, Shan & Zhang (2024) · Fig. 3"),
        caption(565, 388, "allowed"),
        line("M465 414H663L649 402M663 414L649 426", gold, 4),
        line("M57 513H707M692 504L708 513 692 522", milk, 2.8, 0.87),
        g(
          { class: "vol-drop" },
          dot(201, 513, 78, paint("ice"), 0.8),
          dot(201, 513, 26, ink, 1, { stroke: ice, "stroke-width": 5 }),
        ),
      ];
    }
    function finale() {
      const trail = "M218 230C261 409 464 456 595 351C678 285 678 183 545 138";
      const thread = gradient(
        "thread",
        [
          [0, milk],
          [0.4, gold],
          [0.67, ice, 0.72],
          [1, ice, 0],
        ],
        across,
      );
      const arc = (t) => {
        const a = 1 - t;
        return [
          round(595 * a ** 3 + 3 * 678 * a * t + 545 * t ** 3),
          round(351 * a ** 3 + 3 * 285 * a * a * t + 3 * 183 * a * t * t + 138 * t ** 3),
        ];
      };
      return [
        night(true),
        mountains(),
        paper("M19 231Q141 72 337 70Q142 77 19 231", ice, 0.48),
        line("M60 155Q133 78 265 62M52 272Q84 208 123 196", milk, 2, 0.73, { "stroke-dasharray": "32 12 1 11" }),
        ribbons("M262 323C239 389 132 321 97 397Q82 430 39 422", [
          [250, 343, -39, 0.75],
          [206, 357, 2, 0.8],
          [159, 357, -6, 0.7],
          [120, 369, -29, 0.63],
          [94, 402, -58, 0.55],
          [60, 424, -3, 0.42],
        ]),
        kite(220, 199, 0.74, -19),
        dwarf(545, 138, 0.64),
        line(trail, gold, 9, 0.085),
        line(trail, thread, 2.8),
        line("M314 372C439 457 589 405 648 299", gold, 1.6, 0.8, { "stroke-dasharray": "1 11" }),
        spark(399, 401, 6),
        spark(474, 402, 8),
        spark(542, 383, 11),
        spark(575, 365, 6, ice, "ice"),
        dust(
          166,
          [
            [milk, 2, 0.75],
            [gold, 3, 0.58],
            [ice, 1.9, 0.88],
          ],
          () => {
            const [x, y] = arc(rand());
            return [x + rand() * 38 - 19, y + rand() * 34 - 17];
          },
        ),
        many(16, (i) => {
          const t = i / 17,
            [x, y] = arc(t),
            [tx, ty] = arc(t + 0.09);
          return g(
            { class: "vol-comet", "--vol-x": `${round(tx - x)}px`, "--vol-y": `${round(ty - y)}px` },
            spark(x, y, [10, 5, 7, 14, 5][i % 5], i % 2 ? ice : milk, i % 2 ? "ice" : "gold"),
          );
        }),
      ];
    }
    if (id === "leo") return g({}, s("defs", {}, defs), dwarf(110, 306, 0.44));
    const scene = { title: opening, stars, gravity, warm, limits, finale }[id]();
    return s(
      "svg",
      {
        viewBox: "0 0 760 660",
        fill: "none",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
        focusable: "false",
        class: `vol-art vol-${id}`,
      },
      s("defs", {}, defs),
      scene,
    );
  }

  const css =
    celestialCSS +
    `
.slide.sky-scene {
  --aqua:#75eedc; --honey:#ffb578; --ivory:#fff2da;
  background: radial-gradient(ellipse at 79% 40%, #182d51 0%, #0c1b39 31%, #09132c 63%,#080e23 100%);
  color:var(--ivory); font: 500 34px/1.34 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  letter-spacing:-.018em; isolation:isolate;
}
.sky-scene .sky-head, .sky-scene .sky-foot {display:flex; align-items:center; justify-content:space-between; position:absolute; left:78px; right:78px; z-index:4}
.sky-scene .sky-head {top:43px}
.sky-scene .sky-foot {bottom:112px; font-size:21px;color:#b9cce1; letter-spacing:0}
.sky-scene a {color:inherit;text-underline-offset:5px}
.sky-scene .sky-logo {display:flex; align-items:center; gap:16px; color:var(--honey); font:700 22px/1.1 ui-monospace,monospace;letter-spacing:.1em; text-transform:uppercase}
.sky-logo:before {content:'';display:inline-block;width:22px;height:22px;transform:rotate(35deg);background:conic-gradient(#ff965f 0 25%,#ffe0a1 0 50%,#ef795d 0 75%,#fff1ce 0)}
.sky-scene .sky-copy {position:absolute;left:78px;top:123px;bottom:172px;width:685px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;z-index:3}
.sky-scene :is(h1,h2,p) {margin:0;text-transform:none;color:inherit;max-width:100%}
.sky-scene :is(h1,h2) {font: 500 74px/.997 Georgia,"Times New Roman",serif;letter-spacing:-.053em;text-wrap:balance}
.sky-scene h1 {font-size:118px;line-height:.94;letter-spacing:-.065em}
.sky-scene .sky-kicker {font: 680 22px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:var(--aqua);margin:0 0 22px;letter-spacing:.018em}
.sky-scene .sky-prose {margin:28px 0 32px;color:#dae7f5;text-wrap:pretty;max-width:655px}
.sky-scene .sky-art {position:absolute;left:763px;top:96px;width:805px;height:700px;pointer-events:none}
.sky-scene .sky-art svg {width:100%;height:100%;overflow:visible}
.sky-scene:is([data-story="stars"],[data-story="warm"],[data-story="pattern"],[data-story="leo"]) h2 {font-size:66px}
.sky-scene:is([data-story="stars"],[data-story="pattern"],[data-story="leo"]) .sky-prose {font-size:32px}
.sky-scene[data-story="finale"] .sky-art,.sky-scene[data-story="title"] .sky-art {left:728px;top:72px;width:866px;height:752px}
.sky-scene[data-story="gravity"] .sky-art {width:778px}
.sky-scene[data-story="stars"] .sky-art svg {height:96%}
.sky-scene .vol-source {font:600 23px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-anchor:middle;fill:var(--ivory)}
.sky-scene[data-story="finale"] .sky-copy {width:618px}
.sky-scene[data-story="finale"] h2 {font-size:76px}
.sky-scene .sky-nav {display:flex;gap:14px;align-items:center}
.sky-scene button {font:650 26px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:-.018em;border:none;border-radius:999px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:20px;background:var(--aqua);color:#0b2034;padding:16px 27px}
.sky-scene .sky-next::after {content:'→';font-size:30px;line-height:1}
.sky-scene .sky-next:hover {background:#c6fff6}
.sky-scene button:is(.sky-lang,.sky-back) {background:#0c1833cc;border:1.5px solid #7894b5;color:#e6f3ff}
.sky-scene button.sky-lang {font-size:22px;padding:11px 21px}
.sky-scene .sky-back {font-size:30px;padding:0;width:63px;height:63px}
.sky-scene button:is(.sky-lang,.sky-back):hover {background:#2d4366}
.sky-scene :is(button,a):focus-visible {outline:4px solid var(--honey);outline-offset:5px}
.sky-scene [hidden] {display:none!important}
.sky-scene .sky-plot text {font:580 28px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:-.02em;fill:#f9f4e9;text-anchor:middle}
.sky-scene .sky-plot .measure {font:600 55px Georgia,serif;letter-spacing:-.03em;fill:var(--honey)}
.sky-scene .sky-plot .measure.sky-new {fill:var(--aqua)}
.sky-scene .sky-plot .count {font:500 58px Georgia,serif;letter-spacing:-.04em;fill:var(--aqua)}
.sky-scene .sky-plot .fine {font-size:22px;fill:#b2c6df;letter-spacing:.008em}
.sky-scene.active .sky-plot .sky-moving {transition:transform .78s cubic-bezier(.2,.7,.2,1),opacity .52s ease}
.sky-scene[data-phase="0"] .sky-plot .sky-new {opacity:0}
.sky-scene[data-phase="0"] .sky-plot .sky-range {transform:translate(160px,-136px)}
.sky-scene[data-phase="0"] .sky-plot .sky-dot {transform:translate(var(--dx),var(--dy))}
.sky-scene[data-phase="1"] .sky-spiral {stroke:#0a2538}
.sky-scene[data-phase="1"] .sky-spiral + path {fill:#0a2538}
.sky-scene .sky-axis {position:absolute; bottom:35px;left:45px;right:45px;display:flex;justify-content:space-between;font-size:24px;color:#dae7f5}
.sky-scene .sky-note {font-size:20px;color:#a8c3dc;letter-spacing:.01em;position:absolute;bottom:4px;width:100%;text-align:center}
.sky-scene.cr-still *, html.motion-off .sky-scene * {transition:none!important;animation:none!important}
@media(prefers-reduced-motion:reduce){.sky-scene *{transition:none!important;animation:none!important}}
`;
  const kit = ({ h, s, stepper }) => {
    const el = (tag, key, attrs = {}) => h(tag, { ...attrs, "data-i18n": key }, copy[key]);
    const label = (y, key, cls = "", x = 380) => s("text", { x, y, class: cls, "data-i18n": key }, copy[key]);
    const glyph = (x, y, size, fill) =>
      s("path", {
        transform: `translate(${x} ${y}) scale(${size})`,
        fill,
        d: "M0 -1 Q.08 -.12 .87 0 Q.08 .12 0 1 Q-.08 .12 -.87 0 Q-.08 -.12 0 -1Z",
      });
    const chart = (id, ...children) =>
      s("svg", { viewBox: "0 0 760 660", fill: "none", class: "sky-plot", "data-cr-chart": id }, ...children);
    const mark = { "data-cr-chart-mark": "" };
    function galaxies() {
      const cluster = [3, 4, 5, 4, 3].flatMap((n, row) =>
        Array.from({ length: n }, (_, col) => [240 + (col - (n - 1) / 2) * 74, 226 + row * 67]),
      );
      const symbols = Array.from({ length: 27 }, (_, i) => {
        const hit = i < cluster.length;
        const [x, y] = hit ? cluster[i] : [562 + ((i - 19) % 2) * 86, 240 + Math.floor((i - 19) / 2) * 80];
        const a = i * 2.4,
          r = 36 + Math.sqrt(i + 1) * 48;
        const dx = Math.round(380 + r * Math.cos(a) - x),
          dy = Math.round(333 + 0.79 * r * Math.sin(a) - y);
        return s(
          "g",
          { ...mark, class: "sky-moving sky-dot", style: `--dx:${dx}px;--dy:${dy}px` },
          s("circle", { cx: x, cy: y, r: 26, fill: "#12294a", stroke: "#92abcd", "stroke-width": 2 }),
          s("circle", {
            cx: x,
            cy: y,
            r: 26,
            fill: hit ? "#75eedc" : "#ffb578",
            class: "sky-new sky-moving",
          }),
          s(
            "g",
            { transform: `translate(${x} ${y}) rotate(${i * 47})` },
            s("path", {
              d: "M-19 6C-26-15 7-24 12-8C15 3 1 12-4 2M19-6C26 15-7 24-12 8C-15-3-1-12 4-2",
              stroke: "#fff2da",
              "stroke-width": 3.5,
              fill: "none",
              class: "sky-spiral",
            }),
            glyph(0, 0, 10, "#fff2da"),
          ),
        );
      });
      return chart(
        "dwarfs",
        s(
          "g",
          { class: "sky-new sky-moving" },
          s("circle", { cx: 240, cy: 360, r: 194, fill: "#75eedc12", stroke: "#75eedc", "stroke-width": 3 }),
          s("text", { x: 240, y: 98, class: "count" }, "45–131 m/s"),
          s("text", { x: 240, y: 142, "data-i18n": "inside" }, copy.inside),
          s("text", { x: 605, y: 181, "data-i18n": "outside" }, copy.outside),
        ),
        ...symbols,
        label(604, "total", "fine"),
      );
    }
    function leo() {
      const x = (value) => 480 + (value - 110) * 10;
      const bar = (v, e, y, color, cls) =>
        s(
          "g",
          { ...mark, class: cls },
          s("path", {
            d: `M${x(v - e)} ${y}H${x(v + e)} M${x(v - e)} ${y - 14}v28 M${x(v + e)} ${y - 14}v28`,
            stroke: color,
            "stroke-width": 7,
            "stroke-linecap": "round",
          }),
          s("circle", { cx: x(v), cy: y, r: 15, fill: color, stroke: "#112445", "stroke-width": 4 }),
        );
      return chart(
        "leo",
        label(64, "speed"),
        celestial(s, "leo"),
        s("text", { x: 110, y: 203 }, "Leo I"),
        label(424, "fixed", "fine", 110),
        s("path", {
          d: "M164 290Q200 252 254 252H450",
          stroke: "#ffb578",
          "stroke-width": 3,
          "stroke-dasharray": "5 6",
        }),
        s("path", {
          d: "M164 334Q200 388 254 388H320",
          stroke: "#75eedc",
          "stroke-width": 3,
          "stroke-dasharray": "5 6",
          class: "sky-new sky-moving",
        }),
        s("rect", {
          x: x(107),
          width: x(110) - x(107),
          y: 231,
          height: 178,
          fill: "#75eedc",
          opacity: 0.16,
          class: "sky-new sky-moving",
        }),
        ...[90, 100, 110, 120, 130].flatMap((v) => [
          s("path", {
            d: `M${x(v)} 229V296M${x(v)} 344V411`,
            stroke: "#597497",
            "stroke-width": 1.6,
            "stroke-dasharray": "3 7",
          }),
          s("text", { x: x(v), y: 328, class: "fine" }, String(v)),
        ]),
        label(136, "low", "", 455),
        s("text", { x: 480, y: 203, class: "measure" }, "118 ± 11 m/s"),
        bar(118, 11, 252, "#ffb578", ""),
        s("text", { x: 480, y: 474, class: "measure sky-new sky-moving" }, "102 ± 8 m/s"),
        label(522, "high", "sky-new sky-moving", 455),
        bar(102, 8, 388, "#75eedc", "sky-moving sky-range sky-new"),
        label(602, "spread", "fine"),
      );
    }
    function scene(id, index, ref, page) {
      const hasStep = !!copy[id + ".action"],
        last = id === "finale";
      const drawing = id === "pattern" ? galaxies() : id === "leo" ? leo() : celestial(s, id);
      const ctrl = () => window.CracktroDeck.deck();
      const click = (fn) => (event) => {
        event.stopPropagation();
        fn();
      };
      const language = h(
        "button",
        {
          type: "button",
          class: "sky-lang",
          onclick: click(async () => {
            (await ctrl().localization).cycle();
          }),
        },
        el("span", "language"),
      );
      const previous = h(
        "button",
        {
          type: "button",
          class: "sky-back",
          "data-i18n-aria-label": "back",
          "aria-label": copy.back,
          onclick: click(() => ctrl().step(-1)),
        },
        "←",
      );
      const advance = h(
        "button",
        { type: "button", class: "sky-next", onclick: click(() => (last ? ctrl().go("title") : ctrl().step(1))) },
        hasStep ? el("span", id + ".action", { class: "ask" }) : null,
        el("span", last ? "again" : index === 0 ? "start" : "next", { class: "move" }),
      );
      const prompt = el("p", id + ".text"),
        answer = hasStep ? el("p", id + ".result") : null;
      const section = h(
        "section",
        { class: "slide sky-scene", "data-story": id, "data-slide-id": id },
        h("div", { class: "sky-head" }, el("div", "subject", { class: "sky-logo" }), language),
        h(
          "div",
          { class: "sky-art", role: "img", "data-i18n-aria-label": id + ".alt", "aria-label": copy[id + ".alt"] },
          drawing,
          id === "limits" ? h("div", { class: "sky-axis" }, el("span", "light"), el("span", "heavy")) : null,
          ["warm", "limits", "stars"].includes(id) ? el("div", "schematic", { class: "sky-note" }) : null,
        ),
        h(
          "div",
          { class: "sky-copy" },
          h("div", { class: "sky-kicker" }, `0${index + 1}  /  `, el("span", id + ".tag")),
          el(index ? "h2" : "h1", id + ".heading"),
          h("div", { class: "sky-prose", "aria-live": "polite" }, prompt, answer),
          h("div", { class: "sky-nav" }, index ? previous : null, advance),
        ),
        h(
          "div",
          { class: "sky-foot" },
          h(
            "a",
            {
              href: `https://content.scirp.org/pdf/ijaa_4501482.pdf#page=${page}`,
              target: "_blank",
              rel: "noopener noreferrer",
            },
            "Bruce Hoeneisen (2026)  ·  " + ref + "   ↗",
          ),
          last
            ? el("a", "paper", {
                href: "https://doi.org/10.4236/ijaa.2026.161003",
                target: "_blank",
                rel: "noopener noreferrer",
              })
            : null,
        ),
      );
      const state = stepper(hasStep ? 1 : 0, {
        el: section,
        describe: hasStep ? [copy[id + ".result"]] : [],
        onStep(n) {
          section.dataset.phase = String(n);
          if (!hasStep) return;
          prompt.hidden = !!n;
          answer.hidden = !n;
          advance.querySelector(".ask").hidden = !!n;
          advance.querySelector(".move").hidden = !n;
        },
      });
      return { el: section, ...state, stepNav: hasStep };
    }
    return { scene, notes: (id) => copy[id + ".a"] + "\n" + copy[id + ".b"] };
  };
  const soundtrack = {
    seed: 27019,
    bpm: 81,
    key: "G",
    scale: "pentatonic",
    motifs: {
      thread: { degrees: [4, null, 6, 7, null, 5, null, null] },
      lift: { degrees: [4, null, 6, 9, null, 8, null, 6] },
      fall: { degrees: [7, null, null, 5, 4, null, 2, null] },
      night: { degrees: [1, null, null, null, 3, null, null, null] },
    },
    layers: {
      lead: {
        instrument: "bloom",
        motif: ["thread", "lift", "thread", "fall"],
        gain: 0.075,
        everyBars: 2,
        cutoff: 1450,
      },
      echo: { instrument: "pluck", motif: ["night", "fall"], gain: 0.024, everyBars: 4, cutoff: 850 },
      bass: { instrument: "bass", motif: "night", beats: 0.5, gain: 0.021, transpose: -12 },
    },
  };
  window.CracktroDeck.create({
    width: 1600,
    height: 900,
    css,
    kit,
    scheme: "dark",
    localization: true,
    animationLoops: 1,
    captions: window.CracktroCaptions,
    sound: window.CracktroDeck.synth({ muted: false, soundtrack }),
  });
})();
