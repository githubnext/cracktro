import Std

/- Exact counting invariants, not claims of exchangeability, coverage or PRNG quality. -/
namespace Inference

-- "The plus-one permutation estimate is positive and at most one" (numerator bounds).
-- code: skills/cracktro/engine/inference.js:144-145
theorem permutationBounds (extreme samples : Nat) (h : extreme ≤ samples) :
    0 < extreme + 1 ∧ extreme + 1 ≤ samples + 1 := by
  omega

-- "The Bonferroni allocation spends exactly the family error budget."
-- code: skills/cracktro/engine/inference.js:60
theorem budget (alpha comparisons : Rat) (h : comparisons ≠ 0) :
    alpha / comparisons * comparisons = alpha := Rat.div_mul_cancel h

-- "Misses and detections partition the alternative trials."
-- code: skills/cracktro/engine/inference.js:130-131
theorem misses (detected samples : Nat) (h : detected ≤ samples) :
    samples - detected + detected = samples := by omega

end Inference
