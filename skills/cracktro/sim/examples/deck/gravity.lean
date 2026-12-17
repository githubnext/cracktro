import Physics2D
open Physics2D

namespace Gravity
-- code: sim/examples/deck/gravity.js:9-17 and sim/examples/deck.js (1000 x 420, two seconds)
-- Independent axes: gravity points down, no drag or ball-to-ball contact.
def trajectory (x vx : Rat) : Nat → Axis × Axis
  | 0 => (⟨x, vx⟩, ⟨60, 0⟩)
  | n + 1 =>
    let (u, v) := trajectory x vx n
    (stepAxis u 0 0 34 (3/4) (some 1000) false, stepAxis v 0 420 34 (3/4) (some 420) false)

def gap (s : Axis) := clearance 420 s.p 34

-- intent: "Sideways speed changes the path, not the fall time."
-- code: sim/examples/deck/gravity.js:17-21, engine/physics2d.js (step and confine)
theorem sameHeight (n : Nat) (x vx x' vx' : Rat) :
    (trajectory x vx n).2 = (trajectory x' vx' n).2 := by
  induction n with
  | zero => rfl
  | succ n ih => simp only [trajectory, ih]

-- intent: "They land together." The common gap starts at 326 px and first reaches zero on tick 75.
-- code: sim/examples/deck/gravity.js:17-23
set_option maxRecDepth 10000 in
theorem firstLanding :
    gap (trajectory 110 0 0).2 = 326 ∧
    (∀ n : Fin 75, gap (trajectory 110 0 n.val).2 > 0) ∧
    gap (trajectory 110 0 75).2 = 0 ∧ rounded (gap (trajectory 110 0 120).2) = 177 := by
  decide +kernel

-- intent: "Try doubling that push." Neither sideways path touches A or a side wall.
-- code: sim/examples/deck/gravity.js:10-14
set_option maxRecDepth 10000 in
theorem separatePaths : ∀ n : Fin 121,
    (trajectory 110 0 n.val).1.p = 110 ∧
    (trajectory 320 140 n.val).1.p = 320 + 140 * dt * n.val ∧
    (trajectory 320 280 n.val).1.p = 320 + 280 * dt * n.val ∧
    110 + 68 < (trajectory 320 140 n.val).1.p ∧
    110 + 68 < (trajectory 320 280 n.val).1.p := by
  decide +kernel
end Gravity
