// Illustrative comparison: head-on elastic contact, equal free masses or a fixed obstacle.
window.CracktroDeck.slide({
  id: "collision",
  build({ experiment }) {
    return experiment({
      label: "02  /  COLLISIONS",
      title: "Which ball moves after impact?",
      prompt: "A rolls toward B. Compare a free target with one pinned in place.",
      option: "Pin B in place",
      config: pinned => ({
        restitution: 1,
        bodies: [
          { x: 112, y: 210, radius: 46, vx: 330 },
          { x: 620, y: 210, radius: 46, vx: 0, kinematic: pinned },
        ],
      }),
      metric: "Horizontal velocity",
      read: b => `${Math.round(b.vx)} px/s`,
      takeaway: pinned => pinned
        ? "B stays put. A rebounds to the left, so its velocity turns negative."
        : "The balls have equal mass. In this elastic collision, A stops and B takes its speed.",
      explain: (laws, pinned) => [
        { text: pinned ? "A rebounds at 330 px/s to the left. B is fixed." : "A stops. B takes the entire 330 px/s rightward velocity." },
        { text: "This impact is head-on. The closing speed is 330 px/s. Restitution e is 1 (elastic). The two free balls split the change equally; if B is pinned, A takes the full change.", math: laws.impulse.math },
        { text: "Subtract the impulse along the contact normal from A's velocity. The normal points right (+1) for A and left (-1) for B. A pinned ball skips this update.", math: [laws.shift.math, ...(pinned
          ? ["impulse = 330 * (1 + 1) * 1 = 660", "v_A = 330 - 660 = -330", "v_B = 0"]
          : ["impulse = 330 * (1 + 1) * (1/2) = 330", "v_A = 330 - 330 = 0", "v_B = 0 + 330 = 330"])] },
        { text: "Lean: `Collision.elastic` and `Collision.exampleSpeeds` in `collision.lean`. These are exact arithmetic results for this contact, not a guarantee about floating-point rounding." },
      ],
    });
  },
});
