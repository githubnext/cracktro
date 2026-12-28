---
keywords: Lean, formal verification, math, proofs, formulas, correctness
---

# Verify slide math with Lean

Prove formulas, thresholds, rates, ratios, projections and other derived
figures in [Lean 4](https://lean-lang.org/).

## What to formalize

- **Simulators** (`simulator.md`, `simulation/SKILL.md`): encode `step` as `def`.
  Prove every `CracktroDeck.explain`/`math` formula and threshold/regime claim
  ("at or above 1, the backlog grows").
  [2D physics](simulator-physics.md#pairing-physics-with-lean-and-mathml) → import
  `Physics2D`; reuse generated `CracktroPhysics2D.laws`, never transcribe arithmetic.
- **Evidence**: tooltip/Show evidence `math`, ledger `derived_from` (`story-evidence.md`),
  plan (`data-refresh.md`) totals, shares, medians, growth, rates, deltas.
  Prove formula + baseline (9 of 12 is 75%; share stays in 0–100%).
- Skip Lean for pure query counts, **not** the [query intent checks](adx/query-intent.md).
  Verify population, grouping and deduplication even for a count. Lean proves
  formulas under stated assumptions, not that KQL selected the claimed rows
  or supplied the right denominator.
- Refresh → recheck theorems and wording
  (`data-refresh.md` "Formalize refresh math in Lean").

## How

1. Keep `<slide-id>.lean` beside its plan or dossier; never load or publish it.
2. Name definitions and hypotheses after slide variables. For each `theorem`,
   quote slide/caption intent on one line and cite computing/rendering `path:line`
   in `-- code:`. Prove against one code-mirroring `def` per formula, not copied results.
3. Prefer core tactics (`omega`, `decide`, `simp`); use a Lake project with
   Mathlib only for reals, limits or probability.
4. `lean <slide-id>.lean` (or `lake env lean <file>`) must exit 0 with no
   warnings. Never use `sorry`, `admit`, `native_decide` or an unproved
   `axiom`.
5. Review below; mismatched intent or code fails even with a proof.
6. Update, recheck and review the theorem with every baseline, formula or code change.
   Cite the file in the derived ledger entry's optional `proof` field.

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

After proof, compare:

- **Intent**: caption, tooltip `text` and `math`, evidence `note`, speaker
  notes, story ledger `claim`/`value`.
- **Lean**: the `def`s, hypotheses and `theorem` statements (not tactics).
- **Code**: what produces the on-screen number (`refresh/*.mjs`, `deck.js`
  simulator `step`, `CracktroDeck.math` source, hard-coded baselines in
  `deck.js` and `slides.md`).

Fix every mismatch before shipping:

1. **Variables**: one slide variable → one Lean name → one code identifier.
   Match meaning/units (count/percent/fraction, per run/day, s/min). Names differ → comment mapping.
2. **Formula**: mirror operands, order, integer division, rounding (`Math.round`, `toFixed`, `Math.floor`),
   clamping (`Math.max(0, …)`), truncating `Nat` subtraction/division. Flooring `/` ≠ rounding.
3. **Boundaries**: match `>` vs `≥` ("at or above"). Prove zero denominator, empty set,
   even-length median, first run without baseline where handled; exclusions require visible hypothesis.
4. **Values**: match code, slide, ledger, theorem baselines, window and snapshot.
   Spot-check identical inputs via `node -e` vs `#eval`.
5. **Strength**: prove full intent. Universal claims → universal quantification.
   Require satisfiable hypotheses (`h : 0 < w` + `h' : w = 0` proves anything).
6. **Fix owning layer**: wording → slide; bugs → code; encoding → Lean.
   Never weaken theorem, add unstated hypotheses or reword solely to pass.

Report per formula: intent quote, theorem name, code `path:line`, and whether
all three agree; list fixed and remaining mismatches.

## Honest wording

- State the proved claim and model assumptions. Never claim proof validates
  measurements or an illustrative or stochastic model's realism.
- Missing Lean/library → report unverified separately from passes.
