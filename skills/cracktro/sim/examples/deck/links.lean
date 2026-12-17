import Physics2D
open Physics2D

namespace Links
-- A is prescribed; B is free. Both legs point down for the pulley.
-- For a vertical rod with A above B, A's length gradient points up.
def follow (a b : Axis) (pulley : Bool) : Axis :=
  let n : Rat := if pulley then 1 else -1
  let distance := if pulley then rope (a.p - 50) (b.p - 50) 1 else b.p - a.p
  let rate := rope (a.v * n) b.v 1
  ⟨shift b.p 1 (project distance (if pulley then 360 else 140) 0 1 1),
   shift b.v 1 (project rate 0 0 1 1)⟩

-- intent: "B follows A down" with a rod; "B rises" with the pulley.
-- code: sim/examples/deck/links.js:35-45, engine/physics2d.js:125-136
theorem direction (a b : Axis) :
    (follow a b false).v = a.v ∧ (follow a b true).v = -a.v := by
  simp [follow, rope, shift, project]
  grind

def trial (pulley : Bool) : Nat → Axis × Axis
  | 0 => (⟨110, 60⟩, ⟨if pulley then 350 else 250, 0⟩)
  | n + 1 =>
    let (a, b) := trial pulley n
    let moved := advance a 0
    (moved, follow moved (advance b 0) pulley)

-- intent: "The rod keeps their centers 140 px apart." The hanging lengths sum to 360 px.
-- code: sim/examples/deck/links.js:11-18,40-42 (A advances one pixel per tick)
set_option maxRecDepth 10000 in
theorem travel : ∀ n : Fin 121,
    let (a, b) := trial false n.val
    let (c, d) := trial true n.val
    a.p = 110 + n.val ∧ c.p = a.p ∧ b.p - a.p = 140 ∧
    rope (c.p - 50) (d.p - 50) 1 = 360 ∧ d.p > 50 := by
  decide +kernel
end Links
