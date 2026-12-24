// Three armies and a command standard on the same battlefield.
window.WaterlooArmies = (() => {
  "use strict";
  const V = window.WaterlooField;
  const { mix3, hash, shade } = V;

  const C = V.palette({
    blood: "#bd0920", drop: "#fe3230", stain: "#790f1a",
    french: "#2f56d6", allied: "#d2281e", prussian: "#59687c", guard: "#1c3696", rifles: "#2f6b3c", yellow: "#f2c230",
    white: "#f1ece0", cream: "#e4d9bd", grey: "#8f929c", dark: "#1a1a26", black: "#101018", skin: "#e3ab7d",
    steel: "#c3cbd6", brass: "#dca638", wood: "#7a4b26", woodDark: "#4e2f1b", red: "#d2281e", blue: "#2546b8",
    coat: "#8d9099", coatDark: "#6c707b", bay: "#6d3f22", bayDark: "#3a2114", grey2: "#b9bcc4",
    brick: "#b4573d", plaster: "#e7dcc0", roof: "#6b4a55", roofDark: "#503642", thatch: "#a5803d",
    leaf: "#3f7a3a", leafDark: "#2c5a31", mud: "#5a4028", mudDark: "#3f2c1c", mudWet: "#6d5034", grass: "#6f9a42",
    rye: "#a7a544", wheat: "#cdb256", plough: "#8a6440", soil: "#6b4a2e", soilDark: "#553822", flash: "#fff2a0",
    ember: "#ff9a2e", smoke: "#cfd0d6", smokeDark: "#9a9ca8", snow: "#eef3fb", sea: "#2a5ca8", seaDark: "#1f468a",
    lantern: "#ffd36b", stone: "#9b958c", stoneDark: "#77716b", gold: "#f2c230",
  });

  class Brush extends V.Brush {
    death(x, y, z, progress, scale = 1) {
      this.at(x, y, z, 0, scale);
      window.CracktroVoxels.bloodSpill(progress, hash(x, z), (dx, dy, dz, w, h, landed) => {
        this.box(dx, dy, dz, w, h, w, landed ? C.stain : dy > .85 ? C.drop : C.blood);
      });
      return this;
    }

    begin() {
      this.figureIndex = 0;
      return super.begin();
    }

    // Keep the body and its kit together while the contact point stays put.
    figureAt(x, y, z, yaw, scale = 1, pivot = .36, amplitude = .055, tilt = 0) {
      const index = this.figureIndex++;
      if (!this.figureMotion) return this.at(x, y, z, yaw, scale, tilt);
      const { time, strength } = this.figureMotion;
      const seed = hash(index);
      const cycle = time * (1.4 + .5 * hash(index, 1)) + seed * 2 * Math.PI;
      const dip = .22 * amplitude * (1 - Math.cos(cycle)) * strength;
      const pitch = tilt + amplitude * Math.sin(time * .93 + seed * 13) * strength;
      const offset = pivot * scale * (Math.sin(tilt) - Math.sin(pitch));
      return this.at(x + Math.sin(yaw) * offset, y + (pivot * (Math.cos(tilt) - Math.cos(pitch)) - dip) * scale,
        z + Math.cos(yaw) * offset, yaw, scale, pitch);
    }

    /** pose: shoulder, aim, charge, lie, down. `phase` is distance walked, so marching is a function of position. */
    soldier(x, y, z, yaw, { army = "french", pose = "shoulder", phase = 0, scale = .72, lod = 1, hat = true } = {}) {
      const a = armies[army];
      const prone = pose === "lie", tilt = prone ? Math.PI / 2 : 0;
      if (prone) y += .12 * scale;
      this.at(x, y, z, yaw, scale, tilt);
      const step = Math.sin(phase * 7) * .12;
      if (lod) this.box(-.09, .18, step, .13, .36, .15, a.legs).box(.09, .18, -step, .13, .36, .15, a.legs);
      else this.box(0, .19, 0, .3, .38, .18, a.legs);
      this.figureAt(x, y, z, yaw, scale, .36, prone ? .012 : pose === "aim" ? .022 : .055, tilt);
      if (lod) this.box(0, .55, 0, .36, .4, .24, a.coat).box(0, .82, .01, .2, .17, .2, C.skin);
      else this.box(0, .62, 0, .36, .5, .26, a.coat);
      if (hat) this.box(0, (a.tall ? 1.06 : .97) + (lod ? 0 : .02), 0, a.tall ? .3 : .24, a.tall ? .4 : .2, a.tall ? .28 : .24, a.hat);
      if (lod > 1) {
        this.box(0, .56, .125, .1, .38, .02, C.white).box(0, .5, -.17, .28, .24, .12, a.pack);
        this.box(-.22, .56, 0, .09, .34, .13, a.cuff).box(.22, .56, 0, .09, .34, .13, a.coat);
        this.box(0, a.tall ? 1.0 : .96, a.tall ? .15 : .13, .09, .09, .02, C.brass);
        if (a.plume) this.box(a.tall ? .16 : 0, a.tall ? 1.24 : 1.13, 0, .06, .16, .06, a.plume);
      }
      if (pose === "shoulder") this.box(.2, .82, .02, .05, .8, .05, C.wood).box(.2, 1.3, .02, .03, .2, .03, C.steel);
      else if (pose === "aim") this.box(.1, .73, .42, .06, .06, .84, C.wood).box(.1, .74, .9, .04, .04, .2, C.steel);
      else if (pose === "charge") this.box(.16, .62, .4, .06, .06, .86, C.wood, -.28).box(.16, .78, .9, .04, .04, .26, C.steel, -.28);
      return this;
    }

    portrait({ coat, hair, face, cheek, fringe, braid }) {
      this.box(0, 5, 0, 28, 22, 15, coat).box(0, 6, 7.6, 10, 20, 1, C.white)
        .box(0, 16, 0, 17, 5, 14, C.red).box(0, 18, 0, 13, 3, 12, C.black)
        .box(0, 27, 0, 17, 16, 15, face).box(0, 24, 7, 14, 11, 4, face)
        .box(0, 20, 9, 9, 3, 2, face).box(0, 21.7, 9.3, 6, .6, 1, hair)
        .box(0, 27, 9, 2, 5, 3, face).box(0, 25.5, 10, 3, 2, 3, cheek);
      for (const s of [-1, 1]) {
        this.box(s * 17, 4, 0, 7, 21, 13, coat).box(s * 16, 15, 0, 10, 2, 15, fringe)
          .box(s * 16, 16.2, 0, 8, .7, 13, braid).box(s * 9, 26, 0, 2, 5, 4, cheek)
          .box(s * 8, 29, 5, 2, 9, 5.4, hair).box(s * 4, 28, 8.9, 4, 1.6, 1, C.white)
          .box(s * 3.6, 28, 9.5, 1.7, 1.8, .5, C.black).box(s * 4, 26.5, 9, 4, .5, .5, cheek)
          .box(s * 3, 29.4, 9.5, 3, 1, 1, hair).box(s * 5.6, 30, 9.5, 3, 1, 1, hair);
        for (let i = 0; i < 8; i++) {
          const thread = i % 2 ? braid : fringe;
          this.box(s * (12.5 + i * 1.15), 12.5, 7, .85, 4, 1.5, thread)
            .box(s * 21, 12, i * 1.8 - 6, 1, 5, 1.4, thread)
            .box(s * 6, 14 - 3 * i, 8, 1.4, 1.4, 1, C.brass);
        }
      }
    }

    drummer(left, right) {
      const scale = 1.12;
      this.soldier(0, 0, 0, 0, { pose: "down", scale, lod: 2 });
      const { y, z, ct, st, tilt } = this;
      // Four crossed planks give the shell and hoops eight flat faces.
      for (let i = 0; i < 4; i++) {
        this.at(0, 0, .37 * scale, i * Math.PI / 4, scale);
        this.box(0, .43, 0, .48, .36, .2, C.brass).box(0, .63, 0, .5, .04, .21, C.cream);
        for (const y of [.25, .6]) this.box(0, y, 0, .53, .065, .22, C.red);
        for (const side of [-1, 1]) {
          this.box(side * .245, .43, 0, .022, .31, .022, C.white, side * .54);
          this.box(side * .255, .43, 0, .026, .055, .044, C.woodDark);
        }
      }
      for (const side of [-1, 1]) {
        const pitch = side < 0 ? left : right;
        this.at(side * .23 * scale, y + (.8 * ct - .14 * st) * scale, z + (.8 * st + .14 * ct) * scale,
          -side * .46, scale, tilt);
        this.box(0, -.1, -.075, .09, .24, .1, C.blue, .65).box(0, 0, 0, .09, .09, .09, C.skin);
        this.box(0, -.13 * Math.sin(pitch), .13 * Math.cos(pitch), .032, .032, .4, C.wood, pitch);
      }
    }

    horse(x, y, z, yaw, { color = C.bay, mane = C.bayDark, phase, scale = .85, tilt = 0, bridle = false } = {}) {
      const stride = phase == null ? 0 : Math.sin(phase * 5), lift = phase == null ? 0 : Math.cos(phase * 5);
      this.at(x, y, z, yaw, scale, tilt);
      // A tucked barrel between the haunches and chest leaves room for the saddle.
      this.box(0, .78, -.02, .42, .4, .76, color)
        .box(0, .78, -.38, .46, .48, .4, color).box(0, .77, .36, .44, .48, .36, color);
      this.figureAt(x, y, z, yaw, scale, .8, .09, tilt);
      this.box(0, 1.1, .47, .3, .66, .33, color, .5).box(0, 1.2, .33, .16, .65, .14, mane, .5);
      this.box(0, 1.36, .65, .27, .29, .32, color, .32)
        .box(0, 1.23, .84, .21, .2, .28, color, .58).box(0, 1.14, .97, .22, .16, .09, mane, .58);
      this.box(0, 1.2, .89, .23, .22, .045, C.woodDark, .58);
      this.box(0, 1.4, .73, .286, .055, .055, C.black);
      for (const side of [-1, 1]) this.box(side * .087, 1.55, .57, .07, .17, .085, color, .18);
      if (bridle) this.box(0, 1.36, .62, .312, .34, .035, C.woodDark, -.28)
        .box(0, 1.21, .77, .31, .034, .24, C.woodDark, .1).box(0, 1.22, .66, .33, .06, .06, C.brass);
      this.at(x, y, z, yaw, scale, tilt);
      this.box(0, .84, -.63, .16, .35, .17, mane, .65).box(0, .48, -.75, .14, .49, .15, mane, .13);

      // Diagonal pairs trot together. Pivot each lower leg at the moving joint.
      for (const side of [-1, 1]) for (const end of [-1, 1]) {
        const swing = side * end * stride, bend = end > 0 ? -.06 : .25;
        const upper = bend + swing * .46, lower = -bend + swing * .28;
        const px = side * .13, pz = end * .38;
        const kneeY = .72 - .34 * Math.cos(upper), kneeZ = pz - .34 * Math.sin(upper);
        const hoofY = .06 + .12 * Math.max(0, -side * end * lift);
        const shin = (kneeY - hoofY) / Math.cos(lower), hoofZ = kneeZ - shin * Math.sin(lower);
        this.box(px, (.72 + kneeY) / 2, (pz + kneeZ) / 2, .15, .38, .18, color, upper)
          .box(px, (kneeY + hoofY) / 2, (kneeZ + hoofZ) / 2, .1, shin + .03, .11, mane, lower)
          .box(px, hoofY, hoofZ + .025, .13, .12, .16, C.black);
      }
      return this;
    }

    rider(x, y, z, yaw, { army = "french", phase, scale = .85, kind = "cuirassier", tilt = 0, color, mane } = {}) {
      const a = armies[army];
      this.horse(x, y, z, yaw, { phase, scale, tilt, color, mane });
      this.box(0, .98, -.05, .44, .1, .4, a.coat);
      this.box(-.24, .82, .06, .12, .44, .2, a.legs).box(.24, .82, .06, .12, .44, .2, a.legs);
      this.figureAt(x, y, z, yaw, scale, 1, .055, tilt);
      this.box(0, 1.26, -.04, .36, .46, .26, kind === "cuirassier" ? C.steel : a.coat).box(0, 1.56, -.03, .2, .17, .2, C.skin);
      this.box(0, 1.71, -.03, .24, .17, .27, kind === "cuirassier" ? C.brass : a.hat).box(0, 1.8, -.14, .07, .15, .3, a.hat);
      if (kind === "lancer") this.box(.3, 1.6, .2, .05, 1.7, .05, C.wood, .3).box(.3, 2.2, .4, .03, .2, .3, C.red, .3);
      else this.box(.3, 1.42, .2, .1, .1, .36, a.coat).box(.3, 1.66, .46, .04, .6, .05, C.steel, .5);
      return this;
    }

    /** A 12-pounder facing its heading. `sink` buries the wheels, `recoil` rolls it back. */
    cannon(x, y, z, yaw, { scale = 1, sink = 0, recoil = 0, tilt = 0, wheel = 0, barrel = C.brass, detailed = false } = {}) {
      this.at(x - Math.sin(yaw) * recoil, y - sink, z - Math.cos(yaw) * recoil, yaw, scale, tilt);
      for (const side of [-.46, .46]) {
        if (detailed) {
          for (let i = 0; i < 6; i++) this.box(side, .46, 0, .06, .84, .045, C.wood, i * Math.PI / 6 + wheel);
          for (let i = 0; i < 24; i++) {
            const a = i * Math.PI / 12 + wheel, y = Math.cos(a), z = Math.sin(a);
            this.box(side, .46 + .42 * y, .42 * z, .09, .06, .12, C.wood, a)
              .box(side, .46 + .45 * y, .45 * z, .1, .02, .12, C.dark, a);
          }
          this.box(side, .46, 0, .18, .15, .15, C.woodDark)
            .box(side * 1.25, .46, 0, .04, .075, .075, C.brass);
        } else {
          for (let i = 0; i < 4; i++) this.box(side, .46, 0, .1, .92, .2, i % 2 ? C.wood : C.woodDark, i * Math.PI / 4 + wheel);
        }
        this.box(side * 1.12, .46, 0, .06, .18, .18, C.black);
      }
      if (detailed) {
        for (const z of [-.26, .05, .83]) this.box(0, .64 + .06 * z, z, .27, .27, .055, C.gold, -.06);
        this.box(0, .7, 1.045, .18, .18, .015, C.black, -.06);
        for (const side of [-.2, .2]) this.box(side, .49, -.2, .12, .23, 1.12, C.wood, -.16)
          .box(side, .6, 0, .17, .13, .12, C.dark);
      }
      this.box(0, .46, 0, .96, .12, .14, C.woodDark).box(0, .36, -.66, .24, .16, 1.4, C.wood, -.2);
      this.box(0, .66, .3, .24, .24, 1.3, barrel, -.06).box(0, .7, .98, .3, .3, .12, barrel, -.06);
      return this.box(0, .62, -.42, .3, .3, .22, barrel, -.06).box(0, .61, -.58, .12, .12, .14, barrel, -.06);
    }

    /** A gold-edged tricolour marks the French command position. */
    emperor(x, y, z, yaw, scale = 1.1) {
      this.at(x, y, z, yaw, scale).box(0, .63, 0, .06, 1.26, .06, C.woodDark)
        .box(0, 1.31, 0, .12, .12, .12, C.gold).box(.42, .67, 0, .84, .05, .07, C.gold)
        .box(.42, 1.2, 0, .84, .05, .07, C.gold);
      [C.blue, C.white, C.red].forEach((c, i) => this.box(.14 + i * .28, .94, 0, .28, .49, .06, c));
      return this;
    }

    mountedEmperor(x, y, z, yaw, { scale = 1, phase } = {}) {
      this.horse(x, y, z, yaw, { color: C.snow, mane: C.grey2, scale, phase, bridle: true });
      this.box(0, .87, -.03, .46, .24, .4, C.blue).box(0, .76, -.03, .47, .04, .41, C.gold);
      return this.emperor(x, y + .98 * scale, z, yaw, scale);
    }

    house(x, y, z, yaw, { w = 3, h = 1.5, d = 2, wall = C.plaster, roof = C.roof, scale = 1, doors = true } = {}) {
      this.at(x, y, z, yaw, scale).box(0, h / 2, 0, w, h, d, wall);
      for (let i = 0; i < 4; i++) this.box(0, h + .14 + i * .26, 0, w + .3, .28, (d + .4) * (1 - i * .25), i % 2 ? C.roofDark : roof);
      if (doors) {
        this.box(0, h * .32, d / 2 + .02, w * .18, h * .64, .06, C.woodDark).box(-w * .32, h * .6, d / 2 + .02, .3, .3, .06, C.dark);
        this.box(w * .32, h * .6, d / 2 + .02, .3, .3, .06, C.dark);
      }
      return this;
    }

    tree(x, y, z, scale = 1, seed = 0) {
      this.at(x, y, z, seed * 6, scale).box(0, .5, 0, .24, 1, .24, C.woodDark);
      return this.box(0, 1.3, 0, 1.2, .8, 1.2, C.leafDark).box(.1, 1.9, .05, .9, .7, .9, C.leaf).box(-.05, 2.35, 0, .5, .4, .5, C.leaf);
    }

    /** Three armies, three flag shapes: upright stripes, a cross, a solid yellow square. */
    flag(x, y, z, yaw, army = "french", scale = 1) {
      this.at(x, y, z, yaw, scale).box(0, 1.2, 0, .08, 2.4, .08, C.wood).box(0, 2.46, 0, .16, .16, .16, C.brass);
      if (army === "french" || army === "guard")
        return this.box(.24, 1.95, 0, .4, .8, .05, C.blue).box(.64, 1.98, 0, .4, .8, .05, C.white).box(1.04, 1.95, 0, .4, .8, .05, C.red);
      if (army === "prussian") return this.box(.52, 1.95, 0, .96, .84, .05, C.yellow).box(.52, 1.97, 0, .3, .34, .08, C.black);
      return this.box(.6, 1.95, 0, 1.12, .8, .05, C.blue).box(.6, 1.95, 0, 1.12, .2, .08, C.red).box(.6, 1.95, 0, .22, .8, .08, C.red);
    }

    /** Muzzle flash, then smoke, along the heading. */
    shot(x, y, z, yaw, t, scale = 1) {
      if (t <= 0 || t >= 1) return this;
      this.at(x, y, z, yaw, scale);
      if (t < .22) this.box(0, 0, .2, .3, .3, .5, C.flash).box(0, 0, .56, .16, .16, .36, C.ember);
      const size = (.48 + 1.55 * t) * scale, alpha = V.smooth(t * 8) * (1 - V.smooth(t));
      const reach = (.5 + t * .8) * scale;
      return this.cloud(x + this.s * reach, y + t * .5 * scale, z + this.c * reach, size, size, C.smoke, alpha)
        .cloud(x + this.s * reach * 1.6 + this.c * .2 * scale, y + t * .7 * scale,
          z + this.c * reach * 1.6 - this.s * .2 * scale, size * .8, size * .8, C.white, alpha);
    }
  }

  const armies = {
    french: { coat: C.french, legs: C.white, hat: C.dark, pack: C.wood, cuff: C.red, plume: C.red },
    allied: { coat: C.allied, legs: C.grey, hat: C.dark, pack: C.black, cuff: C.white, plume: C.white },
    rifles: { coat: C.rifles, legs: C.rifles, hat: C.black, pack: C.black, cuff: C.black, plume: C.rifles },
    prussian: { coat: C.prussian, legs: C.grey, hat: C.black, pack: C.wood, cuff: C.yellow, plume: C.yellow },
    guard: { coat: C.guard, legs: C.white, hat: C.black, pack: C.bay, cuff: C.red, plume: C.red, tall: true },
    footguard: { coat: C.allied, legs: C.grey, hat: C.dark, pack: C.black, cuff: C.blue, plume: C.white },
    civilian: { coat: C.wood, legs: C.woodDark, hat: C.dark, pack: C.wood, cuff: C.wood },
  };

  // ---------- the battlefield ----------
  // South (+z) is the French ridge, north (-z) is Mont-Saint-Jean. East (+x) is where the Prussians come from.
  const crest = -10;
  const smoothNoise = (x, z) => Math.sin(x * .31) * .14 + Math.sin(z * .43 + x * .17) * .12;
  function height(x, z) {
    const north = z > crest ? 3.6 * Math.exp(-((z - crest) ** 2) / 34) : 1.1 + 2.5 * Math.exp(-((z - crest) ** 2) / 13);
    const south = 2.7 * Math.exp(-((z - 15) ** 2) / 34);
    const lane = Math.abs(z - crest) < .8 ? -.75 : 0;
    return Math.max(.2, Math.round((north + south + lane + smoothNoise(x, z)) * 4) / 4);
  }
  const ground = (x, z) => height(Math.floor(x) + .5, Math.floor(z) + .5);
  function fieldColor(x, z, wet = .25) {
    const patch = hash(Math.floor((x + z * .18) / 7), Math.floor((z - x * .12) / 5));
    const base = Math.abs(z - crest) < .8 ? C.soil : patch < .32 ? C.rye : patch < .56 ? C.wheat : patch < .72 ? C.plough : C.grass;
    const road = Math.abs(x - .5 - Math.sin(z * .12) * .8) < .9;
    return shade(mix3(road ? C.cream : base, C.mudWet, wet * (road ? .45 : .3 + hash(x, z) * .5)), .9 + hash(x * 1.7, z) * .18);
  }
  function terrain(brush, { wet = .25, ...area } = {}) {
    V.terrain(brush, { x0: -34, x1: 34, z0: -26, z1: 24, heightAt: height, colorAt: (x, z) => fieldColor(x, z, wet), soil: [C.soil, C.soilDark], ...area });
  }
  const places = {
    hougoumont: [-15, 1], haieSainte: [1.8, -3.4], papelotte: [18, -4], plancenoit: [18, 17], belleAlliance: [2.6, 14], wood: [27, 8],
  };
  /** La Haye Sainte: a walled farm beside the road. */
  function farm(brush, x, y, z) {
    brush.house(x, y, z, Math.PI / 2, { w: 2.6, h: 1.2, d: 1.5, wall: C.plaster, roof: C.brick });
    brush.at(x, y, z).box(1.5, .35, 1.2, .25, .7, 3, C.plaster).box(.2, .35, 2.7, 2.6, .7, .25, C.plaster);
  }
  function landmarks(brush, { sainte = true, alliance = true, only } = {}) {
    const g = (x, z) => ground(x, z);
    const [hx, hz] = places.hougoumont;
    brush.house(hx, g(hx, hz), hz, 0, { w: 3.4, h: 1.5, d: 1.8, wall: C.brick });
    brush.house(hx - 2.3, g(hx - 2, hz + 1), hz + 1.6, Math.PI / 2, { w: 3, h: 1.1, d: 1.4, wall: C.plaster });
    brush.at(hx, g(hx, hz), hz).box(0, .4, 3.6, 6.4, .8, .3, C.brick).box(3.2, .4, 1.6, .3, .8, 4.2, C.brick).box(-3.3, .4, 1.6, .3, .8, 4.2, C.brick);
    for (let i = 0; i < 9; i++) { const x = hx - 3 + i % 4 * 2, z = hz + 5 + Math.floor(i / 4) * 1.7; brush.tree(x, g(x, z), z, .85, i); }
    if (only === "west") return;
    if (sainte) farm(brush, places.haieSainte[0], g(...places.haieSainte), places.haieSainte[1]);
    const [px, pz] = places.papelotte;
    brush.house(px, g(px, pz), pz, .3, { w: 2.4, h: 1.2, d: 1.5, wall: C.brick, roof: C.thatch });
    if (alliance) {
      const [bx, bz] = places.belleAlliance;
      brush.house(bx, g(bx, bz), bz, 0, { w: 2.2, h: 1, d: 1.3 });
    }
    const [vx, vz] = places.plancenoit;
    for (const [dx, dz, r] of [[0, 0, 0], [3, 1.6, .4], [-2.6, 2, 1.2], [1.4, 4, .2], [-3.4, -1.6, .8]])
      brush.house(vx + dx, g(vx + dx, vz + dz), vz + dz, r, { w: 1.8, h: .9, d: 1.2, roof: C.thatch });
    brush.at(vx + .6, g(vx, vz - 3), vz - 3).box(0, 1, 0, 1, 2, 1, C.stone).box(0, 2.4, 0, .8, .8, .8, C.roofDark).box(0, 3, 0, .4, .6, .4, C.roofDark);
    const [wx, wz] = places.wood;
    for (let i = 0; i < 26; i++) { const x = wx + hash(i, 1) * 6 - 1, z = wz - 9 + hash(i, 2) * 19; brush.tree(x, g(x, z), z, .9 + hash(i, 3) * .5, i); }
  }

  /** A hollow square, two ranks deep, every man facing out. */
  function* square(x, z, side = 7, gap = .48) {
    const half = (side - 1) / 2;
    for (let face = 0; face < 4; face++) for (let rank = 0; rank < 2; rank++) for (let i = 0; i < side - 1; i++) {
      const a = (i - half + .5) * gap, out = (half + .5 - rank * .85) * gap, yaw = face * Math.PI / 2;
      yield [x + Math.cos(yaw) * a + Math.sin(yaw) * out, z + Math.cos(yaw) * out - Math.sin(yaw) * a, yaw, rank];
    }
  }

  return { ...V, C, Brush, armies, crest, height, ground, terrain, fieldColor, places, landmarks, farm, square };
})();
