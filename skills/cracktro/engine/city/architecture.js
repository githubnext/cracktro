"use strict";

const { hash } = require("./util.js");

const ARCHITECTURES = [
  { id: "house", label: "Gabled house", group: "basic", height: 0.65 },
  { id: "high-rise", label: "Setback high-rise", group: "basic", height: 1.3 },
  { id: "stadium", label: "Stadium", group: "basic", height: 0.55 },
  { id: "warehouse", label: "Warehouse", group: "basic", height: 0.6 },
  { id: "apartment", label: "Apartment block", group: "basic", height: 0.85 },
  { id: "eiffel", label: "Eiffel Tower", group: "landmark", height: 1.4 },
  { id: "big-ben", label: "Big Ben", group: "landmark", height: 1.15 },
  { id: "taj-mahal", label: "Taj Mahal", group: "landmark", height: 0.85 },
  { id: "colosseum", label: "Colosseum", group: "landmark", height: 0.65 },
  { id: "opera-house", label: "Sydney Opera House", group: "landmark", height: 0.7 },
  { id: "giza", label: "Great Pyramid of Giza", group: "landmark", height: 0.8 },
  { id: "pisa", label: "Leaning Tower of Pisa", group: "landmark", height: 1.05 },
  { id: "brandenburg", label: "Brandenburg Gate", group: "landmark", height: 0.8 },
  { id: "space-needle", label: "Space Needle", group: "landmark", height: 1.25 },
  { id: "burj-khalifa", label: "Burj Khalifa", group: "landmark", height: 1.5 },
  { id: "atomium", label: "Atomium", group: "landmark", height: 1.14 },
  { id: "seattle-central-library", label: "Seattle Central Library", group: "landmark", height: 0.9 },
];

// Identity, not state or array position, chooses the design: reviews and merges never replace a building.
const architectureOf = e => ARCHITECTURES[Math.floor(hash(e.id) * 4294967296) % ARCHITECTURES.length];
const constructionHeight = e => architectureOf(e).height + Math.min(0.35, Math.log2(1 + e.size / 60) * 0.08);

module.exports = { ARCHITECTURES, architectureOf, constructionHeight };
