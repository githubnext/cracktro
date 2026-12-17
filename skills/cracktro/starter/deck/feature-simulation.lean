-- intent: "More agents move the bottleneck."
-- code: skills/cracktro/starter/deck/feature-simulation.js (HOUR, default rates and pipeline stages)
-- Four hours is a common period for all default intervals. These are capacities
-- under sustained load, not completion counts for a pipeline starting empty.
def periodMs : Nat := 4 * 3000
def arrivals : Nat := periodMs / 1000
def preparation (agents : Nat) : Nat := agents * (periodMs / 2400)
def review : Nat := periodMs / 1200

theorem exact_period :
    arrivals * 1000 = periodMs ∧ preparation 1 * 2400 = periodMs ∧
    review * 1200 = periodMs := by
  decide

theorem two_agents_match_review_but_trail_arrivals :
    preparation 2 = review ∧ preparation 2 + 2 = arrivals := by
  decide

theorem four_agents_shift_the_bottleneck :
    preparation 4 > arrivals ∧ review + 2 = arrivals ∧
    min (preparation 4) review = min (preparation 2) review := by
  decide
