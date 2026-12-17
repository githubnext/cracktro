import Std

/- One Welford update in exact arithmetic. n is the new count, x the latest
   observation (or paired difference). No claims about floating-point error,
   randomness, reservoir accuracy or coverage of normal intervals. -/
namespace MonteCarlo

-- code: skills/cracktro/engine/monte-carlo.js:44-49
def update (mean m2 x n : Rat) : Rat × Rat :=
  let d := x - mean
  let next := mean + d / n
  (next, m2 + d * (x - next))

-- "The running mean and centered sum of squares recover both raw totals."
-- code: skills/cracktro/engine/monte-carlo.js:45-48,52-54
theorem totals (mean m2 x n : Rat) (hn : n ≠ 0) :
    let next := update mean m2 x n
    next.1 * n = mean * (n - 1) + x ∧
    next.2 + next.1 * next.1 * n = m2 + mean * mean * (n - 1) + x * x := by
  have cancel : (x - mean) / n * n = x - mean := Rat.div_mul_cancel hn
  dsimp only [update]
  constructor <;> grind

-- "Mean days saved": negating the paired difference accumulates usual minus faster.
-- code: skills/cracktro/engine/monte-carlo.js:54; skills/cracktro/starter/deck/experiments.js:33
theorem saved (delta m2 faster usual n : Rat) (hn : n ≠ 0) :
    -(update delta m2 (faster - usual) n).1 * n =
      -delta * (n - 1) + (usual - faster) := by
  have h := (totals delta m2 (faster - usual) n hn).1
  grind

end MonteCarlo
