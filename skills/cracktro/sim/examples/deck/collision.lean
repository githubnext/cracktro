import Physics2D
open Physics2D

namespace Collision
-- code: sim/examples/deck/collision.js:9-17. Head-on contact along +x, no vertical motion.
def hit (speed : Rat) (pinned : Bool) :=
  resolve ⟨530, speed⟩ ⟨620, 0⟩ 1 92 90 (closing speed 0 1 0) 1 false pinned

-- intent: "A stops and B takes its speed" or "B stays put. A rebounds to the left."
-- code: sim/examples/deck/collision.js:18-26, engine/physics2d.js (collide)
theorem elastic (speed : Rat) (h : 0 ≤ speed) :
    (hit speed false).1.v = 0 ∧ (hit speed false).2.v = speed ∧
    (hit speed true).1.v = -speed ∧ (hit speed true).2.v = 0 := by
  have hc : closing speed 0 1 0 = speed := by unfold closing; grind
  simp only [hit, resolve, hc, contact, impulse, Rat.max_def, shift]
  simp [h]
  grind

-- intent: "A rolls toward B." The first overlap is on tick 76, with centers 90 px apart.
-- code: sim/examples/deck/collision.js:13-14
def approach : Nat → Axis
  | 0 => ⟨112, 330⟩
  | n + 1 => stepAxis (approach n) 0 0 46 1 (some 1000) false

set_option maxRecDepth 10000 in
theorem firstContact :
    (∀ n : Fin 76, 620 - (approach n.val).p > 92) ∧
    approach 76 = ⟨530, 330⟩ ∧ (620 : Rat) - 530 = 90 := by
  decide +kernel

-- intent: "A rebounds at 330 px/s to the left" or "B takes the entire 330 px/s rightward velocity."
-- code: sim/examples/deck/collision.js:17-27 (elastic, free share 1/2, pinned share 1)
theorem exampleSpeeds :
    impulse (330 : Rat) 1 (1/2) = 330 ∧ impulse (330 : Rat) 1 1 = 660 ∧
    (rounded (hit 330 false).1.v, rounded (hit 330 false).2.v) = (0, 330) ∧
    (rounded (hit 330 true).1.v, rounded (hit 330 true).2.v) = (-330, 0) := by
  decide +kernel
end Collision
