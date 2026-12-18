import Std

/- Exact identities for a two-cohort survey. These do not verify the generator,
   floating-point arithmetic or convergence of repeated samples. -/
namespace PopulationSurvey

def mean (share fast slow : Rat) : Rat :=
  share * fast + (1 - share) * slow

-- code: skills/cracktro/engine/population.js:162-167
theorem compositionError (p q fast slow : Rat) :
    mean q fast slow - mean p fast slow = (q - p) * (fast - slow) := by
  unfold mean
  grind

-- code: skills/cracktro/sim/statistics/population.js:11-16
theorem volunteerError :
    mean (9 / 10) 2 10 - mean (1 / 2) 2 10 = -16 / 5 := by
  unfold mean
  grind

-- code: skills/cracktro/engine/population.js:166-167
theorem runningTotal (old error n : Rat) (hn : n ≠ 0) :
    (old + (error - old) / n) * n = old * (n - 1) + error := by
  have h : (error - old) / n * n = error - old := Rat.div_mul_cancel hn
  grind

end PopulationSurvey
