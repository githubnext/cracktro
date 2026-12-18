import Std

namespace Causal

-- code: skills/cracktro/engine/causal.js:88-92
-- A common threshold u and ordered probabilities imply no individual harm.
theorem monotone_pair (u p0 p1 : Rat) (h : p0 ≤ p1) :
    (if u < p0 then 1 else 0 : Nat) ≤ (if u < p1 then 1 else 0 : Nat) := by
  split <;> split <;> grind

-- code: skills/cracktro/sim/statistics/causal.js:10-22
-- Exact population rates, not a guarantee about a finite seeded run.
def rate (hardShare extra : Rat) : Rat :=
  8 / 10 - 6 / 10 * hardShare + extra / 10

theorem reversal :
    rate 0 1 > rate 0 0 ∧ rate 1 1 > rate 1 0 ∧
    rate (9/10) 1 - rate (1/10) 0 = -38/100 ∧
    rate (1/2) 1 - rate (1/2) 0 = 1/10 := by
  unfold rate
  grind

end Causal
