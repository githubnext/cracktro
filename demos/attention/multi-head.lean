-- Positions 0, 1, 2 represent “Robots carry crates”; false is head 1 (left).
-- Softmax over log affinities divides each affinity by their sum.
-- code: deck/multi-head-model.js:5-12
def favorite (query : Fin 3) (right : Bool) : Nat :=
  if right then min 2 (query.val + 1) else query.val - 1

def affinity (query position : Fin 3) (right : Bool) : Nat :=
  let best := favorite query right
  let runnerUp := if query.val != best then query.val else
    if right then query.val - 1 else query.val + 1
  if position.val = best then 7 else if position.val = runnerUp then 2 else 1

def total (query : Fin 3) (right : Bool) : Nat :=
  affinity query 0 right + affinity query 1 right + affinity query 2 right

def percent (query position : Fin 3) (right : Bool) : Nat :=
  100 * affinity query position right / total query right

-- Each head's attention weights sum to 100%; the exact percentages are 70/20/10.
-- code: deck/multi-head-model.js:8-12; deck/multi-head.js (percent readout)
theorem normalized (query : Fin 3) (right : Bool) :
    total query right = 10 ∧
    percent query 0 right + percent query 1 right + percent query 2 right = 100 := by
  exact (by decide : ∀ (q : Fin 3) (r : Bool), total q r = 10 ∧
    percent q 0 r + percent q 1 r + percent q 2 r = 100) query right

-- “One favors ‘Robots’ and the other ‘crates’” for the query “carry”.
-- code: deck/multi-head-model.js:5-12
theorem carry_favorites :
    percent 1 0 false = 70 ∧ percent 1 1 false = 20 ∧ percent 1 2 false = 10 ∧
    percent 1 0 true = 10 ∧ percent 1 1 true = 20 ∧ percent 1 2 true = 70 := by decide

-- The model clamps at sentence boundaries, rather than wrapping around.
-- code: deck/multi-head-model.js:6-7
theorem boundary_favorites :
    percent 0 0 false = 70 ∧ percent 0 1 true = 70 ∧
    percent 2 1 false = 70 ∧ percent 2 2 true = 70 := by decide
