import Std

/- Exact rational model of one finite-volume substep, not a proof about
   JavaScript rounding, convergence to a continuum solution or real traffic.
   u i is the cell average; face i is the signed flux into cell i from
   its left. Both neighbors use the same flux, computed from the old grid. -/
namespace Pde1d

-- code: skills/cracktro/engine/pde1d.js:90-100 (d = diffusion / dx)
def faceFlux (left right fLeft fRight speed d : Rat) : Rat :=
  (1/2) * (fLeft + fRight) - ((1/2) * speed + d) * (right - left)

-- "Equal states return the physical flux, even with diffusion."
theorem consistent (u f speed d : Rat) : faceFlux u u f f speed d = f := by
  unfold faceFlux
  grind

-- code: skills/cracktro/engine/pde1d.js:67-68,97 (linear case, quadratic = 0)
def linearFace (left right v d : Rat) : Rat :=
  faceFlux left right (left * v) (right * v) (if v < 0 then -v else v) d

-- "Linear transport is upwind in either direction, plus centered diffusion."
theorem upwind (left right v d : Rat) :
    linearFace left right v d = v * (if v < 0 then right else left) - d * (right - left) := by
  unfold linearFace faceFlux
  split <;> grind

-- code: skills/cracktro/engine/pde1d.js:104-111 (ratio = dt / dx, JS array index i+1 denotes Lean cell i)
def cell (u ratio incoming outgoing : Rat) : Rat :=
  u + ratio * (incoming - outgoing)

def advance (u face : Nat → Rat) (ratio : Rat) (i : Nat) : Rat :=
  cell (u i) ratio (face i) (face (i + 1))

def total (u : Nat → Rat) : Nat → Rat
  | 0 => 0
  | n + 1 => total u n + u n

-- "Only the two exterior faces change the sum of the cell averages."
-- code: skills/cracktro/engine/pde1d.js:104-111 (transport, before reactions or ramps)
theorem balance (u face : Nat → Rat) (ratio : Rat) (n : Nat) :
    total (advance u face ratio) n = total u n + ratio * (face 0 - face n) := by
  induction n with
  | zero => simp only [total]; grind
  | succ n ih =>
    simp only [total, ih, advance, cell]
    grind

-- "A periodic seam or two sealed ends conserve mass on a uniform grid."
-- code: skills/cracktro/engine/pde1d.js:64-65,99,104-111
theorem conserved (u face : Nat → Rat) (ratio dx : Rat) (n : Nat)
    (ends : face 0 = face n) :
    dx * total (advance u face ratio) n = dx * total u n := by
  rw [balance, ends]
  grind

-- "Under the linear CFL bound, a substep mixes nonnegative weights summing to one."
-- code: skills/cracktro/engine/pde1d.js:96-97,110,198 (interior or periodic, before sources)
theorem linear_mix (l u r v d ratio : Rat) (hd : 0 ≤ d) (ht : 0 ≤ ratio)
    (cfl : ratio * ((if v < 0 then -v else v) + 2 * d) ≤ 1) :
    ∃ a b c : Rat, 0 ≤ a ∧ 0 ≤ b ∧ 0 ≤ c ∧ a + b + c = 1 ∧
      cell u ratio (linearFace l u v d) (linearFace u r v d) = a * l + b * u + c * r := by
  rw [upwind, upwind]
  unfold cell
  split <;> rename_i h
  · simp only [h, ↓reduceIte] at cfl
    refine ⟨ratio * d, 1 - ratio * (-v + 2*d), ratio * (d-v),
      Rat.mul_nonneg ht hd, ?_, Rat.mul_nonneg ht ?_, ?_, ?_⟩ <;> grind
  · simp only [h, ↓reduceIte] at cfl
    refine ⟨ratio * (v+d), 1 - ratio * (v + 2*d), ratio * d,
      Rat.mul_nonneg ht ?_, ?_, Rat.mul_nonneg ht hd, ?_, ?_⟩ <;> grind

-- "The four-cell heat pulse spreads equally to both neighbors."
-- code: skills/cracktro/engine/pde1d.js:97,110; pde1d.test.mjs (dx=1/4, dt=1/100, diffusion=1)
def heat (l u r : Rat) : Rat :=
  cell u (1/25) (linearFace l u 0 4) (linearFace u r 0 4)

theorem heat_pulse : (heat 0 1 0, heat 1 0 0, heat 0 0 0, heat 0 0 1) =
    ((17/25 : Rat), (4/25 : Rat), (0 : Rat), (4/25 : Rat)) := by
  unfold heat cell linearFace faceFlux
  grind

-- "Opposite reaction rows transfer material without changing the total except for external forcing."
-- code: skills/cracktro/engine/pde1d.js:74-86 (two fields, equal and opposite rates from the old state)
def react (u dt source rate : Rat) : Rat := u + dt * (source + rate)

theorem reaction_balance (a b dt source rate : Rat) :
    react a dt 0 (-rate) + react b dt source rate = a + b + dt * source := by
  unfold react
  grind

-- code: skills/cracktro/engine/pde1d.js:160-162,186. Equilibrium speed is an input;
-- no rational approximation or claim about the exponential or the inlet root finder.
def momentumFlux (r q sound : Rat) : Rat := q * (q / r) + sound^2 * r

def relax (r q equilibrium dt tau : Rat) : Rat :=
  max 0 (q + dt * (r * equilibrium - q) / tau)

-- "With matching ghosts and no ramps, uniform equilibrium is stationary."
theorem traffic_equilibrium (r q sound speed viscosity equilibrium ratio dt tau : Rat)
    (density : 1/1000 ≤ r) (forward : 0 ≤ q) (steady : r * equilibrium = q) :
    let mass := faceFlux r r q q speed 0
    let f := momentumFlux r q sound
    let momentum := faceFlux q q f f speed viscosity
    let nextR := cell r ratio mass mass
    let nextQ := cell q ratio momentum momentum
    nextR = r ∧ 1/1000 ≤ nextR ∧ relax nextR nextQ equilibrium dt tau = q := by
  dsimp only
  rw [consistent, consistent]
  have fixed (u f : Rat) : cell u ratio f f = u := by unfold cell; grind
  rw [fixed, fixed]
  unfold relax
  rw [steady, Rat.sub_self, Rat.mul_zero, Rat.div_def 0 tau, Rat.zero_mul, Rat.add_zero]
  grind

-- "The integral controller cannot command a negative rate or exceed its cap."
-- code: skills/cracktro/engine/pde1d.js:171-172
def meter (previous dt gain target downstream cap : Rat) : Rat :=
  min cap (max 0 (previous + dt * gain * (target - downstream)))

theorem meter_bounds (previous dt gain target downstream cap : Rat) (h : 0 ≤ cap) :
    0 ≤ meter previous dt gain target downstream cap ∧
      meter previous dt gain target downstream cap ≤ cap := by
  unfold meter
  grind

-- "Each merge cell takes at most its equal share of the queued mass."
-- code: skills/cracktro/engine/pde1d.js:173-176 (width is the number of cells)
def parcel (command queue dt width dx r : Rat) : Rat :=
  let rate := min command (queue / dt)
  min (rate * dt / (width * dx)) ((1/5) * max 0 (9/10 - r))

theorem parcel_budget (command queue dt width dx r : Rat)
    (ht : 0 < dt) (hw : 0 < width) (hx : 0 < dx) :
    parcel command queue dt width dx r * (width * dx) ≤ queue := by
  have area := Rat.mul_pos hw hx
  have rate : min command (queue / dt) ≤ queue / dt := by grind
  have requested := Rat.mul_le_mul_of_nonneg_right rate (by grind : 0 ≤ dt)
  rw [Rat.div_mul_cancel (by grind)] at requested
  have cap : parcel command queue dt width dx r ≤ min command (queue / dt) * dt / (width * dx) := by
    unfold parcel; grind
  have bound := Rat.mul_le_mul_of_nonneg_right cap (by grind : 0 ≤ width * dx)
  rw [Rat.div_mul_cancel (by grind)] at bound
  exact Rat.le_trans bound requested

-- "Adding ramp parcels transfers their mass from the queue and carries their momentum."
-- code: skills/cracktro/engine/pde1d.js:174-182 (r, q and add summed across merge cells, before relaxation)
def merge (r q queue add dx rampSpeed : Rat) : Rat × Rat × Rat :=
  (r + add, q + add * rampSpeed, max 0 (queue - add * dx))

theorem merge_balance (r q queue add dx rampSpeed : Rat) (available : add * dx ≤ queue) :
    let after := merge r q queue add dx rampSpeed
    after.1 * dx + after.2.2 = r * dx + queue ∧
    (after.2.1 - q) * dx = (queue - after.2.2) * rampSpeed := by
  unfold merge
  dsimp only
  grind

-- "At every common checkpoint the two workers represent the same logical time."
-- code: skills/cracktro/engine/sim.js (groupClock). Cross-multiply to avoid rounding.
theorem synchronized_steps (k a b : Nat) :
    k * (a / a.gcd b) * b = k * (b / a.gcd b) * a := by
  have ha := Nat.div_mul_cancel (Nat.gcd_dvd_left a b)
  have hb := Nat.div_mul_cancel (Nat.gcd_dvd_right a b)
  calc
    k * (a / a.gcd b) * b = k * (a / a.gcd b) * ((b / a.gcd b) * a.gcd b) := by rw [hb]
    _ = k * (b / a.gcd b) * ((a / a.gcd b) * a.gcd b) := by ac_rfl
    _ = k * (b / a.gcd b) * a := by rw [ha]

end Pde1d
