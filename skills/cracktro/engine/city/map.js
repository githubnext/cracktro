// Map definitions: an ASCII block grid plus a legend that pre-zones districts and places terrain, as in tile-based sims.
// One character is one city block (2 x 2 lots between roads). "H" marks the town hall, which is always block (0, 0).
"use strict";

const { fail, isObject } = require("./util.js");
const { KINDS, ZONES, DISTRICTS } = require("./catalog.js");

const TERRAIN = ["park", "water", "plaza"];
const TILES = ["hall", ...KINDS, ...TERRAIN, "open"];
const LEGEND = { H: "hall", i: "issue", p: "pull", r: "run", a: "agent", "*": "park", "~": "water", "=": "plaza", ".": "open" };
const MAX_SIDE = 64;
const maps = new WeakSet();
const keyOf = (bx, bz) => `${bx},${bz}`;

function rowsOf(grid) {
  if (typeof grid === "string") return grid.split(/\r?\n/).map(row => row.trim()).filter(Boolean);
  if (Array.isArray(grid)) return grid.map((row, i) => typeof row === "string" ? row : fail(`map.grid[${i}] must be a string`));
  return fail("map.grid must be a string or an array of strings");
}

/**
 * Validates a map definition and returns a frozen map for layout(): { zoned, terrain, extent, zones, districts, ring }.
 * zoned and terrain map "bx,bz" block keys to a district kind or a terrain type; extent is the grid's block bounds.
 */
function defineMap(input = {}) {
  if (maps.has(input)) return input;
  if (!isObject(input)) fail("map must be an object");
  const legend = { ...LEGEND };
  if (input.legend != null) {
    if (!isObject(input.legend)) fail("map.legend must be an object");
    for (const [ch, tile] of Object.entries(input.legend)) {
      if ([...ch].length !== 1) fail(`map.legend key ${JSON.stringify(ch)} must be one character`);
      if (!TILES.includes(tile)) fail(`map.legend ${JSON.stringify(ch)} is ${JSON.stringify(tile)}; expected one of ${TILES.join(", ")}`);
      legend[ch] = tile;
    }
  }
  const zoned = new Map(), terrain = new Map();
  let extent = null;
  if (input.grid != null) {
    const rows = rowsOf(input.grid).map(row => [...row]);
    if (!rows.length) fail("map.grid is empty");
    if (rows.length > MAX_SIDE || rows.some(row => row.length > MAX_SIDE)) fail(`map.grid must fit in ${MAX_SIDE} x ${MAX_SIDE} blocks`);
    const halls = [];
    rows.forEach((row, z) => row.forEach((ch, x) => {
      const tile = legend[ch];
      if (!tile) fail(`map.grid row ${z + 1} column ${x + 1} has unknown tile ${JSON.stringify(ch)}`);
      if (tile === "hall") halls.push([x, z]);
    }));
    if (halls.length !== 1) fail("map.grid needs exactly one town hall cell (H)");
    const [hx, hz] = halls[0];
    extent = { minBx: -hx, maxBx: Math.max(...rows.map(r => r.length)) - 1 - hx, minBz: -hz, maxBz: rows.length - 1 - hz };
    rows.forEach((row, z) => row.forEach((ch, x) => {
      const tile = legend[ch], key = keyOf(x - hx, z - hz);
      if (KINDS.includes(tile)) zoned.set(key, tile);
      else if (TERRAIN.includes(tile)) terrain.set(key, tile);
    }));
  }
  const zones = { ...ZONES };
  if (input.zones != null) {
    if (!isObject(input.zones)) fail("map.zones must be an object");
    for (const [kind, dir] of Object.entries(input.zones)) {
      if (!KINDS.includes(kind)) fail(`map.zones has unknown district ${kind}; expected one of ${KINDS.join(", ")}`);
      if (!Array.isArray(dir) || dir.length !== 2 || !dir.every(Number.isFinite) || (dir[0] === 0 && dir[1] === 0)) fail(`map.zones.${kind} must be a non-zero [dx, dz] direction`);
      zones[kind] = [dir[0], dir[1]];
    }
  }
  const districts = { ...DISTRICTS };
  if (input.districts != null) {
    if (!isObject(input.districts)) fail("map.districts must be an object");
    for (const [kind, name] of Object.entries(input.districts)) {
      if (!KINDS.includes(kind)) fail(`map.districts has unknown district ${kind}; expected one of ${KINDS.join(", ")}`);
      if (typeof name !== "string") fail(`map.districts.${kind} must be text`);
      districts[kind] = name.replace(/\s+/g, " ").trim().slice(0, 40);
    }
  }
  const ring = input.ring ?? 1;
  if (!Number.isInteger(ring) || ring < 0 || ring > 4) fail("map.ring must be an integer from 0 to 4");
  const map = Object.freeze({ zoned, terrain, extent, zones: Object.freeze(zones), districts: Object.freeze(districts), ring });
  maps.add(map);
  return map;
}

const DEFAULT_MAP = defineMap({});

module.exports = { defineMap, DEFAULT_MAP, TERRAIN, LEGEND };
