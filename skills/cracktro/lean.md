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
  For [2D physics](simulator-physics.md#pairing-physics-with-lean-and-mathml), import
  `Physics2D` and reuse the generated `CracktroPhysics2D.laws` formulas instead
  of transcribing the engine's arithmetic.
- **Evidence math**: every `math` in a node tooltip or Show evidence panel, and
  every derived figure in a story ledger (`derived_from`, `story-evidence.md`) or
  refresh plan (`data-refresh.md`): totals, shares, medians, growth, rates per
  run, before/after deltas. Prove the formula and its arithmetic on the
  baseline values (for example that 9 of 12 is 75%, or that a share stays in
  0 to 100%).
- Skip pure counts copied from a query: Lean checks math, not data. The query in
  `refresh/<slug>.md` stays the source of the count.
- **Data refresh**: every refresh revalidates the slide's theorems on the new
  values and rechecks that the wording still matches them
  (`data-refresh.md` "Formalize refresh math in Lean").

## How

1. Write one companion file per slide, `<slide-id>.lean`, kept with the slide's
   sources (next to its refresh plan or story dossier), never loaded by the deck
   or published as a runtime dependency.
2. State assumptions as hypotheses and definitions in plain names that match the
   slide's variables. Write each claim as a `theorem` with a one-line comment
   quoting the slide or caption it backs, and a `-- code:` comment naming the
   `path:line` of the code that computes or renders it (refresh script,
   `deck.js` simulator `step`, the `math` source string). Define each formula
   once as a Lean `def` that mirrors that code, then prove claims about the
   `def`, not about a hand-copied result.
3. Prove it. Core Lean tactics (`omega`, `decide`, `simp`) cover most integer
   and threshold claims; use a Lake project with Mathlib only when the claim needs
   real numbers, limits or probability.
4. Check it: `lean <slide-id>.lean` (or `lake env lean <file>` in a Mathlib
   project) exits 0 with no warnings. Never use `sorry`, `admit`, `native_decide`
   or an unproved `axiom`.
5. Run the consistency review below; a proof that passes but disagrees with the
   intent or the code is a failed check.
6. When a refresh changes a baseline value, a formula or its code, update the
   matching theorem, recheck it and repeat the review in the same change. In a
   story ledger, name the file in the derived entry's optional `proof` field.

```lean
-- intent: "Below 1, capacity can catch up; at or above 1, the backlog grows."
-- code: deck/sim-backlog.js:42 (step: backlog = Math.max(0, backlog + arrivals - capacity))
def nextBacklog (backlog arrivals capacity : Nat) : Nat :=
  backlog + arrivals - capacity

theorem backlog_grows (b a c : Nat) (h : a > c) : nextBacklog b a c > b := by
  unfold nextBacklog; omega

theorem backlog_catches_up (b a c : Nat) (h : a ≤ c) : nextBacklog b a c ≤ b := by
  unfold nextBacklog; omega

-- intent: "9 of 12 pull requests merged (75%)"
-- code: refresh/merges.mjs:30 (Math.round(merged * 100 / total))
def roundedShare (part whole : Nat) : Nat := (part * 200 + whole) / (2 * whole)

theorem merged_share : roundedShare 9 12 = 75 := by decide
theorem share_le_100 (p w : Nat) (h : p ≤ w) (hw : 0 < w) : roundedShare p w ≤ 100 := by
  have := (Nat.div_lt_iff_lt_mul (by omega : 0 < 2 * w)).2 (by omega : p * 200 + w < 101 * (2 * w))
  unfold roundedShare; omega
```

## Review intent, Lean and code

A Lean proof is only as good as its match to what the slide says and what the
deck computes. After the proof checks, read three artifacts side by side and
confirm they state the same math:

- **Intent**: the claim the audience reads, in the caption, tooltip `text` and
  `math`, evidence `note`, speaker notes and story ledger `claim`/`value`.
- **Lean**: the `def`s, hypotheses and `theorem` statements (not the tactics).
- **Code**: the JavaScript or query that produces the number on screen
  (`refresh/*.mjs`, `deck.js` simulator `step`, the `CracktroDeck.math` source,
  hard-coded baselines in `deck.js` and `slides.md`).

Check each item and fix every mismatch before shipping:

1. **Variables**: each slide variable maps to one Lean name and one code
   identifier with the same meaning and units (count vs percent vs fraction,
   per run vs per day, seconds vs minutes). Write the mapping in the Lean
   comments when names differ.
2. **Formula**: same operands, operators and order. Model the code's integer
   division, rounding (`Math.round`, `toFixed`, `Math.floor`), clamping
   (`Math.max(0, …)`) and Lean's truncating `Nat` subtraction and division
   explicitly; a Lean `/` that floors does not prove a slide that rounds.
3. **Boundaries**: strict vs non-strict comparisons agree (`>` vs `≥`, "at or
   above"), and the edge cases the code handles (zero denominator, empty set,
   even-length median, first run without a baseline) are either proved or
   excluded by a stated hypothesis that the slide also states.
4. **Values**: the baseline numbers in the theorem equal those in the code,
   the slide text and the ledger, and come from the same window and snapshot.
   Spot-check by evaluating the code and the Lean `def` on the same inputs
   (`node -e` vs `#eval`) and comparing the results.
5. **Strength**: the theorem says what the intent says, not something weaker.
   Hypotheses must be satisfiable and not contradictory (a theorem with
   `h : 0 < w` and `h' : w = 0` proves anything); a universal claim on the slide
   needs a universally quantified theorem, not one instance.
6. **Fix the owning layer**: wrong wording is fixed on the slide, a code bug in
   the code, a mis-encoding in Lean. Never weaken a theorem, add a hypothesis
   the slide does not state, or reword the slide only to make a proof pass.

Report the review with the proof results: for each formula, the intent quote,
the Lean theorem name and the code `path:line`, and whether all three agree.
List mismatches you fixed and any that remain as unverified.

## Honest wording

A proof establishes only the encoded statement. Say what was proved (the
formula, the threshold, the arithmetic), keep model assumptions visible, and do
not present a proved identity as proof that an illustrative or stochastic model
matches reality, or that a measured number is correct. If Lean or a required
library is unavailable, report the claim as unverified instead of implying it
was proved, and list it separately from checks that passed.
