# 2D physics simulator

Load to simulate motion, gravity, collisions, joints or pulleys with `physics2d.js`, or to pair
physics with Lean proofs and MathML.

## 2D physics

Small illustrative simulations. Reference the model file in a slide and rerun the scaffold, or
`--with physics2d` (copies it and `sim`). Load `sim.js` on the page; the worker loads the model.
Also load `physics2d.js` on the page only for its
[math and proof references](#pairing-physics-with-lean-and-mathml).

```js
const model = new URL("../physics2d.js", document.currentScript.src).href;
const config = {
  width: 640, height: 360, gravityY: 400, restitution: 0.8,
  bodies: [
    { x: 100, y: 50, vx: 120, radius: 12 },
    { x: 240, y: 260, radius: 48, kinematic: true },
  ],
};

// Return attachMotion(el, drawCircles) from the slide's build().
function attachMotion(el, drawCircles) {
  return CracktroSim.attach({ group: "dark", el }, {
    sims: { motion: { model, config } },
    ready({ motion }) {
      motion.onFrame(({ state }) => drawCircles(state.bodies));
    },
  });
}
```

- Each step = **1/60 s**. Snapshots keep bodies in config order. `x, y` are centers; `vx, vy`
  units/s; `ax, ay` units/s². Use consistent units; positive `y` is down on a canvas. All default 0.
- Free bodies also get `gravityX, gravityY` (default 0). Positive `width`/`height` adds walls from
  0 to that limit on that axis.
- `kinematic: true` follows its own velocity and acceleration, ignoring gravity, walls and impacts;
  leave both 0 for a fixed obstacle.
- `radius` default 0 (a point: hits walls, not bodies). Positive-radius circles collide without
  friction; free circles have equal mass and must be smaller than the bounded dimensions.
  `restitution` 0 (no bounce) to 1 (elastic, default).
- `await motion.commands.SetVelocity({ index: 0, vx: 80, vy: -120 })` replaces both components.
  Backward seek replays commands from the initial scene; `seek({ step: 60 })` = exactly 1 s.
- Each pair is checked once per tick: keep scenes small, avoid dense stacks, keep per-tick travel
  small vs radii (fast bodies tunnel). No rotation or continuous collision detection.
- Direct stepping: require `engine/physics2d.js` in Node, or `window.CracktroPhysics2D` as a classic
  script; `createWorld(config)` copies the scene, `step(world)` updates `world.bodies` in place.

### Distance joints and pulleys

Add `joints` or `pulleys` (worker or direct JS). Each link names two distinct zero-based body
indices `a`, `b`; at least one must be free. A point (`radius: 0`) can be linked without colliding.

```js
const config = {
  gravityY: 100,
  bodies: [
    { x: 120, y: 40, kinematic: true }, { x: 200, y: 100, radius: 12 },
    { x: 300, y: 100, vy: 40, kinematic: true }, { x: 500, y: 240, radius: 16 },
  ],
  joints: [{ a: 0, b: 1 }], // Pendulum: fixed pivot, 100-unit rod.
  pulleys: [{
    a: 2, b: 3, anchorA: { x: 300, y: 40 }, anchorB: { x: 500, y: 40 }, ratio: 2,
  }],
};
```

- **Distance joint**: fixed center distance, swinging allowed. Use a stationary kinematic body as
  a pivot, or move it to drive the link.
- **Pulley**: each center's distance to its own fixed guide; `distanceA + ratio * distanceB` is
  constant (guide span excluded). Positive `ratio`, default 1. Here A descends at 40 units/s and B
  rises at 20 units/s while both hang below their guides.
- Lengths default to the initial measurement unless a positive `length` is given. Each tick
  corrects length and cancels velocity along the constraint (tangential motion untouched);
  kinematic bodies are never corrected.
- Ideal, always-taut rope: no slack, friction or wheel inertia. Keep both legs positive. A load
  stops at its guide if the other end takes all the rope; a prescribed driver can exceed the
  available length. Eight passes over links and walls after circle contact; short chains are
  approximate. Avoid conflicting lengths, walls or overlapping bodies.

### Try the motion lab

Start the [three-slide demo](sim/examples/index.html):

```sh
node "$SKILL_DIR/serve.mjs" --dir "$SKILL_DIR/sim/examples" --serve "$SKILL_DIR" --port 0
```

**Gravity**: double B's sideways speed and compare paths. **Collisions**: pin B and watch which
velocity changes sign. **Joints & pulleys**: switch rod → pulley to reverse B while A keeps
descending. Checkbox reruns; Pause, Resume, Replay; trials stop at tick 120. **Show the math**
shows the laws, the numerical substitution and companion theorem names.

### Pairing physics with Lean and MathML

[Physics2D.lean](sim/Physics2D.lean) defines the scalar laws once;
[GeneratePhysics.lean](sim/GeneratePhysics.lean) applies them to symbolic operands to emit both the
worker arithmetic and formula strings. Each `CracktroPhysics2D.laws` entry has `lean` (qualified
definition name) and `math` (input to `CracktroDeck.math` / `CracktroDeck.explain`, not markup):

```js
const law = window.CracktroPhysics2D.laws.velocity;
const button = window.CracktroDeck.explain({
  title: "Velocity before collisions",
  text: `Start with velocity v, apply acceleration a for t seconds. Lean: ${law.lean}.`,
  math: law.math,
});
```

- Laws: `dt`, `position`, `velocity`, `clearance`, `rebound` (motion, walls); `closing`,
  `impulse`, `correction`, `shift` (contact); `rope` (combines both radial components) and
  `project` (correction for length or rate; `freeA`/`freeB` are 1 free, 0 prescribed) for links.
  `Physics2D.constrained` proves the isolated scalar correction reaches its target, before guide
  stops or other constraints.
- A law name is not a proof of a slide's conclusion. Write a companion `<slide-id>.lean` that
  imports `Physics2D`, states the assumptions and proves the claim with `stepAxis` (independent
  axes) or `resolve` (contact). Follow [the Lean guide](lean.md) and the
  [gravity](sim/examples/deck/gravity.lean), [collision](sim/examples/deck/collision.lean) and
  [link](sim/examples/deck/links.lean) proofs.
- Proofs use exact rationals; geometry supplies contact distances and normals. They do not verify
  `Math.hypot`, floating-point rounding, collision detection or multi-contact ordering.

Lean 4 is authoring-only; the scaffold ships no Lean sources or modules. From the skill directory:

```sh
export LEAN_PATH="$(mktemp -d)"
(cd sim && lean -o "$LEAN_PATH/Physics2D.olean" Physics2D.lean)
lean sim/examples/deck/gravity.lean
lean sim/examples/deck/collision.lean
lean sim/examples/deck/links.lean
```

**Regenerate physics laws** after changing one: rebuild the module, run
`lean --run sim/GeneratePhysics.lean`, and replace the generated block in `engine/physics2d.js`
(from the marker through `const laws`) with its output. `node --test sim/physics2d.lean.test.mjs`
checks the proofs and detects stale generated code when Lean is installed.
