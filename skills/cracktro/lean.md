# Verify slide math with Lean

Load when a simulator, evidence panel, tooltip, data slide or story ledger shows
a formula, threshold, rate, ratio, projection or any number derived from other
numbers. Formalize the claim in [Lean 4](https://lean-lang.org/) and check a
proof.

## What to formalize

- **Simulator formulas** (`simulator.md`, `simulation/SKILL.md`): each formula
  shown with `CracktroDeck.explain`/`math`, and each threshold or regime claim
  the slide teaches (e.g. "at or above 1, the backlog grows"). Encode the
  model's `step` rule as a Lean `def` and prove the claim about it. For
  [2D physics](simulator-physics.md#pairing-physics-with-lean-and-mathml), import
  `Physics2D` and reuse the generated `CracktroPhysics2D.laws` formulas instead
  of transcribing engine arithmetic.
- **Evidence math**: every `math` in a node tooltip or Show evidence panel, and
  every derived figure in a story ledger (`derived_from`, `story-evidence.md`)
  or refresh plan (`data-refresh.md`): totals, shares, medians, growth, rates,
  deltas. Prove the formula and its arithmetic on the baseline values (e.g.
  9 of 12 is 75%; a share stays in 0–100%).
- **Skip** pure counts copied from a query: Lean checks math, not data.
- **Data refresh**: revalidate the theorems on new values and recheck wording
  (`data-refresh.md` "Formalize refresh math in Lean").

## How

1. One companion `<slide-id>.lean` per slide, kept with the slide's sources
   (next to its refresh plan or story dossier); never loaded by the deck or
   published.
2. Name definitions and hypotheses after the slide's variables. Each `theorem`
   gets a one-line comment quoting the slide/caption it backs and a `-- code:`
   comment naming the `path:line` that computes or renders it. Define each
   formula once as a `def` mirroring that code; prove claims about the `def`,
   not a hand-copied result.
3. Prefer core tactics (`omega`, `decide`, `simp`); use a Lake project with
   Mathlib only for reals, limits or probability.
4. `lean <slide-id>.lean` (or `lake env lean <file>`) must exit 0 with no
   warnings. Never use `sorry`, `admit`, `native_decide` or an unproved
   `axiom`.
5. Run the review below; a passing proof that disagrees with intent or code is
   a failed check.
6. When a baseline value, formula or its code changes, update and recheck the
   theorem and repeat the review in the same change. In a story ledger, name
   the file in the derived entry's optional `proof` field.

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

After the proof checks, compare side by side:

- **Intent**: caption, tooltip `text` and `math`, evidence `note`, speaker
  notes, story ledger `claim`/`value`.
- **Lean**: the `def`s, hypotheses and `theorem` statements (not tactics).
- **Code**: what produces the on-screen number (`refresh/*.mjs`, `deck.js`
  simulator `step`, `CracktroDeck.math` source, hard-coded baselines in
  `deck.js` and `slides.md`).

Fix every mismatch before shipping:

1. **Variables**: each slide variable maps to one Lean name and one code
   identifier with the same meaning and units (count/percent/fraction, per
   run/per day, s/min). Record the mapping in Lean comments when names differ.
2. **Formula**: same operands, operators and order. Model integer division,
   rounding (`Math.round`, `toFixed`, `Math.floor`), clamping
   (`Math.max(0, …)`) and Lean's truncating `Nat` subtraction/division
   explicitly; a flooring Lean `/` does not prove a slide that rounds.
3. **Boundaries**: strictness agrees (`>` vs `≥`, "at or above"); edge cases
   the code handles (zero denominator, empty set, even-length median, first run
   without baseline) are proved or excluded by a hypothesis the slide also
   states.
4. **Values**: theorem baselines equal those in code, slide text and ledger,
   from the same window and snapshot. Spot-check `node -e` against `#eval` on
   the same inputs.
5. **Strength**: the theorem says what the intent says, not something weaker.
   Hypotheses must be satisfiable (`h : 0 < w` with `h' : w = 0` proves
   anything); a universal slide claim needs a universally quantified theorem.
6. **Fix the owning layer**: wording on the slide, bugs in code, mis-encodings
   in Lean. Never weaken a theorem, add a hypothesis the slide does not state,
   or reword the slide only to make a proof pass.

Report per formula: intent quote, theorem name, code `path:line`, and whether
all three agree; list fixed and remaining mismatches.

## Honest wording

- A proof establishes only the encoded statement. Say what was proved, keep
  model assumptions visible, and never present it as proof that an
  illustrative or stochastic model matches reality or a measured number is
  correct.
- If Lean or a required library is unavailable, report the claim as
  unverified, separately from passing checks.
