-- intent: "With two agents, preparation still trails arrivals; with four, the review queue grows while merged output remains capped."
-- code: skills/cracktro/starter/deck/feature-simulation.js:139 (rate conversion), :168-199 (quarter-hour step), :201-211 (published state)
-- Each queue unit is 1/16 of a work-item equivalent; each transition is 15 minutes.
-- Rates are represented in hundredths of an item/hour, matching the slide's exact default rates.
def unitsPerQuarterHour (rateHundredths : Nat) : Nat :=
  (4 * rateHundredths + 50) / 100

theorem default_rates_per_quarter_hour :
    (unitsPerQuarterHour 300, unitsPerQuarterHour 125, unitsPerQuarterHour 250) = (12, 5, 10) := by
  decide

-- intent: "Preparation backlog grows by 0.5/h and merged output stays at 2.5/h."
-- code: skills/cracktro/starter/deck/feature-simulation.js:184-199, :201-211
theorem hourly_rates_from_work_units :
    (8 * 100 / 16, 40 * 100 / 16) = (50, 250) := by
  decide

structure QueueState where
  prep : Nat
  review : Nat
  merged : Nat
  deriving DecidableEq, Repr

def emptyQueue : QueueState := { prep := 0, review := 0, merged := 0 }

-- code: JavaScript unitsPerStep(rate) = Math.round(rate * 4)
def defaultStep (state : QueueState) (agents : Nat) : QueueState :=
  let arrivals := unitsPerQuarterHour 300
  let prepPerAgent := unitsPerQuarterHour 125
  let reviewCapacity := unitsPerQuarterHour 250
  let prepared := min (state.prep + arrivals) (agents * prepPerAgent)
  let prepQueue := state.prep + arrivals - prepared
  let readyForReview := state.review + prepared
  let reviewed := min readyForReview reviewCapacity
  { prep := prepQueue, review := readyForReview - reviewed, merged := state.merged + reviewed }

def oneHour (state : QueueState) (agents : Nat) : QueueState :=
  defaultStep
    (defaultStep
      (defaultStep (defaultStep state agents) agents)
      agents)
    agents

-- intent: "Two agents prepare 2.5/h: preparation still trails arrivals at 3/h, while review can keep up."
-- code: skills/cracktro/starter/deck/feature-simulation.js:184-199, :201-211
theorem two_agents_one_hour :
    oneHour emptyQueue 2 = { prep := 8, review := 0, merged := 40 } := by
  decide

-- intent: "Four agents can prepare 5/h. Preparation catches up, but review is capped at 2.5/h; its queue grows instead."
-- code: skills/cracktro/starter/deck/feature-simulation.js:184-199, :201-211
theorem four_agents_one_hour :
    oneHour emptyQueue 4 = { prep := 0, review := 8, merged := 40 } := by
  decide

-- intent: "With two agents, the preparation queue grows by 0.5 work-item equivalents per hour."
-- code: skills/cracktro/starter/deck/feature-simulation.js:184-199
theorem two_agents_keep_review_clear (prep merged : Nat) :
    defaultStep { prep := prep, review := 0, merged := merged } 2 =
      { prep := prep + 2, review := 0, merged := merged + 10 } := by
  simp [defaultStep, unitsPerQuarterHour]

-- intent: "With four agents and no preparation backlog, human review accumulates 0.5 work-item equivalents per hour."
-- code: skills/cracktro/starter/deck/feature-simulation.js:184-199
theorem four_agents_move_backlog_to_review (review merged : Nat) :
    defaultStep { prep := 0, review := review, merged := merged } 4 =
      { prep := 0, review := review + 2, merged := merged + 10 } := by
  simp [defaultStep, unitsPerQuarterHour]
