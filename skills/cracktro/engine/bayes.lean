import Std

/- Exact arithmetic only. This does not verify floating-point log odds,
   interval inversion, sampling or conditional independence. -/
namespace Bayes

-- "A positive test reweights the two prior masses and normalizes."
-- code: skills/cracktro/engine/bayes.js:91-100
theorem normalization (prior sensitivity falsePositive : Rat)
    (h : prior * sensitivity + (1 - prior) * falsePositive ≠ 0) :
    let evidence := prior * sensitivity + (1 - prior) * falsePositive
    let posterior := prior * sensitivity / evidence
    posterior * evidence = prior * sensitivity ∧
      (1 - posterior) * evidence = (1 - prior) * falsePositive := by
  have cancel := Rat.div_mul_cancel (a := prior * sensitivity) h
  dsimp only
  grind

-- "Pooling two observation batches gives the same Beta shapes as sequential updates."
-- code: skills/cracktro/engine/bayes.js:102-107
def update (prior : Nat × Nat) (hits misses : Nat) : Nat × Nat :=
  (prior.1 + hits, prior.2 + misses)

theorem sequential (prior : Nat × Nat) (a b c d : Nat) :
    update (update prior a b) c d = update prior (a + c) (b + d) := by
  simp [update, Nat.add_assoc]

end Bayes
