"use strict";

const { hash } = require("./util.js");

const ARCHITECTURES = [
  { id: "house", label: "Gabled house", height: 0.65 },
  { id: "high-rise", label: "Setback high-rise", height: 1.3 },
  { id: "stadium", label: "Stadium", height: 0.55 },
  { id: "pyramid", label: "Step pyramid", height: 0.8 },
  { id: "pagoda", label: "Pagoda", height: 1.0 },
  { id: "clock", label: "Clock tower", height: 1.15 },
  { id: "arch", label: "Triumphal arch", height: 0.8 },
];

// Identity, not state or array position, chooses the design: reviews and merges never replace a building.
const architectureOf = e => ARCHITECTURES[Math.floor(hash(e.id) * 4294967296) % ARCHITECTURES.length];
const constructionHeight = e => architectureOf(e).height + Math.min(0.35, Math.log2(1 + e.size / 60) * 0.08);

module.exports = { ARCHITECTURES, architectureOf, constructionHeight };
