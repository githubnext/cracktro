import Std

/- Exact rational Euler step, not a proof of numerical stability, JS rounding
   or the illustrative productivity law. Flows are effective rates after
   rationing; incoming and outgoing are amounts for one interval. -/
namespace Dynamics

-- code: skills/cracktro/engine/dynamics.js:122-133
def step (x capacity incoming outgoing : Rat) : Rat :=
  max 0 (min capacity (x + (incoming - outgoing)))

-- "Reserving from old stock and headroom keeps the clamp inactive."
-- code: skills/cracktro/engine/dynamics.js:97-117,130-132
theorem reserved (x capacity incoming outgoing : Rat)
    (hi : 0 ≤ incoming) (ho : 0 ≤ outgoing)
    (supply : outgoing ≤ x) (space : incoming ≤ capacity - x) :
    step x capacity incoming outgoing = x + (incoming - outgoing) ∧
    0 ≤ step x capacity incoming outgoing ∧ step x capacity incoming outgoing ≤ capacity := by
  unfold step
  grind

-- "An internal transfer preserves the two-stock total."
-- code: skills/cracktro/engine/dynamics.js:125-132
theorem transfer (a b capA capB rate interval : Rat)
    (ha : a ≤ capA) (hb : 0 ≤ b) (hr : 0 ≤ rate) (ht : 0 < interval)
    (supply : rate * interval ≤ a) (space : rate * interval ≤ capB - b) :
    step a capA 0 (rate * interval) + step b capB (rate * interval) 0 = a + b := by
  have amount := Rat.mul_nonneg hr (by grind : 0 ≤ interval)
  rw [(reserved a capA 0 _ (by grind) amount supply (by grind)).1,
      (reserved b capB _ 0 amount (by grind) hb space).1]
  grind

-- "Features add debt; maintenance trades early delivery for less debt."
-- code: skills/cracktro/starter/deck/dynamics.js:6-22. Initial lagged debt is 20;
-- both requests fit the old debt stock. Pair = (debt, delivered) after half a week.
def firstInterval (share : Rat) : Rat × Rat :=
  let productivity : Rat := 10 / (1 + 20 / 30)
  let features := productivity * (1 - share)
  let repay := productivity * (share * (3 / 2))
  (20 + (features * (1 / 5) * (1 / 2) - repay * (1 / 2)), features * (1 / 2))

theorem maintenance_tradeoff :
    firstInterval 0 = (103 / 5, 3) ∧ firstInterval (1 / 4) = (773 / 40, 9 / 4) := by
  unfold firstInterval
  grind

end Dynamics
