/// <reference path="./runtime.d.ts" />
// Illustrative fixed-step motion with frictionless, equal-mass circles. See simulator.md.
// A CracktroSim model in a worker; the same core is usable directly in Node or a classic script.
(() => {
  "use strict";

  /** @type {typeof globalThis & { importScripts?: Function, CracktroSim?: CracktroDeck.Sim.API, CracktroPhysics2D?: CracktroDeck.Physics2D.API }} */
  const root = globalThis;
  const sim = typeof root.document === "undefined" && typeof root.importScripts === "function" && root.CracktroSim;

  // Generated from sim/Physics2D.lean; see simulator.md.
  const dt = (1 / 60);
  /** @param {number} p @param {number} v @param {number} a @param {number} t */
  const position = (p, v, a, t) => (p + ((v + ((a * t) / 2)) * t));
  /** @param {number} v @param {number} a @param {number} t */
  const velocity = (v, a, t) => (v + (a * t));
  /** @param {number} height @param {number} y @param {number} radius */
  const clearance = (height, y, radius) => ((height - y) - radius);
  /** @param {number} v @param {number} e */
  const rebound = (v, e) => ((-v) * e);
  /** @param {number} vx @param {number} vy @param {number} nx @param {number} ny */
  const closing = (vx, vy, nx, ny) => ((vx * nx) + (vy * ny));
  /** @param {number} speed @param {number} e @param {number} share */
  const impulse = (speed, e, share) => ((Math.max(0, speed) * (1 + e)) * share);
  /** @param {number} reach @param {number} distance @param {number} share */
  const correction = (reach, distance, share) => ((reach - distance) * share);
  /** @param {number} value @param {number} normal @param {number} change */
  const shift = (value, normal, change) => (value - (normal * change));
  /** @param {number} a @param {number} b @param {number} ratio */
  const rope = (a, b, ratio) => (a + (ratio * b));
  /** @param {number} value @param {number} target @param {number} freeA @param {number} freeB @param {number} ratio */
  const project = (value, target, freeA, freeB, ratio) => ((value - target) / (freeA + ((ratio * ratio) * freeB)));
  const laws = {
    dt: { lean: "Physics2D.dt", math: "dt = 1 / 60" },
    position: { lean: "Physics2D.position", math: "position = p + ((v + ((a * t) / 2)) * t)" },
    velocity: { lean: "Physics2D.velocity", math: "velocity = v + (a * t)" },
    clearance: { lean: "Physics2D.clearance", math: "clearance = (height - y) - radius" },
    rebound: { lean: "Physics2D.rebound", math: "rebound = (-v) * e" },
    closing: { lean: "Physics2D.closing", math: "closing = (vx * nx) + (vy * ny)" },
    impulse: { lean: "Physics2D.impulse", math: "impulse = (max(0, speed) * (1 + e)) * share" },
    correction: { lean: "Physics2D.correction", math: "correction = (reach - distance) * share" },
    shift: { lean: "Physics2D.shift", math: "shift = value - (normal * change)" },
    rope: { lean: "Physics2D.rope", math: "rope = a + (ratio * b)" },
    project: { lean: "Physics2D.project", math: "project = (value - target) / (freeA + ((ratio * ratio) * freeB))" },
  };

  /** @param {string} message @returns {never} */
  function invalid(message) {
    if (sim) throw new sim.SimError(sim.Code.INVALID_ARGUMENT, message);
    throw new RangeError(message);
  }

  /** @param {CracktroDeck.Physics2D.Body} body @param {CracktroDeck.Physics2D.Anchor} anchor */
  function leg(body, anchor) {
    const x = body.x - anchor.x, y = body.y - anchor.y;
    const distance = Math.hypot(x, y);
    return distance ? { x: x / distance, y: y / distance, distance } : { x: 0, y: 1, distance };
  }

  /** @param {CracktroDeck.Physics2D.Config} config @returns {CracktroDeck.Physics2D.World} */
  function createWorld({ bodies = [], joints = [], pulleys = [], width, height, gravityX = 0, gravityY = 0, restitution = 1 }) {
    if (!Array.isArray(bodies)) invalid("bodies must be an array");
    if (!Array.isArray(joints) || !Array.isArray(pulleys)) invalid("joints and pulleys must be arrays");
    for (const size of [width, height]) {
      if (size !== undefined && !(Number.isFinite(size) && size > 0)) invalid("width and height must be finite and positive");
    }
    if (!Number.isFinite(gravityX) || !Number.isFinite(gravityY)) invalid("gravity must be finite");
    if (!Number.isFinite(restitution) || restitution < 0 || restitution > 1) invalid("restitution must be in [0, 1]");
    const maxRadius = Math.min(width ?? Infinity, height ?? Infinity) / 2;
    const copies = bodies.map(({ x = 0, y = 0, vx = 0, vy = 0, ax = 0, ay = 0, radius = 0, kinematic = false }, i) => {
      if (![x, y, vx, vy, ax, ay, radius].every(Number.isFinite)) invalid(`bodies[${i}]: expected finite numbers`);
      if (typeof kinematic !== "boolean") invalid(`bodies[${i}]: kinematic must be a boolean`);
      if (radius < 0 || (!kinematic && radius >= maxRadius))
        invalid(`bodies[${i}]: radius must be non-negative and fit within the bounds`);
      return { x, y, vx, vy, ax, ay, radius, kinematic };
    });
    /** @param {CracktroDeck.Physics2D.Joint} link @param {string} path */
    function endpoints(link, path) {
      if (!link || !Number.isInteger(link.a) || !Number.isInteger(link.b) ||
          !copies[link.a] || !copies[link.b] || link.a === link.b) invalid(`${path}: expected two distinct body indices`);
      const a = copies[link.a], b = copies[link.b];
      if (a.kinematic && b.kinematic) invalid(`${path}: at least one body must be free`);
      return { a, b };
    }
    /** @param {number} length @param {string} path */
    function checkLength(length, path) {
      if (!Number.isFinite(length) || length <= 0) invalid(`${path}: length must be finite and positive`);
      return length;
    }
    const rods = joints.map((joint, i) => {
      const path = `joints[${i}]`;
      const { a, b } = endpoints(joint, path);
      const { length = leg(a, b).distance } = joint;
      return { a: joint.a, b: joint.b, length: checkLength(length, path) };
    });
    const ropes = pulleys.map((pulley, i) => {
      const path = `pulleys[${i}]`;
      const { a, b } = endpoints(pulley, path);
      const { anchorA, anchorB, ratio = 1 } = pulley;
      for (const anchor of [anchorA, anchorB]) {
        if (!Number.isFinite(anchor?.x) || !Number.isFinite(anchor?.y)) invalid(`${path}: expected finite anchor coordinates`);
      }
      if (!(ratio > 0) || !Number.isFinite(ratio) || !Number.isFinite(ratio * ratio) || ratio * ratio === 0)
        invalid(`${path}: ratio and its square must be finite and positive`);
      const { length = rope(leg(a, anchorA).distance, leg(b, anchorB).distance, ratio) } = pulley;
      return {
        a: pulley.a, b: pulley.b, anchorA: { x: anchorA.x, y: anchorA.y }, anchorB: { x: anchorB.x, y: anchorB.y },
        ratio, length: checkLength(length, path),
      };
    });
    return { bodies: copies, joints: rods, pulleys: ropes, width, height, gravityX, gravityY, restitution };
  }

  /** @param {CracktroDeck.Physics2D.Body} body @param {number} nx @param {number} ny @param {number} move @param {number} push */
  function adjust(body, nx, ny, move, push) {
    if (body.kinematic) return;
    body.x = shift(body.x, nx, move); body.y = shift(body.y, ny, move);
    body.vx = shift(body.vx, nx, push); body.vy = shift(body.vy, ny, push);
  }

  /**
   * @param {CracktroDeck.Physics2D.Body[]} bodies
   * @param {Required<CracktroDeck.Physics2D.Joint> | Required<CracktroDeck.Physics2D.Pulley>} link
   */
  function constrain(bodies, link) {
    const a = bodies[link.a], b = bodies[link.b];
    // A rod has opposite gradients. A pulley measures both legs outward from fixed guides.
    const pulley = "anchorA" in link ? link : null;
    const ratio = pulley ? pulley.ratio : 1;
    const u = leg(a, pulley ? pulley.anchorA : b);
    const v = pulley ? leg(b, pulley.anchorB) : { x: -u.x, y: -u.y, distance: 0 };
    const freeA = a.kinematic ? 0 : 1, freeB = b.kinematic ? 0 : 1;
    const distance = rope(u.distance, v.distance, ratio);
    const speed = rope(closing(a.vx, a.vy, u.x, u.y), closing(b.vx, b.vy, v.x, v.y), ratio);
    const move = project(distance, link.length, freeA, freeB, ratio);
    const push = project(speed, 0, freeA, freeB, ratio);
    // A leg cannot have negative length. Stop a load at its guide instead of
    // projecting it through the guide if the other end takes all the rope.
    if (pulley && !a.kinematic && move >= u.distance) {
      Object.assign(a, pulley.anchorA, { vx: 0, vy: 0 });
      adjust(b, v.x, v.y, v.distance - link.length / ratio, closing(b.vx, b.vy, v.x, v.y));
      return;
    }
    if (pulley && !b.kinematic && ratio * move >= v.distance) {
      Object.assign(b, pulley.anchorB, { vx: 0, vy: 0 });
      adjust(a, u.x, u.y, u.distance - link.length, closing(a.vx, a.vy, u.x, u.y));
      return;
    }
    adjust(a, u.x, u.y, move, push);
    adjust(b, v.x, v.y, ratio * move, ratio * push);
  }

  /** @param {CracktroDeck.Physics2D.Body} a @param {CracktroDeck.Physics2D.Body} b @param {number} restitution */
  function collide(a, b, restitution) {
    if (!b.radius || (a.kinematic && b.kinematic)) return;
    const dx = b.x - a.x, dy = b.y - a.y, reach = a.radius + b.radius;
    if (Math.abs(dx) > reach || Math.abs(dy) > reach) return;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) return;
    // Coincident centers have no normal. Use the approach direction, then a stable axis at rest.
    const vx = a.vx - b.vx, vy = a.vy - b.vy;
    const speed = distance ? 0 : Math.hypot(vx, vy);
    const nx = distance ? dx / distance : speed ? vx / speed : 1;
    const ny = distance ? dy / distance : speed ? vy / speed : 0;
    const share = a.kinematic || b.kinematic ? 1 : 0.5;
    const overlap = correction(reach, distance, share);
    const push = impulse(closing(vx, vy, nx, ny), restitution, share);
    adjust(a, nx, ny, overlap, push);
    adjust(b, -nx, -ny, overlap, push);
  }

  /**
   * @param {CracktroDeck.Physics2D.Body} b @param {"x" | "y"} axis @param {"vx" | "vy"} velocity
   * @param {number} size @param {number} restitution
   */
  function confine(b, axis, velocity, size, restitution) {
    const low = b.radius, high = size - b.radius;
    if ((b[axis] <= low && b[velocity] < 0) || (b[axis] >= high && b[velocity] > 0))
      b[velocity] = restitution === 0 ? 0 : rebound(b[velocity], restitution);
    b[axis] = Math.max(low, Math.min(b[axis], high));
  }

  /** @param {CracktroDeck.Physics2D.World} world */
  function step({ bodies, joints = [], pulleys = [], gravityX, gravityY, width, height, restitution }) {
    for (const b of bodies) {
      const ax = b.ax + (b.kinematic ? 0 : gravityX), ay = b.ay + (b.kinematic ? 0 : gravityY);
      b.x = position(b.x, b.vx, ax, dt);
      b.y = position(b.y, b.vy, ay, dt);
      b.vx = velocity(b.vx, ax, dt);
      b.vy = velocity(b.vy, ay, dt);
    }
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (b.radius) {
        for (let j = i + 1; j < bodies.length; j++) collide(b, bodies[j], restitution);
      }
    }
    // A later link can disturb an earlier one in a chain. Keep the work per tick bounded.
    const passes = joints.length || pulleys.length ? 8 : 1;
    for (let pass = 0; pass < passes; pass++) {
      for (const joint of joints) constrain(bodies, joint);
      for (const pulley of pulleys) constrain(bodies, pulley);
      if (width === undefined && height === undefined) continue;
      for (const b of bodies) {
        if (b.kinematic) continue;
        if (width !== undefined) confine(b, "x", "vx", width, restitution);
        if (height !== undefined) confine(b, "y", "vy", height, restitution);
      }
    }
  }

  const api = { createWorld, step, clearance, laws };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroPhysics2D = api;

  if (sim) sim.simulator({
    service: "cracktro.physics.v1.Physics2D",
    model: "fixed-step", dt,
    capabilities: { deterministic: true, backwardSeek: true, replay: true },
    types: {
      Body: {
        x: [1, "double"], y: [2, "double"], vx: [3, "double"], vy: [4, "double"],
        ax: [5, "double"], ay: [6, "double"], radius: [7, "double"], kinematic: [8, "bool"],
      },
      Joint: { a: [1, "uint32", "optional"], b: [2, "uint32", "optional"], length: [3, "double", "optional"] },
      Anchor: { x: [1, "double", "optional"], y: [2, "double", "optional"] },
      Pulley: {
        a: [1, "uint32", "optional"], b: [2, "uint32", "optional"], length: [3, "double", "optional"],
        anchorA: [4, "Anchor"], anchorB: [5, "Anchor"], ratio: [6, "double", "optional"],
      },
      Config: {
        bodies: [1, "Body", "repeated"], gravityX: [2, "double"], gravityY: [3, "double"],
        width: [4, "double", "optional"], height: [5, "double", "optional"], restitution: [6, "double", "optional"],
        joints: [7, "Joint", "repeated"], pulleys: [8, "Pulley", "repeated"],
      },
      State: { bodies: [1, "Body", "repeated"] },
      Velocity: { index: [1, "uint32", "optional"], vx: [2, "double"], vy: [3, "double"] },
    },
    config: "Config", state: "State",
    init: createWorld, step,
    publicState: world => ({ bodies: world.bodies }),
    commands: {
      SetVelocity: {
        request: "Velocity", response: "Body",
        handle(world, { index, vx, vy }) {
          const body = world.bodies[index];
          if (!body) invalid("index must identify a body");
          if (!Number.isFinite(vx) || !Number.isFinite(vy)) invalid("velocity must be finite");
          body.vx = vx;
          body.vy = vy;
          return body;
        },
      },
    },
  });
})();
