// Building kinds as data-driven "prefabs": each kind registers a static mesh builder (STRUCTURES) and an optional
// per-frame animation (EFFECTS). The viewer looks a kind up here, so new building types plug in without touching it.
"use strict";

const { hash } = require("../util.js");
const { ENGINES, TRIGGERS, OUTPUTS } = require("../catalog.js");
const { DEFAULT_WORKFLOW } = require("../workflow.js");
const { towerHeight } = require("../layout.js");
const { box, flat, quad, gable, pyramid, edges } = require("./mesh.js");
const { mix } = require("./style.js");
const { ATLAS_SLOTS, signOf } = require("./atlas.js");

// Output docks share the east edge: dock i of n spans this z range.
const dockSpan = (i, n, z) => { const w = 0.8 / Math.max(n, 1); return [z - 0.4 + i * w + 0.015, z - 0.4 + (i + 1) * w - 0.015]; };

// Geometry born before the viewer started (or under reduced motion) skips the grow-in animation.
const ALWAYS = -1000;

// (ctx, entity, lot, bornAt): ctx is { T: theme, solid, lines, c: colour(rgb, alpha, glow), stateColor }.
const STRUCTURES = {
  hall(ctx, e, lot, t0) {
    const { T, solid: g, lines, c, stateColor } = ctx, x = lot.x, z = lot.z;
    const status = stateColor(e);
    box(g, x - 0.95, 0, z - 0.95, x + 0.95, 0.06, z + 0.95, c(mix(T.road, T.fg, 0.08)), t0);
    box(g, x - 0.7, 0.06, z - 0.5, x + 0.7, 0.18, z + 0.5, c(T.roof), t0);
    for (let i = 0; i < 6; i++) { const px = x - 0.6 + i * 0.24; box(g, px - 0.05, 0.18, z + 0.32, px + 0.05, 0.72, z + 0.42, c(mix(T.building, T.fg, 0.25)), t0); }
    box(g, x - 0.62, 0.18, z - 0.42, x + 0.62, 0.72, z + 0.3, c(T.building), t0, c(T.roof));
    gable(g, x - 0.72, z - 0.5, x + 0.72, z + 0.5, 0.72, 0.98, c(T.roof), t0);
    box(g, x - 0.18, 0.72, z - 0.18, x + 0.18, 1.08, z + 0.18, c(T.building), t0, c(T.roof));
    pyramid(g, x, z, 0.2, 1.08, 1.25, c(status, 1, 0.5), t0);
    box(g, x + 0.8, 0.06, z + 0.8, x + 0.83, 1.15, z + 0.83, c(mix(T.fg, T.bg, 0.4)), t0);
  },
  issue(ctx, e, lot, t0) {
    const { T, solid: g, lines, c, stateColor } = ctx, x = lot.x, z = lot.z;
    const open = e.state === "open", wall = open ? T.building : mix(T.building, T.bg, 0.35);
    box(g, x - 0.32, 0, z - 0.28, x + 0.32, 0.36, z + 0.28, c(wall), t0);
    gable(g, x - 0.36, z - 0.32, x + 0.36, z + 0.32, 0.36, 0.62, c(open ? T.roof : mix(T.roof, T.bg, 0.4)), t0);
    const win = open ? c(T.run, 1, 1) : c(mix(wall, T.bg, 0.5));
    for (const sx of [-0.16, 0.12]) {
      box(g, x + sx, 0.12, z + 0.281, x + sx + 0.08, 0.24, z + 0.29, win, t0);
      box(g, x + sx, 0.12, z - 0.29, x + sx + 0.08, 0.24, z - 0.281, win, t0);
    }
    for (const sz of [-0.14, 0.06]) {
      box(g, x + 0.321, 0.12, z + sz, x + 0.33, 0.24, z + sz + 0.08, win, t0);
      box(g, x - 0.33, 0.12, z + sz, x - 0.321, 0.24, z + sz + 0.08, win, t0);
    }
    box(g, x - 0.05, 0, z + 0.28, x + 0.05, 0.16, z + 0.3, c(mix(T.roof, T.bg, 0.3)), t0);
  },
  pull(ctx, e, lot, t0) {
    const { T, solid: g, lines, c, stateColor } = ctx, x = lot.x, z = lot.z;
    const full = towerHeight(e.size), r = 0.36, wall = T.building;
    if (e.state === "closed") {
      for (let i = 0; i < 5; i++) {
        const a = hash(`${e.id}${i}`), b = hash(`${e.id}${i}b`), s = 0.08 + a * 0.08;
        box(g, x - 0.3 + a * 0.5, 0, z - 0.3 + b * 0.5, x - 0.3 + a * 0.5 + s, 0.06 + b * 0.16, z - 0.3 + b * 0.5 + s, c(mix(T.idle, T.bg, 0.3)), t0);
      }
      return;
    }
    box(g, x - 0.42, 0, z - 0.42, x + 0.42, 0.05, z + 0.42, c(mix(T.road, T.fg, 0.06)), t0);
    if (e.state === "draft") {
      box(g, x - r, 0.05, z - r, x + r, 0.22, z + r, c(wall), t0);
      edges(lines, x - r, 0.22, z - r, x + r, full, z + r, c(mix(T.line, T.fg, 0.35)), t0);
      return;
    }
    const built = e.state === "open" ? Math.max(0.5, full * 0.62) : full;
    const roof = e.state === "merged" ? c(T.done, 1, 0.25) : c(T.roof);
    box(g, x - r, 0.05, z - r, x + r, built, z + r, c(wall), t0, roof);
    // Window bands: lit on merged towers, dim on construction sites.
    const band = e.state === "merged" ? c(mix(T.done, T.fg, 0.4), 1, 0.85) : c(mix(wall, T.bg, 0.45));
    for (let y = 0.22; y < built - 0.12; y += 0.22) {
      box(g, x - r + 0.05, y, z + r, x + r - 0.05, y + 0.07, z + r + 0.008, band, t0);
      box(g, x - r + 0.05, y, z - r - 0.008, x + r - 0.05, y + 0.07, z - r, band, t0);
      box(g, x + r, y, z - r + 0.05, x + r + 0.008, y + 0.07, z + r - 0.05, band, t0);
      box(g, x - r - 0.008, y, z - r + 0.05, x - r, y + 0.07, z + r - 0.05, band, t0);
    }
    if (e.state === "open") {
      edges(lines, x - r, built, z - r, x + r, full, z + r, c(mix(T.line, T.fg, 0.35)), t0);
      box(g, x + r - 0.06, built, z + r - 0.06, x + r, full + 0.45, z + r, c(T.run), t0);
    }
  },
  run(ctx, e, lot, t0) {
    const { T, solid: g, lines, c, stateColor } = ctx, x = lot.x, z = lot.z;
    const wall = e.state === "cancelled" ? mix(T.building, T.bg, 0.35) : T.building;
    box(g, x - 0.4, 0, z - 0.34, x + 0.24, 0.32, z + 0.34, c(wall), t0, c(T.roof));
    for (let i = 0; i < 3; i++) {
      const z0 = z - 0.34 + i * 0.227;
      gable(g, x - 0.4, z0, x + 0.24, z0 + 0.227, 0.32, 0.46, c(mix(T.roof, T.fg, 0.08)), t0);
    }
    box(g, x + 0.24, 0, z - 0.3, x + 0.4, 0.24, z - 0.05, c(mix(wall, T.bg, 0.15)), t0);
    box(g, x + 0.26, 0, z + 0.08, x + 0.38, 1.0, z + 0.2, c(mix(T.roof, T.bg, 0.2)), t0);
    box(g, x + 0.25, 0.9, z + 0.07, x + 0.39, 0.94, z + 0.21, c(stateColor(e), 1, 0.6), t0);
    const door = e.state === "running" ? c(T.run, 1, 1) : c(mix(wall, T.bg, 0.5));
    box(g, x - 0.2, 0, z + 0.34, x + 0.04, 0.2, z + 0.35, door, t0);
  },
  // An agent factory shows its workflow: the trigger intake on the west side (WHEN), one rooftop unit per tool (DO)
  // and one loading dock per safe output on the east side (THEN).
  agent(ctx, e, lot, t0) {
    const { T, solid: g, lines, c, stateColor } = ctx, x = lot.x, z = lot.z, wf = e.workflow || DEFAULT_WORKFLOW;
    const wall = e.state === "idle" ? mix(T.building, T.bg, 0.2) : T.building, tone = TRIGGERS[wf.on][2];
    box(g, x - 0.42, 0, z - 0.42, x + 0.42, 0.06, z + 0.42, c(mix(T.road, T.fg, 0.08)), t0);
    box(g, x - 0.22, 0.06, z - 0.3, x + 0.22, 0.42, z + 0.3, c(wall), t0, c(T.roof));
    box(g, x - 0.221, 0.3, z - 0.301, x + 0.221, 0.35, z + 0.301, c(T.agent, 1, e.state === "running" ? 0.9 : 0.35), t0);
    // Conveyor from the intake through the hall to the docks.
    box(g, x - 0.4, 0.06, z - 0.05, x + 0.4, 0.09, z + 0.05, c(mix(T.road, T.fg, 0.25)), t0);
    const intake = c(mix(T[tone], wall, 0.35)), glow = c(T[tone], 1, 0.6);
    if (wf.on === "schedule") {
      box(g, x - 0.38, 0.06, z - 0.1, x - 0.24, 0.86, z + 0.1, intake, t0, c(T.roof));
      box(g, x - 0.381, 0.62, z - 0.07, x - 0.379, 0.78, z + 0.07, glow, t0);
      pyramid(g, x - 0.31, z, 0.09, 0.86, 1.0, c(T.roof), t0);
    } else if (wf.on === "workflow_dispatch") {
      box(g, x - 0.4, 0.06, z - 0.14, x - 0.24, 0.2, z + 0.14, intake, t0);
      box(g, x - 0.36, 0.2, z - 0.08, x - 0.28, 0.27, z + 0.08, glow, t0);
    } else if (wf.on === "issue_comment") {
      box(g, x - 0.38, 0.06, z - 0.12, x - 0.24, 0.3, z + 0.12, intake, t0, c(T.roof));
      box(g, x - 0.32, 0.3, z - 0.012, x - 0.3, 0.72, z + 0.012, c(mix(T.fg, T.bg, 0.3)), t0);
      box(g, x - 0.35, 0.68, z - 0.04, x - 0.27, 0.75, z + 0.04, glow, t0);
    } else {
      // A hopper: issues, pull requests and pushes are loaded in from the street.
      box(g, x - 0.38, 0.06, z - 0.1, x - 0.24, 0.36, z + 0.1, intake, t0);
      box(g, x - 0.42, 0.36, z - 0.16, x - 0.2, 0.46, z + 0.16, glow, t0);
    }
    wf.tools.forEach((tool, i) => {
      const n = wf.tools.length, px = x - 0.16 + (n === 1 ? 0.16 : (0.32 * i) / (n - 1)), h = 0.1 + 0.04 * (i % 2);
      box(g, px - 0.045, 0.42, z - 0.12, px + 0.045, 0.42 + h, z - 0.02, c(mix(T.roof, T.fg, 0.15)), t0, c(T.roof));
      box(g, px - 0.012, 0.42 + h, z - 0.08, px + 0.012, 0.42 + h + 0.12, z - 0.056, c(mix(T.fg, T.bg, 0.35)), t0);
    });
    wf.outputs.forEach((out, i) => {
      const [sz0, sz1] = dockSpan(i, wf.outputs.length, z);
      box(g, x + 0.22, 0.06, sz0, x + 0.42, 0.14, sz1, c(mix(T.road, T.fg, 0.18)), t0);
      box(g, x + 0.3, 0.14, (sz0 + sz1) / 2 - 0.04, x + 0.38, 0.22, (sz0 + sz1) / 2 + 0.04, c(mix(T[OUTPUTS[out][2]], wall, 0.25), 1, 0.3), t0);
    });
    box(g, x - 0.015, 0.42, z + 0.1, x + 0.015, 0.95, z + 0.13, c(mix(T.fg, T.bg, 0.3)), t0);
  },
};

// (ctx, entity, lot, bornAt), every frame: ctx adds { alpha, sprite(cell, x, y, z, size, bornAt), basis, time, still, pulse }.
const EFFECTS = {
  hall(ctx, e, lot, t0) {
    const { T, solid, alpha, c, stateColor, sprite, basis: b, time, still, pulse } = ctx, x = lot.x, z = lot.z, seed = hash(e.id);
    const wave = still ? 0 : Math.sin(time * 3) * 0.03;
    quad(solid, [x + 0.83, 1.15, z + 0.815], [x + 0.83 + 0.34, 1.12 + wave, z + 0.815], [x + 0.83 + 0.34, 0.94 + wave, z + 0.815], [x + 0.83, 0.97, z + 0.815], c(stateColor(e), 1, 0.8), t0);
    if (e.state === "running") flat(alpha, x - 1.1, z - 1.1, x + 1.1, z + 1.1, 0.03, c(T.run, 0.12 * pulse, 1), ALWAYS);
  },
  pull(ctx, e, lot, t0) {
    const { T, solid, alpha, c, stateColor, sprite, basis: b, time, still, pulse } = ctx, x = lot.x, z = lot.z, seed = hash(e.id);
    if (e.state === "closed") return;
    const top = e.state === "draft" ? towerHeight(e.size) : e.state === "open" ? Math.max(0.5, towerHeight(e.size) * 0.62) : towerHeight(e.size);
    if (e.checks) {
      const glow = e.checks === "running" ? pulse : 0.8;
      box(solid, x - 0.06, top, z - 0.06, x + 0.06, top + 0.12, z + 0.06, c(stateColor(e), 1, glow), t0);
      if (e.checks === "failure" || e.checks === "running") box(alpha, x - 0.12, top - 0.02, z - 0.12, x + 0.12, top + 0.18, z + 0.12, c(stateColor(e), 0.22 * glow, 1), t0);
    }
    if (e.state === "open") {
      // A tower crane on the corner mast; the jib swings while the pull request is open.
      const full = towerHeight(e.size), mastX = x + 0.33, mastZ = z + 0.33, y = full + 0.45;
      const a = (still ? 0 : time * 0.5) + seed * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.025, pz = dx * 0.025;
      const jib = [[mastX - dx * 0.25 + px, mastZ - dz * 0.25 + pz], [mastX + dx * 0.75 + px, mastZ + dz * 0.75 + pz], [mastX + dx * 0.75 - px, mastZ + dz * 0.75 - pz], [mastX - dx * 0.25 - px, mastZ - dz * 0.25 - pz]];
      const crane = c(T.run, 1, 0.2), cc = [mastX, y + 0.03, mastZ];
      quad(solid, ...jib.map(([u, w]) => [u, y + 0.06, w]), crane, t0, cc);
      quad(solid, ...jib.map(([u, w]) => [u, y, w]), crane, t0, cc);
      box(solid, mastX - dx * 0.25 - 0.05, y - 0.06, mastZ - dz * 0.25 - 0.05, mastX - dx * 0.25 + 0.05, y, mastZ - dz * 0.25 + 0.05, c(mix(T.roof, T.bg, 0.2)), t0);
      const hookD = 0.35 + (still ? 0.2 : 0.2 * Math.sin(time * 0.9 + seed * 9)), hx = mastX + dx * hookD, hz = mastZ + dz * hookD;
      box(solid, hx - 0.006, top + 0.25, hz - 0.006, hx + 0.006, y, hz + 0.006, c(mix(T.fg, T.bg, 0.4)), t0);
      box(solid, hx - 0.045, top + 0.18, hz - 0.045, hx + 0.045, top + 0.26, hz + 0.045, c(T.building), t0);
    }
  },
  run(ctx, e, lot, t0) {
    const { T, solid, alpha, c, stateColor, sprite, basis: b, time, still, pulse } = ctx, x = lot.x, z = lot.z, seed = hash(e.id);
    if (e.state === "running") {
      for (let i = 0; i < (still ? 2 : 5); i++) {
        const p = still ? i / 2 + 0.2 : (time * 0.45 + i / 5 + seed) % 1, s = 0.06 + p * 0.12, sx = x + 0.32 + p * 0.25, sz = z + 0.14 - p * 0.12, y = 1.0 + p * 0.9;
        box(alpha, sx - s, y - s, sz - s, sx + s, y + s, sz + s, c(mix(T.fg, T.bg, 0.25), 0.45 * (1 - p), 0.3), t0);
      }
      box(alpha, x + 0.2, 0.88, z + 0.02, x + 0.44, 1.06, z + 0.26, c(T.run, 0.25 * pulse, 1), t0);
    }
    if (e.state === "failure") box(alpha, x + 0.2, 0.86, z + 0.01, x + 0.44, 1.1, z + 0.27, c(T.fail, 0.3, 1), t0);
  },
  agent(ctx, e, lot, t0) {
    const { T, solid, alpha, c, stateColor, sprite, basis: b, time, still, pulse } = ctx, x = lot.x, z = lot.z, seed = hash(e.id);
    const wf = e.workflow || DEFAULT_WORKFLOW, running = e.state === "running";
    box(solid, x - 0.035, 0.95, z + 0.08, x + 0.035, 1.0, z + 0.15, c(stateColor(e), 1, 0.9), t0);
    if (running && !still) {
      // Work items ride the conveyor from the intake to the docks while the workflow runs.
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.35 + i / 3 + seed) % 1, px = x - 0.36 + p * 0.72;
        box(solid, px - 0.035, 0.09, z - 0.035, px + 0.035, 0.16, z + 0.035, c(T.agent, 1, 0.7), t0);
      }
      const p = (time * 0.6 + seed) % 1, r = 0.35 + p * 0.5;
      for (const [x0, z0, x1, z1] of [[x - r, z - r, x + r, z - r + 0.04], [x - r, z + r - 0.04, x + r, z + r], [x - r, z - r, x - r + 0.04, z + r], [x + r - 0.04, z - r, x + r, z + r]]) flat(alpha, x0, z0, x1, z1, 0.03, c(T.agent, 0.5 * (1 - p), 1), ALWAYS);
    }
    wf.tools.forEach((tool, i) => {
      const n = wf.tools.length, px = x - 0.16 + (n === 1 ? 0.16 : (0.32 * i) / (n - 1)), h = 0.1 + 0.04 * (i % 2);
      const on = running ? (still ? 1 : 0.4 + 0.6 * Math.max(0, Math.sin(time * 5 + i * 1.7))) : 0.15;
      box(solid, px - 0.02, 0.54 + h, z - 0.088, px + 0.02, 0.58 + h, z - 0.048, c(running ? T.run : T.idle, 1, on), t0);
    });
    const bob = still ? 0 : Math.sin(time * 2 + seed * 6) * 0.04;
    sprite(2 + ENGINES.indexOf(e.engine), x, 1.32 + bob, z, 0.2, t0);
    // The engine mark carries the factory's identity; a small Octicon badge beside it carries its status.
    sprite(ATLAS_SLOTS.indexOf(signOf(e)), x + b.right[0] * 0.2, 1.2 + bob, z + b.right[2] * 0.2, 0.1, t0);
    // WHEN and THEN badges: the trigger over its intake, each safe output over its dock.
    const top = { schedule: 1.1, issue_comment: 0.9, workflow_dispatch: 0.42 }[wf.on] ?? 0.62;
    sprite(ATLAS_SLOTS.indexOf(`on:${wf.on}`), x - 0.31, top, z, 0.11, t0);
    wf.outputs.forEach((out, i) => {
      const [sz0, sz1] = dockSpan(i, wf.outputs.length, z);
      sprite(ATLAS_SLOTS.indexOf(`out:${out}`), x + 0.34, 0.36, (sz0 + sz1) / 2, 0.08, t0);
    });
  },
};

module.exports = { STRUCTURES, EFFECTS, ALWAYS };
