// Illustrative comparison: no air resistance, equal initial height and vertical velocity.
window.CracktroDeck.slide({
  id: "gravity",
  build({ experiment }) {
    return experiment({
      label: "01  /  GRAVITY",
      title: "Which ball hits the floor first?",
      prompt: "A drops straight down. B starts with a sideways push. Try doubling that push.",
      option: "Double B's sideways speed",
      config: fast => ({
        gravityY: 420, restitution: 0.75,
        bodies: [
          { x: 110, y: 60, radius: 34 },
          { x: 320, y: 60, radius: 34, vx: fast ? 280 : 140 },
        ],
      }),
      metric: "Height above floor",
      read: (b, height) => `${Math.round(window.CracktroPhysics2D.clearance(height, b.y, b.radius))} px`,
      takeaway: () => "They land together. Without air resistance, sideways speed changes the path, not the fall time.",
      explain: (laws, fast) => [
        { text: `Both balls reach the floor on the same tick. B travels sideways at ${fast ? 280 : 140} px/s, but that speed never enters the vertical step.` },
        { text: "Down is positive. On each axis, p is the center in pixels, v is speed with direction in px/s, a is acceleration in px/s² and t is one tick in seconds.", math: [laws.dt.math, laws.position.math, laws.velocity.math] },
        { text: "Both centers start at y = 60 with zero vertical velocity. Gravity adds 420 px/s². The floor is at 420 px and each radius is 34 px. Readouts round the gap to the nearest pixel.", math: [laws.clearance.math, "clearance = 420 - 60 - 34 = 326"] },
        { text: "Lean: `Gravity.sameHeight` and `Gravity.firstLanding` in `gravity.lean`. No air resistance or contact between balls. The proof uses exact rationals; the worker uses floating point." },
      ],
    });
  },
});
