// Scenes that more than one slide stages. The same soldiers stand in the same places every time the hill returns.
window.WaterlooScenes = (() => {
  "use strict";
  const V = window.WaterlooVoxel;
  const { C, ground, block, hash } = V;

  const FRONT = { p: [1.1, 6.3, 25], t: [.5, 3.1, -6], f: 30 };
  const allies = [];
  // Behind the crest: eighteen battalion blocks nobody on the French ridge can see.
  for (const [row, z] of [[0, -14.2], [1, -17.4], [2, -20.6]]) for (let i = 0; i < 9; i++)
    for (const [x, pz, r, c] of block(-19 + i * 4.7 + row * .8, z, 7, 3, .46, .5, 0)) allies.push([x, pz, i, row, r, c]);
  const pickets = Array.from({ length: 30 }, (_, i) => [-21 + i * 1.45 + hash(i, 8) * .4, -8.4]);
  const guns = [-14, -6.5, 5.5, 13];

  function emperor(brush, x = 3.7, z = 15.5, scale = 2.1) {
    brush.shadow(x + .2, ground(x, z), z, .9, .9);
    brush.emperor(x, ground(x, z), z, Math.PI, scale);
  }
  function visibleLine(brush, from = -99, to = 99) {
    for (const [x, z] of pickets) if (x >= from && x < to) brush.soldier(x, ground(x, z), z, 0, { army: "allied", scale: .82, lod: 1 });
    for (const x of guns) if (x >= from && x < to) brush.cannon(x, ground(x, -8), -7.7, 0, { scale: .9 });
  }
  return { FRONT, allies, pickets, guns, emperor, visibleLine };
})();
