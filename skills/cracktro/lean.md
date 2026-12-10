# Verify slide math with Lean

Load when a simulator, evidence panel, tooltip, data slide or story ledger shows
a formula, threshold, rate, ratio, projection or any number derived from other
numbers. Use [Lean 4](https://lean-lang.org/) to formalize the claim and check a
proof, so the math on the slide is verified rather than only plausible.

## What to formalize

- **Simulator formulas** (`simulator.md`, `simulation/SKILL.md`): each formula
  shown with `CracktroDeck.explain`/`math`, and each threshold or regime claim
  the slide teaches (for example "at or above 1, the backlog grows"). Encode the
  model's `step` rule as a Lean definition and prove the claim about it.
- **Evidence math**: every `math` in a node tooltip or Show evidence panel, and
  every derived figure in a story ledger (`derived_from`, `story-evidence.md`) or
  refresh plan (`data-refresh.md`): totals, shares, medians, growth, rates per
  run, before/after deltas. Prove the formula and its arithmetic on the
  baseline values (for example that 9 of 12 is 75%, or that a share stays in
  0 to 100%).
- Skip pure counts copied from a query: Lean checks math, not data. The query in
  `refresh/<slug>.md` stays the source of the count.

## How

1. Write one companion file per slide, `<slide-id>.lean`, kept with the slide's
   sources (next to its refresh plan or story dossier), never loaded by the deck
   or published as a runtime dependency.
2. State assumptions as hypotheses and definitions in plain names that match the
   slide's variables. Write each claim as a `theorem` with a one-line comment
   quoting the slide or caption it backs.
3. Prove it. Core Lean tactics (`omega`, `decide`, `simp`) cover most integer
   and threshold claims; use a Lake project with Mathlib only when the claim needs
   real numbers, limits or probability.
4. Check it: `lean <slide-id>.lean` (or `lake env lean <file>` in a Mathlib
   project) exits 0 with no warnings. Never use `sorry`, `admit`, `native_decide`
   or an unproved `axiom`.
5. When a refresh changes a baseline value, update the matching theorem and
   recheck it in the same change. In a story ledger, name the file in the
   derived entry's optional `proof` field.

```lean
-- "Below 1, capacity can catch up; at or above 1, the backlog grows."
def nextBacklog (backlog arrivals capacity : Nat) : Nat :=
  backlog + arrivals - capacity

theorem backlog_grows (b a c : Nat) (h : a > c) : nextBacklog b a c > b := by
  unfold nextBacklog; omega

theorem backlog_catches_up (b a c : Nat) (h : a ≤ c) : nextBacklog b a c ≤ b := by
  unfold nextBacklog; omega

-- "9 of 12 pull requests merged (75%)"
theorem merged_share : 9 * 100 / 12 = 75 := by decide
```

## Honest wording

A proof establishes only the encoded statement. Say what was proved (the
formula, the threshold, the arithmetic), keep model assumptions visible, and do
not present a proved identity as proof that an illustrative or stochastic model
matches reality, or that a measured number is correct. If Lean or a required
library is unavailable, report the claim as unverified instead of implying it
was proved, and list it separately from checks that passed.
