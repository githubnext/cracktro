---
keywords: ADX query intent, KQL verification, measurement contract, AST lineage, denominator, mutation testing, metamorphic testing, StormEvents, Kusto.Language, SQL
---

# Does the query measure the claim?

## First read

**Write the contract before reading or writing the implementation.** This
includes reviews of an existing query, even when the request names its path.

1. Check source access and privacy rules. In the first read batch use only
   instructions, the question, independent definitions and reviewed schema.
   Do not open, search or preview candidate queries, builders, dashboard
   exports or results in parallel with these inputs.
2. Record the [contract](#one-contract-per-active-id), [competing interpretations](intent-validation.md#resolve-material-ambiguity)
   and independently expected rows for a distinguishing example in the plan or permitted
   private evidence. For analysis without storage, state a shareable version
   **before** the next tool call. No golden query needed.
3. Only then open the candidate in a separate batch. In a delegated review,
   put this ordering in the kickoff; give the reviewer the question and
   schema, not the query text. If the implementation was already visible
   (e.g. pasted inline), disclose that the review was not blind. Ground the
   contract in independent requirements and flag any missing definitions
   rather than inferring intent from the query. Keep this brief out of the
   later [blind reconstruction](intent-validation.md#reverse-translation).

## Before execution

**Mutate query text, never a production database.** Before running the
original or **any** variant, confirm the effective target and review the
entire composed request for side effects, including nested statements,
functions and plugins. A `SELECT` prefix, successful binding or planned
rollback is not a safeguard. If the target, authorization or read-only
behavior is uncertain, **do not execute**. Mark execution unverified.

- Existing sources: only authorized, bounded, read-only queries, including
  reviewed mutations. Prefer an enforced read-only connection. No writes,
  DDL, temporary objects, fixture loads, settings changes or cleanup.
- [Fixture setup and teardown](query-fixtures.md): create databases and load
  invented data only on a verified, isolated local-only deployment. Never
  use a production copy or fall back to a configured live connection.

Apply the source's access and privacy rules first. For [ADX](../adx-dashboard.md#1-tools-and-access)
use the checker below. For authorized SQL or other analytical pipelines use
the same checks with the dialect's binder, execution plan or transformation
graph where supported. This grants no new access. [CAO](../cao-mining.md)
remains named, read-only queries only: no raw SQL, custom queries or injected
fixtures. Check exposed contracts and downstream transforms; mark inaccessible
internals unverified.

Map each concept to the relevant tables, columns, types and keys in the reviewed schema.
Do not assume a timestamp, identity, status column, dashboard or even a join.
For standalone KQL, use the final query text directly; for dashboard queries,
first resolve the [bindings and base views](../adx-dashboard.md#3-bind-parameters-and-the-time-window).

Use synthetic names and invented rows in shared examples. Remove identifying
labels, source IDs, links, private schema names and distinctive combinations
of filters or counts. Do not copy a production query and merely rename its tables.

## One contract per active ID

Record or link in the [refresh plan](../data-refresh.md). Explain N/A rows.
Per material rule: stable ID across lineage, fixtures and claims + provenance:
**explicit** (request/clarification), **authoritative** (definition/version),
**derived** (parent IDs and reasoning), **assumed** (agent choice and impact)
or **unresolved** (alternatives and deciding evidence). Split mixed rules.
Never promote assumptions to requirements.

| Field | Specify independently |
|---|---|
| Purpose | Original question, intended decision, proposed slide claim or diagnostic use, supported interpretation and limits |
| Metric | Definition, business meaning and units. Required precision, exact vs estimated, acceptable approximation error and why |
| Population and comparison | Target and comparison populations, inclusion, exclusions, unmatched rows and nulls, baseline period/value and comparability |
| Time | Event or other clock, zone, UTC `[start, end)`, reference instant, lag, completeness and partial periods |
| Grain | Unit of observation, dimensions, output grain, group and join keys, multiplicity, deduplication, ties, ranking and limits |
| Numerator and denominator | Eligibility for each, excluded states, absent vs explicit zero cells, aggregation, weighting and why pooling is valid |
| Consumer | Ordered output names and types, order consumed, derived calculations and how to read the result |
| Evidence | Labelled inputs, independently expected complete rows, applicable result relations, distinguishing mutation, runnable command, assumptions still unverified |

For material claims, [classify the intended inference](../statistical-validity.md#classify-before-selecting-checks)
here. Distinguish observation grain from independent units. Plan consequential
alternatives before results; give new query variants their own IDs and checks.

Inventory standalone queries, dashboard views, adaptations, reconciliations and diagnostics, even
without a slide citation. Compare IDs with contracts, final queries, mutations
and fixture evidence **before** building maps that could hide duplicates.
Fail on duplicate, missing, stale or newly uncontracted IDs, not just different
counts. Keep blocked queries or tiles in a separate list with reasons, never in tested
totals or as zero. A blocked required source blocks the claim.

## Four separate checks

Apply [intent validation](intent-validation.md) throughout. A wrong contract can pass its own tests.

1. **Composition.** Replay the real builders, bindings, base views, exclusions
   and suffixes. Check exactly the query to be sent. Record any reconstructed
   inputs and the uncovered differences. A tile hash omits adaptations; even
   an exact match only proves identity, not intent. Keep exports, sensitive
   KQL, schemas, identities, diagnostics and connection details out of public
   artifacts. Use ignored, unserved scratch or an authorized private runbook.
   Freeze the final composition for [reverse translation](intent-validation.md#reverse-translation).
2. **Static analysis.** For KQL run the [Kusto.Language checker](#static-batch-manifest)
   wherever supported against a reviewed, closed schema. Check diagnostics,
   bindings and output types. [Trace the effective paths](#trace-population-and-grain)
   against the contract. [Compare both directions](intent-validation.md#compare-both-directions)
   after reconstruction. Parsing and binding never prove intent.
3. **Behavior.** Use [synthetic micro-databases](query-fixtures.md) to compare
   complete rows to independent expectations. Detect at least one well-typed,
   same-shape query mutation per ID. [Contrast nearby definitions](query-fixtures.md#contrastive-fixtures)
   for consequential measures. Test applicable [metamorphic relations](query-fixtures.md#metamorphic-relations)
   by transforming inputs to the unchanged final query. Shrink failures.
   Either approved fixture execution or a bounded offline model of the actual
   clauses can satisfy this check. Reject unmodelled variants and report the
   model's bounds. If neither method covers a case, mark its behavior
   **unverified**. Report engine execution separately as **unverified** when
   only the model ran.
4. **Arithmetic and runtime.** Use [Lean](../lean.md) for derived formulas
   under explicit assumptions. Separately [trace the claim](intent-validation.md#trace-the-claim)
   through the actual result and its consumers. Even pure counts need checks 1–3. Follow
   the source's read-only refresh rules for live evidence. For [ADX batches](../adx-refresh.md#compose-query-validate-replace),
   only approved matching live tile results are **reproduced**;
   reconciled adaptations are **derived**. Report each unavailable check as
   **unverified**, not passed. Keep the last approved snapshot on failure.

## Trace population and grain

For each material query, walk the bound abstract syntax tree (AST) or equivalent
graph. Keep a short table or annotated pipeline in the query evidence:

`branch/operator | input → output grain | rows retained, lost or multiplied | expressions and resolved sources | contract finding`

1. Start at **each consumed output**. Follow expression dependencies backwards
   through aggregates, both join sides, `project`, `extend`, aliases, `let`
   bindings and views to source observations. Resolve names by scope and symbol,
   not spelling (e.g. `NameReference.ReferencedSymbol` and `code.Globals.GetTable`
   for source columns in a deck-specific `ParseAndAnalyze` check). Record
   table/column identities and types, including dependencies that control
   row membership but never appear in the output.
   Trace numerator and denominator separately.
2. Walk forward along those paths. At **each operator**, record what one row
   means before and after, even when unchanged. Compare the actual eligibility
   predicates, keys, weights and information lost with the contract. A `where`
   in an unused binding has no effect; one on the wrong branch may leave the
   denominator unfiltered. Filtering after aggregation cannot recover lost detail.
3. Check the following hazards where applicable. For anything the manifest
   cannot establish, require explicit review or a deck-specific tree check.
   Record unresolved symbols, assumptions and uncovered semantics as unverified.

| Check | KQL failure to rule out |
|---|---|
| Keys and multiplicity | Omitted join kind means `innerunique`: left keys are deduplicated. Check uniqueness, fan-out and unmatched rows on both sides. A right-column `where` after `leftouter` can drop unmatched rows; filtering inside the right input still retains them. |
| Observation unit | `mv-expand` can multiply a parent or drop it for an empty array. Locate deduplication and check which identity survives. |
| Aggregation | Trace grouping dimensions and weights. Averaging group means weights groups equally; pool sums and counts for an observation mean. Filtering to successes before counting attempts loses denominator rows. |
| Clock and alignment | Distinguish event time from ingestion time, lateness and as-of cutoff. `between` includes both ends. Check UTC `[start, end)`, rolling vs calendar periods, bin origins and partial edges. |
| Missingness and precision | Grouped summaries omit missing buckets. Distinguish absent, null, unavailable, confirmed zero and division by zero. `dcount` estimates; never replace exact `count_distinct` on an optimizer hint. |
| Selection | Check sort keys, ranking scope, ties and truncation **before** later totals. `arg_max` alone need not choose a particular tied row; require a justified secondary rule or show all ties give the same answer. |

## Static batch manifest

Build the [offline checker](../adx-refresh.md#offline-kql-checker) once.
Have a reviewed offline builder emit JSON **data**, not a script to execute
or scrape. This example uses the [two synthetic tables](../adx-refresh.md#offline-kql-checker)
in that guide. The claim is the mean of nonnegative readings in enabled
categories, with one category match per reading. Replace the schema, KQL,
contract and fixtures together for a different measurement.

```json
{
  "active": ["mean-reading"],
  "queries": [{"id":"mean-reading","kql":"Measurements | where Reading >= 0.0 | join kind=inner (Categories | where Enabled) on CategoryId | summarize Mean = avg(Reading) | take 1"}],
  "contracts": [{
    "id":"mean-reading", "output":["Mean:real"],
    "sources":["Measurements","Categories"], "filters":[["Reading"],["Enabled"]],
    "joins":["inner"], "aggregates":["avg"]
  }],
  "mutations": [{"id":"mean-reading","before":">= 0.0","after":"> 0.0"}],
  "evidence": ["mean-reading"]
}
```

```sh
dotnet <skill-dir>/adx/kql-check/bin/Release/net8.0/KqlCheck.dll \
  --manifest .cracktro-work/adx/batch.json --schema .cracktro-work/adx/schema.json
```

For example, label readings `0` and `4` in an enabled category as eligible;
exclude `-1` there and `8` in a disabled category. Expect `Mean=2`; the
well-typed mutation drops zero and returns `Mean=4`. No date filter is needed.

Supply one primary mutation per ID with a unique literal anchor. Generate
`evidence` from actual fixture IDs, not by copying `active`; the checker tests
ID coverage, **not** whether those tests ran. Run the behavioral suite too.
It must use the same final text and mutation. Keep extra mutations in that suite.

`output` lists ordered `name:type` pairs. For the baseline, list in syntax-tree
order, retaining repetitions: direct bound table references (`sources`), one
array of bound column references per `where` (`filters`), `join` kinds
(`innerunique` if omitted), and aggregate function names (`aggregates`).
These checks do not prove provenance through aliases, predicate values, join
keys or reachability. Add deck-specific tree checks for those rules as needed.
Both variants must bind without errors and have the declared closed shape.
Failures identify the zero-based `active` index and variant; exit `1` for
violations, `2` for invalid inputs or missing analysis. Static success is not
KQL execution or permission to query.

## Evidence on refresh

Use the existing [refresh plan](../data-refresh.md), not a second manifest.
In §4 link the stable, non-sensitive ID to the original intent, requirement
provenance, resolved and unresolved ambiguities (decision and source), and
final composition revision. In §6 record or link, per ID:

- Frozen reconstruction, independence limits and [requirement table](intent-validation.md#compare-both-directions)
  linking discrepancies to distinguishing fixtures.
- Lineage and grain findings, schema and key assumptions, unresolved paths.
- Fixture purposes and expected vs actual rows, relations exercised and
  outcomes, mutations detected or missed, minimized counterexamples.
- Replay command, checker and behavioral method (engine vs bounded model),
  coverage limits, unsupported semantics and separate outcomes for the four checks.
- Final supported claim or withheld use, remaining assumptions and limitations,
  affected consumers and any change from the proposed claim.

Link shared [statistical findings](../data-refresh.md#statistical-review-on-refresh)
by claim ID. Passing all four checks does not establish generalizability.

Keep sensitive details only where the source policy permits. On refresh,
invalidate affected findings and rerun the relevant checks for material changes
to the question, metric definition, population, composition (including bindings),
schema assumptions, downstream calculation, visualization or narrative claim.
Headline-only change: recheck claim, reuse unaffected fixtures. Denominator
change: revisit every dependent comparison. Reuse evidence only while its
assumptions hold. Recheck the current composition and
validate each new batch; past fixture results never verify fresh data.

## Decide discrepancies explicitly

**A demonstrated contradiction blocks the affected claim.** Unavailable
verification stays **unverified**. Check fixture assumptions and relation
preconditions before blaming the query. Record intended rule, observed rows
and decision for each mismatch. Never regenerate expected answers from the
implementation. These synthetic cases illustrate the options:

| Intended rule | Observed behavior | Decision |
|---|---|---|
| Only rows with a qualifying lookup match count | Filtering the right side of a left join retains unmatched left rows. | **Narrow the claim** to describe all retained rows, or require a qualifying match in the query. Correct both host and member descriptions. |
| Every mature cohort contributes its size | An eligible cohort with no returns has no offset row; pooling drops its denominator. | **Fix the query**: construct eligible cohort/offset cells first; fill confirmed no-returns with zero, not unavailable observations. |
| Latest event determines outcome | Equal timestamps let `arg_max` select different outcomes. | **Withhold** until a justified secondary key or explicit tie policy resolves both input orders. |
| Count each entity's events once | Two ranked labels each match the same entity; its events appear twice. | **Fix the query**: deduplicate at entity grain before joining events, then reconcile to a control. |

Narrowing? Record original → supported claim, reason and limits. Recheck
every affected consumer; don't mark the original satisfied. Link the
checks from the host and member layouts and [upgrade the workspace](../workspaces.md)
to a reviewed release; do not patch the installed skill.

## Public StormEvents exercise

**Synthetic brief:** “How common was hail in January 2007?” Event mix,
days or states? If event mix, should adding a flood lower the share?

**Resolved contract `hail-share`**, before composition:

- `R1` **explicit** (invented clarification): “Show hail's share of hail
  and thunderstorm wind reports on one slide. No comparison.”
- `R2` **authoritative** (synthetic reporting definition v1): one event per
  row, including duplicates. `StartTime` in `[2007-01-01, 2007-02-01)` UTC.
- `R3` **derived** from R1–R2: hail / both types, equal event weights.
  One exact row `HailEvents:long, Eligible:long`; zero eligible → undefined share.
- `A1` **assumed** for fixture only: complete reporting. Otherwise missing
  dates needn't be idle.

**Minimal F1**, state A, midnight UTC: Jan 1 Hail, Jan 2 Thunderstorm Wind,
Jan 3 Flood. Label before execution. [Four SQLite queries](kql-check.test.mjs)
all return valid integer pairs:

| Fraction sought | Count hail-bearing units | Denominator | Expected pair |
|---|---|---|---|
| Selected events that are hail | Hail rows | Hail and wind rows | (1, 2) |
| All events that are hail | Hail rows | All rows including flood | (1, 3) |
| Days containing hail | Distinct UTC dates with hail | All 31 complete calendar days, not just event days | (1, 31) |
| States experiencing hail | Distinct states with hail | Distinct states with any event, not a roster of all states | (1, 1) |

Remove hail → all zero. Remove wind → selected ties states. Remove flood →
event definitions agree. Hail + flood alone separates those two (1/1 vs 1/2).
Duplicate hail → 2/3 selected, 2/4 overall; days and states unchanged.

**Blind reconstruction** (illustrative, before revealing R1–R3):
“Of January UTC starts filtered to hail and thunderstorm wind, what share
were hail? Each row counts once. Pooled type counts tell us event mix,
not days, states, risk or reporting completeness.”

**Lineage of the composed `tile-by-type` plus suffix:**

| Path | Population and grain |
|---|---|
| `Samples.StormEvents` → `WindowStorms` | One event per row. `StartTime:datetime` in `[2007-01-01, 2007-02-01)` UTC, not ingestion time. |
| `TypedStorms` | Same grain; `EventType:string` in the two bound types. Both filters reach the counted rows. No join or deduplication. |
| `count() by EventType` → sort → `take 10` | One row per observed type. At most two, so the cap cannot drop a group. |
| `extend Hail` → ungrouped `summarize` → `take 1` | Per type, `Hail` is `Events` for hail, else zero. `HailEvents ← sum(Hail)` counts hail observations; `Eligible ← sum(Events)` pools **all** surviving event counts, not groups. One row even for empty input (both sums zero). |

**After unblinding**, compare tile and rivals:

| Requirement | Intended meaning | Observed meaning | Evidence | Verdict |
|---|---|---|---|---|
| R1 | Selected event mix | One pooled share | Type counts summed before division | satisfied |
| R2 | January starts, once per event | Half-open UTC window, no loss from cap | `WindowStorms`; at most two types before `take 10` | satisfied |
| R3 | Hail over both types | One hail, two eligible | `TypedStorms` and sums; F1 (1, 2) | satisfied |
| R3, all-events rival | Select two types | No type restriction | Flood enters denominator; F1 (1, 3) | missing |
| X1, state rival | Equal event weights | One vote per observed state | Distinct state collapses all three rows; F1 (1, 1) | additional |

**Wrong contract.** “All events” passes its own checks: flood changes
(1, 2) to (1, 3) as predicted. Even its mutation test passes: adding the
two-type restriction gives (1, 2), correctly rejected *under that contract*.
But R1 requires (1, 2) unchanged. Fix the reading and tests before the code.

**Right query, wrong headline.** Chart: 1/2 = 50%, passes R1–R3. Block
“Half of January's events were hail”: flood makes that 1/3. Headline:
**“Hail made up half the selected reports (1 hail, 1 thunderstorm wind).”**
Label synthetic January 2007 UTC; match legend and notes.

### Implementation regression

**Label before running.** Dates below denote UTC midnight. The labels, not
the query, give one numerator and three eligible observations: `[(1, 3)]`.

| Date | Type | Contribution | Mistake exposed |
|---|---|---|---|
| 2006-12-31 | Hail | Neither | Missing lower bound |
| 2007-01-01 | Hail | Both | Exclusive start |
| 2007-01-02 | Thunderstorm Wind (two identical rows) | Denominator twice | Deduplication or counting groups |
| 2007-01-03 | Flood | Neither | Missing type filter |
| 2007-02-01 | Hail | Neither | Inclusive end |

**Mutation.** `startofday(EventType)` fails binding (`KS107`), so it does
not count. Change `Eligible = sum(Events)` to `Eligible = sum(Hail)`.
Even as the baseline it passes the manifest's tree and type checks: same
sources, filters, aggregate names and shape. But the denominator now follows
the numerator's conditional path. The model returns `[(1, 1)]`.

**Metamorphic tests.** Start with the three eligible rows. Reverse them,
add a flood or add hail exactly at the end, separately. Each complete row
must remain exactly `(1, 3)`; a difference suggests order dependence or a
leaking filter. Append one in-window wind event instead: no deduplication
or truncation occurs, so the exact change must be `(0, +1)`. The mutant
gives `(0, 0)` change. Shrink the base to just hail, then to empty. The
smallest failing pair is `[] → [one wind]`: expected `(0, 0) → (0, 1)`,
mutant `(0, 0) → (0, 0)`. No division or live result needed.

From the upstream root run the [fixture tests](kql-check.test.mjs) with Node.
For static coverage too, build with .NET SDK 8+ and the approved pinned
package from a NuGet feed or cache. No ADX access, private inputs, deck or
browser required.

```sh
node --test skills/cracktro/adx/kql-check.test.mjs
dotnet build skills/cracktro/adx/kql-check/KqlCheck.csproj -c Release
CRACKTRO_KQL_CHECK_TEST=1 node --test skills/cracktro/adx/kql-check.test.mjs
```

Node executes the four F1 interpretations in local in-memory SQLite and
compares the selected counts to the bounded KQL model. The model covers only
this fixed pipeline, ISO dates and small counts with the two denominator
choices. Node skips the two .NET checks without opt-in. Require no skips for
the full exercise. Neither path executes KQL or verifies live data.

## Sources and how to use them

- [Microsoft, Kusto.Language semantic analysis](https://learn.microsoft.com/en-us/kusto/api/netfx/kusto-language-parse-queries): inspect bound symbols, not just tokens.
- [Buneman, Khanna & Tan, *Why and Where* (2001)](https://doi.org/10.1007/3-540-44503-X_20): separate why rows exist from where values originate.
- [Intent validation research](intent-validation.md#research-behind-the-procedure): ambiguity, explanations, discriminating test suites and independent review.
- [*X-Data: Generating Test Data for Killing SQL Mutants* (2010)](https://ieeexplore.ieee.org/document/5447862/): choose rows that expose plausible wrong joins or filters.
- [Chen, Cheung & Yiu, *Metamorphic Testing* (1998)](https://arxiv.org/abs/2002.12543): derive follow-up inputs from required result relationships.
- [Claessen & Hughes, *QuickCheck* (2000)](https://doi.org/10.1145/357766.351266): express properties and generate inputs satisfying their preconditions.
- [He et al., *VeriEQL* (2024)](https://arxiv.org/abs/2403.03193): state integrity constraints and bounds; passing examples are not an equivalence proof.
