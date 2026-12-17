import Std

/- One stock for one tick in exact integers. Requests are in shuffle order;
   omit rules skipped for other reasons. An unaffordable claim is skipped and
   may be followed by a fallback claim. No assumptions about fairness or the
   distribution of requests. JS stops if cumulative spending exceeds safe integers. -/
namespace Agents

-- code: skills/cracktro/engine/agents.js:115-117 (choose)
def remaining (stock : Nat) : List Nat → Nat
  | [] => stock
  | cost :: rest =>
    if stock < cost then remaining stock rest else remaining (stock - cost) rest

-- "Claims cannot increase the stock."
theorem claims_bounded (stock : Nat) (requests : List Nat) :
    remaining stock requests ≤ stock := by
  induction requests generalizing stock with
  | nil => exact Nat.le_refl _
  | cons cost rest ih =>
    rw [remaining]
    split
    · exact ih stock
    · exact Nat.le_trans (ih (stock - cost)) (Nat.sub_le stock cost)

-- code: skills/cracktro/engine/agents.js:130,156-159 (step, available and consumed)
def step (capacity available refill consumed : Nat) (requests : List Nat) : Nat × Nat :=
  let budget := min capacity (available + refill)
  let left := remaining budget requests
  (left, consumed + (budget - left))

-- "Idle runners and newly consumed slots account for the entire capped budget."
theorem stock_balance (capacity available refill consumed : Nat) (requests : List Nat) :
    let next := step capacity available refill consumed requests
    next.1 ≤ capacity ∧ consumed ≤ next.2 ∧
      next.1 + (next.2 - consumed) = min capacity (available + refill) := by
  have bound := claims_bounded (min capacity (available + refill)) requests
  dsimp only [step]
  omega

end Agents
