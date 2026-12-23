window.CracktroDeck.slide({
  id: "flight-of-the-eagle",
  scope: true,
  css: `
    .wl-flight-of-the-eagle .wl-tag.sea { --tag: #ffffff; }
    .wl-flight-of-the-eagle .wl-tag.gold { --tag: #f2c230; }
    .wl-flight-of-the-eagle .wl-tag.red { --tag: #ff4a2a; }
    .wl-flight-of-the-eagle .wl-tag.local { opacity: clamp(0, (var(--reveal-5, 0) - .46) * 20, 1); }
    .wl-flight-of-the-eagle .wl-tag.battle { --tag: #f2c230; white-space: pre; text-align: right; }
    .wl-flight-of-the-eagle .wl-tag.battle::after { content: ""; position: absolute; right: -94px; top: 0;
      width: 94px; height: 4px; background: var(--tag); transform-origin: left; transform: rotate(-35deg); }
    .wl-flight-of-the-eagle .woods { padding: 14px 18px 18px; }
    .wl-flight-of-the-eagle .woods svg { display: block; width: 100%; margin: 8px 0 12px; }
    .wl-flight-of-the-eagle .woods p { font-size: 24px; line-height: 1.25; }
  `,
  build({ C, diorama, h, s: svg, pixels, hash, mix, mix3, shade, smooth, clamp, span, blendLight }) {
    // A flat, stretched map: east is +x, south is +z. One degree north is six units.
    const at = (lon, lat) => [(lon - 3) * 4.128, (46.6 - lat) * 6];
    const poly = text => text.split(" ").map(pair => at(...pair.split(",").map(Number)));
    const EUROPE = poly("-9,43.5 -5.8,43.65 -3.8,43.5 -1.8,43.35 -1.45,43.7 -1.25,44.6 -1.1,45.5 -1.1,46 -1.8,46.5 -2.2,47.1 -2.6,47.5 -4.2,47.8 -4.7,48.1 -4.7,48.5 -3.5,48.8 -2.7,48.6 -1.6,48.65 -1.6,49.3 -1.9,49.7 -1.25,49.7 -1.1,49.35 .1,49.35 .2,49.7 1.4,50.1 1.6,50.8 2.5,51.1 3.5,51.4 4.2,52.1 4.2,54 15,54 15,45.5 12.3,45.3 12.4,44.2 13.5,43.6 13.9,42.6 13.9,40 13,41.2 12.2,41.8 11.3,42.4 10.8,43 10.35,43.6 9.8,44.05 8.9,44.4 8.2,43.95 7.5,43.78 7,43.5 6.6,43.15 5.9,43.08 5.3,43.3 4.6,43.4 4,43.55 3.2,43.2 3.05,42.5 3.2,41.8 2,41.2 0,40 -9,40");
    const ENGLAND = poly("-9,50 -5.2,50 -3.6,50.25 -3.4,50.65 -2,50.6 -1.2,50.7 .2,50.75 1,50.95 1.4,51.2 .9,51.5 1.5,52 1.7,54 -9,54");
    const CORSICA = poly("9.4,43 9.35,42.7 8.7,42.55 8.6,42.2 8.8,41.6 9.2,41.4 9.4,41.8 9.55,42.2 9.5,42.8");
    const FRANCE = poly("-1.8,43.35 -2.5,45 -5,47 -6,48.8 -1.5,50 1,50.9 2.5,51.1 3.2,50.75 4.1,50 4.9,50.1 5.8,49.55 6.4,49.45 8.1,49 7.55,47.6 6.9,47.3 6.1,46.4 6.8,46.3 7,45.9 6.7,45.1 7,44.3 7.6,44.1 7.5,43.7 6.6,43 4,43.3 3.05,42.4 1.7,42.5 .6,42.7 -1.5,43.1");
    const BELGIUM = poly("2.5,51.1 3.4,51.4 4.3,51.5 5,51.5 5.8,51.15 5.7,50.75 6.1,50.6 6.1,50.1 5.8,49.5 4.9,50.05 4.1,49.95 3.2,50.7");
    const inside = (shape, x, z) => shape.reduce((hit, [ax, az], i) => {
      const [bx, bz] = shape[(i + 1) % shape.length];
      return (az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax ? !hit : hit;
    }, false);
    const distance = (line, x, z) => Math.min(...line.slice(1).map(([bx, bz], i) => {
      const [ax, az] = line[i], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
    }));
    // Each range: its ridge line, its height and its width. Rounded off by hand, not surveyed.
    const RANGES = [["7.15,44.5 6.95,45.1 7.05,45.9 8.2,46.5 10,46.6 14,47", 4.8, 1.7], ["2.7,44.3 3,45.6", 1.5, 3.4], ["-1.3,43 2.6,42.5", 2.7, 1.1],
      ["5.9,46.3 6.9,47.3", 1, 1], ["7,47.9 7.2,48.6", 1, .9], ["8.3,44.4 10.8,44.2 13.2,42.5", 1.7, 1.3], ["9,41.8 9.1,42.6", 1.6, .9]].map(([line, top, width]) => [poly(line), top, width]);
    const ELBA = at(10.3, 42.8), PATCH = { x0: 3, x1: 9, z0: -27, z1: -21 }, COARSE = .75, REGIONAL = .5, LOCAL = .125;
    const isLand = (x, z) => inside(EUROPE, x, z) || inside(ENGLAND, x, z) || inside(CORSICA, x, z) || Math.hypot(x - ELBA[0], z - ELBA[1]) < 1.15;
    const inPatch = (x, z) => x >= PATCH.x0 && x < PATCH.x1 && z >= PATCH.z0 && z < PATCH.z1;
    const FIELD = { x0: 4, x1: 8, z0: -26, z1: -23 };
    const inField = (x, z) => x >= FIELD.x0 && x < FIELD.x1 && z >= FIELD.z0 && z < FIELD.z1;
    const RIDGE = at(4.41, 50.68), GENAPPE = [4.45, 50.61], [gx, gz] = at(...GENAPPE);
    const [hx, hz] = at(4.4156, 50.5827);
    const dyle = x => x < gx ? mix(hz, gz, (x - hx) / (gx - hx))
      : gz - .25 * (x - gx) + .065 * Math.sin(7 * (x - gx)) - Math.max(0, x - gx - .8) ** 2;
    function heightAt(x, z) {
      if (inField(x, z)) {
        const ridge = Math.exp(-((z - RIDGE[1]) ** 2) / .025 - ((x - RIDGE[0]) ** 2) / .85);
        const valley = Math.exp(-((z - dyle(x)) ** 2) / .035);
        const hills = Math.sin(5 * x + z) * Math.cos(6 * z - x);
        return Math.round(8 + 4 * ridge - 2 * valley + 1.5 * hills) / 16;
      }
      if (inPatch(x, z)) return .5;
      if (!isLand(x, z)) return 0;
      const rough = .72 + hash(x * 2, z * 2) * .56, rise = RANGES.reduce((sum, [line, top, width]) => sum + top * Math.exp(-((distance(line, x, z) / width) ** 2) / 2), 0);
      return Math.round((.4 + rise * (rise > .5 ? rough : 1)) * 4) / 4;
    }
    function colorAt(x, z, y) {
      if (inPatch(x, z)) {
        const crop = hash(Math.floor(x * 3), Math.floor(z * 4));
        return shade(crop < .16 ? C.plough : crop < .45 ? C.rye : crop < .8 ? C.grass : C.wheat, .74 + .4 * y);
      }
      if (!inPatch(x, z) && !isLand(x, z)) return shade(mix3(C.sea, C.seaDark, .3 + hash(x, z) * .6), 1);
      const home = inside(FRANCE, x, z), away = inside(BELGIUM, x, z) ? .3 : .62, field = mix3(C.grass, C.rye, hash(Math.floor(x / 2), Math.floor(z / 2)));
      const base = y > 2.5 ? C.snow : y > 1.3 ? mix3(C.stone, C.stoneDark, hash(x, z)) : home ? field : mix3(field, [.5, .47, .5], away);
      return shade(base, .86 + hash(z, x) * .2);
    }
    const cell = (x, z) => { const s = inField(x, z) ? LOCAL : inPatch(x, z) ? REGIONAL : COARSE; return [(Math.floor(x / s) + .5) * s, (Math.floor(z / s) + .5) * s]; };
    const top = (x, z) => heightAt(...cell(x, z));

    const STOPS = { elba: [10.3, 42.8], sea: [9.35, 43.45], golfe: [7.07, 43.56], castellane: [6.51, 43.85], digne: [6.23, 44.09], sisteron: [5.94, 44.2], gap: [6.08, 44.56],
      laffrey: [5.77, 45.02], grenoble: [5.72, 45.19], lyon: [4.84, 45.76], chalon: [4.85, 46.78], autun: [4.3, 46.95], auxerre: [3.57, 47.8], fontainebleau: [2.7, 48.4],
      paris: [2.35, 48.86], laon: [3.62, 49.56], avesnes: [3.93, 50.12], charleroi: [4.44, 50.41], ligny: [4.58, 50.51],
      quatreBras: [4.4533, 50.5714], genappe: GENAPPE, waterloo: [4.41, 50.66] };
    const [qx, qz] = at(...STOPS.quatreBras);
    const names = Object.keys(STOPS), points = names.map(name => at(...STOPS[name])), mile = [0];
    for (let i = 1; i < points.length; i++) mile.push(mile[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const M = Object.fromEntries(names.map((name, i) => [name, mile[i]]));
    const labelAt = (lon, lat, y) => { const [x, z] = at(lon, lat); return [x, y, z]; };
    const place = (lon, lat, up = 0) => { const [x, z] = at(lon, lat); return [x, top(x, z) + up, z]; };
    const city = (name, up) => place(...STOPS[name], up);
    /** Position and heading after `s` map units of travel. */
    function road(s) {
      const i = clamp(mile.findIndex(m => m > s), 1, mile.length - 1) || mile.length - 1, j = s >= mile.at(-1) ? mile.length - 1 : i;
      const [a, b] = [points[j - 1], points[j]], t = clamp((s - mile[j - 1]) / (mile[j] - mile[j - 1]));
      return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])];
    }
    const STOP = M.laffrey - 1.5, GROUCHY = [at(4.58, 50.51), at(4.8, 50.58)], RETREAT = [at(4.6, 50.55), at(4.66, 50.71)], FLIGHT = [at(2.35, 48.9), at(3.3, 50.9)];
    /** @param {number[][]} route */
    const lerp = ([a, b], t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    // Half the height of the view in map units. Figures and trails keep their size on screen as the camera closes in.
    let zoom = 10;

    function trail(glow, from, to, color) {
      const size = .026 * zoom;
      for (let s = from; s <= to; s += size * 1.5) { const [x, z] = road(s); glow.at(x, top(x, z) + size * .35, z).box(0, 0, 0, size, size * .7, size, color); }
    }
    function squad(army, x, z, yaw, count, options) {
      const s = options.scale ?? .085 * zoom, across = Math.min(count, 4), c = Math.cos(yaw), n = Math.sin(yaw);
      for (let i = 0; i < count; i++) {
        const a = (i % across - (across - 1) / 2) * s * .72, b = -Math.floor(i / across) * s * .8, px = x + c * a + n * b, pz = z - n * a + c * b;
        army.soldier(px, top(px, pz), pz, yaw, { scale: s, lod: 1, ...options });
      }
    }
    function ship(army, x, z, yaw, s, t) {
      army.at(x, .1 * s + Math.sin(t * 24) * .06 * s, z, yaw, s, Math.sin(t * 18) * .05).box(0, .25, 0, .9, .5, 2.4, C.wood).box(0, .4, 1.4, .5, .4, .6, C.wood).box(0, .52, 0, .94, .1, 2.6, C.gold);
      for (const [pz, h] of [[-.7, 1.9], [.4, 2.3]]) army.box(0, .5 + h / 2, pz, .1, h, .1, C.woodDark).box(0, .5 + h * .42, pz + .12, 1.5, h * .4, .1, C.white).box(0, .5 + h * .84, pz + .12, 1.1, h * .3, .1, C.cream);
      army.box(0, .8, -1.2, .06, 1, .06, C.woodDark).box(0, 1.2, -1.45, .05, .3, .16, C.blue).box(0, 1.2, -1.61, .05, .3, .16, C.white).box(0, 1.2, -1.77, .05, .3, .16, C.red);
    }
    function crown(army, x, z, s) {
      army.at(x, top(x, z) + .1 * s, z, .4, s).box(0, .15, 0, 1, .3, 1, C.gold);
      for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) army.box(a, .5, b, .2, .5, .2, C.gold).box(a, .8, b, .14, .14, .14, C.red);
    }

    // Looking east across the lake, north is to the left.
    const woods = h("aside", { class: "wl-panel woods", hidden: true },
      h("p", { class: "wl-kicker" }, "Grand Serre today"),
      svg("svg", { viewBox: "0 0 48 20", "aria-hidden": "true", "shape-rendering": "crispEdges" },
        svg("rect", { width: 48, height: 20, fill: "#a2cee0" }),
        svg("path", { fill: "#819398", d: "M0 6H6V4H12V2H17V3H24V2H28V1H36V3H41V5H48V18H0Z" }),
        svg("path", { fill: "#e6ede2", d: "M24 2H28V1H36V3H32V4H30V3H24ZM12 2H17V3H14V4H12Z" }),
        svg("path", { fill: "#bdc97a", d: "M0 8H7V6H15V5H21V6H28V5H37V6H44V7H48V18H0Z" }),
        svg("path", { fill: "#90ac61", d: "M0 12H8V13H15V14H30V13H39V11H48V18H0Z" }),
        pixels([
          "ggggggg...........gggg...........ggggggg",
          "..ddddgggggg....ggddgg.....ggggggddddd..",
          ".ggggddddgggggg....ddgggggggdddddddgggg.",
          "...dddggggddggggggggdgggddddgggggddd....",
          ".....dddddgggddddggggggdddgggddddd......",
          "........ddd..ddgggdddgggddd..ddd........",
          "............dd..ddddggdd..dd............",
          "..................dgdd..................",
          ".................ggdddg.................",
          "................dddddddd................",
        ], { g: "#265c39", d: "#103d30" }, { x: 4, y: 6, width: 40, height: 10 }),
        svg("path", { fill: "#42819c", d: "M0 17H13V18H35V17H48V20H0Z" }),
        svg("path", { fill: "#a2cee0", d: "M4 18H11V19H4ZM30 19H39V20H30Z" })),
      h("p", {}, "Above Lake Laffrey, the woods form an eagle facing north. A local crew trimmed the outline in 2012. We don’t know when the shape first appeared."));

    return diorama({
      id: "flight-of-the-eagle", group: "road", kicker: "1 March to 18 June 1815", title: "You retake France in twenty days",
      side: woods,
      onBeat(n) { woods.hidden = n !== 2; },
      alt: "A block map of France with snowy Alps in the south-east",
      first: 600, ms: 4400,
      foot: "Simplified map: coasts, borders and mountains are rounded off, and heights are exaggerated.",
      notes: [
        { at: 2, to: 2, title: "Shoot me", text: "Napoleon reportedly dared the soldiers at Laffrey to shoot their emperor. Nobody fired." },
        { at: 3, to: 3, title: "From adventurer to prince", text: "He reportedly said that before Grenoble he was an adventurer, and at Grenoble he was a prince." },
        { at: 3, to: 3, title: "The iron cage", text: "Marshal Ney is said to have promised the king to bring Napoleon back in an iron cage. Then Ney changed sides." },
      ],
      beats: [
        { light: "noon", cam: { p: [8, 56, 52], t: [10, 0, 6], f: 38 }, say: "You have lost your throne. Your enemies gave you a small island, Elba. A king sits in Paris.",
          alt: "On a block map of France, a gold-edged French command standard marks your position on Elba. A crown marks Paris." },
        { when: "1 March", cam: { p: [22, 14, 41], t: [23, 0, 18], f: 34 }, say: "You slip away by ship and land at Golfe-Juan with about 1,100 men.",
          alt: "A white trail marks the ship's crossing from Elba to the south coast of France. At Golfe-Juan, a riderless white horse carries your standard." },
        { when: "7 March", cam: { p: [3.4, 10.5, 25.5], t: [11, 0, 11.6], f: 34 }, say: "A royal regiment blocks the mountain road at Laffrey. You walk up to it alone. It joins you.",
          alt: "A gold trail climbs into the Alps. Your standard stands alone before a line of soldiers, with the white horse and your men behind it. A present-day inset shows dark woods spreading like wings across the pale slopes of Grand Serre." },
        { when: "20 March", cam: { p: [-7.8, 42, 26], t: [-6.8, 0, -7], f: 40 }, say: "Soldiers sent to stop you join you. Lyon opens its gates. The king flees, and on the twentieth day you enter Paris.",
          alt: "The white horse carries your standard along the gold trail through Lyon to Paris. The crown leaves Paris towards the north." },
        { when: "15 June", cam: { p: [1, 24, 0], t: [2, 0, -18], f: 38 }, drums: "form up", say: "Two armies wait in Belgium: Wellington's, and the Prussians under Blücher. You strike before they can join.",
          alt: "The white horse carries your standard along a red trail from Paris over the border to Charleroi." },
        { when: "16–18 June", light: blendLight("noon", "rain", .35), cam: { p: [6.25, 4.35, -21.55], t: [6.25, .5, -23.93], f: 32 }, say: "You beat Blücher at Ligny. Grouchy gives chase with about 33,000 men. You follow Wellington through Genappe.",
          alt: "The map closes in on stepped fields. From Ligny the red trail passes Les Quatre-Bras de Baisy-Thy, site of the 16 June battle, crosses the Dyle at Genappe and stops below Wellington's ridge. Houtain-le-Val lies northwest of the crossroads. Grouchy's men leave to the east." },
      ],
      labels: [
        { at: [0, 0], text: "You, on Elba", cls: "fr", pos: city("elba", 9.5) }, { at: [0, 0], text: "The king, in Paris", cls: "gold", pos: place(2.35, 47.7, .5) },
        { at: [0, 0], text: "The Alps", cls: "plain", pos: place(7.4, 45.9, 1) },
        { at: [1, 1], text: "Elba", cls: "plain", pos: city("elba", 1.6) }, { at: [1, 1], text: "White trail: by sea", cls: "sea", pos: labelAt(8.75, 43.5, 1) }, { at: [1, 1], text: "Golfe-Juan", cls: "fr", pos: city("golfe", 4.4) },
        { at: [2, 2], text: "Gold trail: to Paris", cls: "gold", pos: city("castellane", 1.4) }, { at: [2, 2], text: "Laffrey", cls: "fr", pos: place(5.8, 45.14, 1.7) },
        { at: [2, 2], text: "Rhône valley: for the king", cls: "plain", pos: place(4.85, 44.3, .6) },
        { at: [3, 3], text: "Grenoble", cls: "plain", pos: city("grenoble", 1) }, { at: [3, 3], text: "Lyon", cls: "plain", pos: city("lyon", 1) },
        { at: [3, 3], text: "Paris", cls: "gold", pos: labelAt(.4, 48.5, .6) }, { at: [3, 3], text: "The king flees", cls: "plain", pos: [FLIGHT[1][0] + 5.6, 1, FLIGHT[1][1]] },
        { at: [4, 4], text: "Paris", cls: "plain", pos: labelAt(1.5, 48.95, .4) }, { at: [4, 4], text: "Red trail: to Belgium", cls: "red", pos: labelAt(2.55, 49.45, .5) },
        { at: [4, 4], text: "Charleroi", cls: "fr", pos: labelAt(5.35, 50.35, .8) }, { at: [4, 4], text: "Belgium", cls: "plain", pos: labelAt(5.6, 51.1, .5) },
        { at: [5, 5], text: "Genappe", cls: "local plain", pos: [gx - .43, .55, gz] },
        { at: [5, 5], text: "Houtain-le-Val", cls: "local plain", pos: [hx - .4, .38, hz + .04] },
        { at: [5, 5], text: "Les Quatre-Bras de Baisy-Thy\nBattle of 16 June", cls: "local battle", pos: [qx - .64, .32, qz + .24] },
        { at: [5, 5], text: "Ligny", cls: "local red", pos: city("ligny", .04) },
        { at: [5, 5], text: "Grouchy", cls: "local fr", pos: [GROUCHY[1][0], .85, GROUCHY[1][1]] }, { at: [5, 5], text: "Beaten Prussians", cls: "local pr", pos: [RETREAT[1][0] + .16, .85, RETREAT[1][1]] },
        { at: [5, 5], text: "Wellington's ridge", cls: "local al", pos: [RIDGE[0] - 1, .62, RIDGE[1]] },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 10400, army: 1500, glow: 2400 },
      camera(cam) {
        zoom = Math.hypot(...cam.p.map((v, i) => v - cam.t[i])) * Math.tan(cam.f * Math.PI / 360);
        return cam;
      },
      statics({ ground }) {
        const lay = ({ x0, x1, z0, z1 }, size, skip) => {
          for (let x = x0 + size / 2; x < x1; x += size) for (let z = z0 + size / 2; z < z1; z += size) {
            if (skip?.(x, z)) continue;
            const y = heightAt(x, z);
            ground.box(x, (y - 1) / 2, z, size, y + 1, size, colorAt(x, z, y));
          }
        };
        ground.at(0, 0, 0);
        lay({ x0: -36, x1: 42, z0: -33, z1: 33 }, COARSE, inPatch);
        lay(PATCH, REGIONAL, inField);
        // Sub-quarter cells keep their stepped heights instead of snapping to the overview grid.
        lay(FIELD, LOCAL);
        // The Nivelles-Namur road crosses the Brussels-Charleroi road at Quatre-Bras.
        for (let i = -9; i <= 9; i++) {
          const d = i * .026;
          for (const [x, z] of [[qx + d, qz + .3 * d], [qx, qz + d]]) {
            ground.at(x, top(x, z), z).box(0, -.035, 0, .04, .078, .04, C.cream);
          }
        }
        ground.at(qx, top(qx, qz), qz).box(0, .025, 0, .075, .05, .075, C.gold);
        const water = mix3(C.sea, C.steel, .3);
        for (let i = -8; i <= 100; i++) {
          const x = gx + i * .02, z = dyle(x);
          ground.at(x, top(x, z), z).box(0, -.03, 0, .025, .075, .065, water);
        }
        ground.at(gx, top(gx, gz), gz).box(0, .015, 0, .09, .03, .14, C.wood);
        const village = (cx, cz, scale, houses) => {
          for (const [dx, dz] of houses) {
            const x = cx + dx, z = cz + dz;
            ground.at(x, top(x, z), z, 0, scale).box(0, .035, 0, .065, .07, .06, C.plaster)
              .box(0, .08, 0, .075, .025, .07, C.brick).box(0, .1, 0, .075, .015, .035, C.roof);
          }
        };
        village(gx, gz, 1, [[-.18, -.04], [-.1, 0], [.1, -.12], [.19, -.14], [.14, .06], [.23, .04]]);
        village(hx, hz, .7, [[0, 0], [-.07, .03], [-.05, -.05]]);
        for (const [cx, cz] of [[4.65, -24.9], [5.1, -23.6], [7.3, -24.8], [7.45, -23.45]]) {
          for (let i = 0; i < 22; i++) {
            const x = cx + .5 * (hash(i, cx) - .5), z = cz + .32 * (hash(i, cz) - .5);
            ground.at(x, top(x, z), z).box(0, .04, 0, .025, .08, .025, C.woodDark)
              .box(0, .1, 0, .085, .09, .085, i % 3 ? C.leaf : C.leafDark);
          }
        }
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const legs = [[1, 0, .92, M.elba, M.golfe], [2, 0, .62, M.golfe, STOP], [3, 0, 1, STOP, M.paris], [4, 0, 1, M.paris, M.charleroi], [5, 0, .3, M.charleroi, M.ligny], [5, .5, 1, M.ligny, M.waterloo]];
        const s = legs.reduce((now, [i, a, b, from, to]) => k(i, a, b) > 0 ? mix(from, to, smooth(k(i, a, b))) : now, M.elba);
        trail(glow, 0, Math.min(s, M.golfe), C.white);
        trail(glow, M.golfe, Math.min(s, M.paris), C.gold);
        trail(glow, M.paris, s, [1, .27, .15]);

        const [x, z, yaw] = road(s), step = s * 5 / zoom, big = .14 * zoom, alone = smooth(k(2, .66, .95)), apart = alone * (1 - k.shot(3));
        if (s < M.golfe) {
          if (s > 0) ship(army, x, z, yaw, .2 * zoom, k(1));
          else army.emperor(x, top(x, z), z, -.5, big * 1.35);
        } else {
          if (apart > 0) {
            // At Laffrey the standard moves ahead of the horse and men.
            const [lx, lz, lyaw] = road(s + apart * .19 * zoom);
            army.emperor(lx, top(lx, lz), lz, lyaw, big * 1.15);
            const [hx, hz, hyaw] = road(s - .1 * zoom);
            army.horse(hx + .1 * zoom, top(hx, hz), hz, hyaw, { color: C.snow, mane: C.grey2, scale: big });
          } else army.mountedEmperor(x, top(x, z), z, yaw, { scale: big, phase: step });
          const men = k.raw[4] > 0 ? 16 : k(3) > .55 ? 12 : k(3) > .02 ? 8 : 4;
          const scale = mix(.085 * zoom, .072, k.shot(5));
          const [fx, fz, fyaw] = road(s - 2 * scale);
          squad(army, fx, fz, fyaw, men, { phase: step, scale });
        }
        if (k.raw[2] > 0 && k.shot(3) < .5) {
          const [bx, bz, byaw] = road(STOP + .46 * 5.6), c = Math.cos(byaw), n = Math.sin(byaw);
          for (let i = 0; i < 18; i++) {
            const a = (i % 9 - 4) * .4, b = Math.floor(i / 9) * .45, px = bx + c * a + n * b, pz = bz - n * a + c * b;
            army.soldier(px, top(px, pz), pz, byaw + Math.PI, { scale: .5, lod: 2, pose: k(2) > .9 ? "shoulder" : "aim" });
          }
        }
        const flee = smooth(k(3, .5, .95)), [kx, kz] = lerp(FLIGHT, flee);
        if (k.shot(4) < .5) crown(army, kx, kz, .1 * zoom);

        const close = k.shot(5);
        if (k.raw[5] > 0) {
          const run = smooth(k(5, .3, .7)), [px, pz] = lerp(RETREAT, run), chase = smooth(k(5, .55, 1)), [gx, gz] = lerp(GROUCHY, chase);
          squad(army, px, pz, run > 0 ? .3 + Math.PI : -.6, 8, { army: "prussian", phase: run * 3, scale: .1 * close });
          if (chase > 0) {
            squad(army, gx, gz, Math.PI / 2 + .3, 6, { phase: chase * 3, scale: .1 });
            for (let i = 0; i <= 12 * chase; i += .8) { const [tx, tz] = lerp(GROUCHY, i / 12); glow.at(tx, top(tx, tz) + .01, tz).box(0, 0, 0, .025, .02, .025, C.white); }
          }
          for (let i = 0; i < 14; i++) { const ax = RIDGE[0] + (i - 6.5) * .085; army.soldier(ax, top(ax, RIDGE[1]), RIDGE[1], .1, { army: "allied", scale: .1 * close, lod: 1 }); }
        }
        army.end(); glow.end();
      },
    });
  },
});
