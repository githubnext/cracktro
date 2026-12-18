import Std

/- Scalar centered least squares in exact arithmetic. xx is the sum of
   squared standardized predictors; xy is their cross-product with the
   centered response. No claims about floating point or logistic convergence. -/
namespace Regression

-- code: skills/cracktro/engine/regression.js:76-94
def objective (xx xy yy penalty b : Rat) : Rat :=
  yy - 2 * xy * b + (xx + penalty) * b * b

-- Moving away from the ridge solution costs exactly a quadratic increment.
-- code: skills/cracktro/engine/regression.js:80-94
theorem excess (xx xy yy penalty b : Rat) (h : xx + penalty ≠ 0) :
    let best := xy / (xx + penalty)
    objective xx xy yy penalty b - objective xx xy yy penalty best =
      (xx + penalty) * (b - best) * (b - best) := by
  have cancel : xy / (xx + penalty) * (xx + penalty) = xy := Rat.div_mul_cancel h
  dsimp only [objective]
  grind

-- Reversing training standardization preserves the fitted value.
-- code: skills/cracktro/engine/regression.js:132-140,148
theorem originalUnits (x mean scale intercept slope : Rat) :
    intercept - slope / scale * mean + slope / scale * x =
      intercept + slope * ((x - mean) / scale) := by
  rw [Rat.div_def, Rat.div_def]
  grind

end Regression
