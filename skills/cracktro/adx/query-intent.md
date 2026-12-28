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
2. Record the [contract](#one-contract-per-active-id) and independently
   expected rows for a distinguishing example in the plan or permitted
   private evidence. For analysis without storage, state a shareable version
   **before** the next tool call. No golden query needed.
3. Only then open the candidate in a separate batch. In a delegated review,
   put this ordering in the kickoff; give the reviewer the question and
   schema, not the query text. If the implementation was already visible
   (e.g. pasted inline), disclose that the review was not blind. Ground the
   contract in independent requirements and flag any missing definitions
   rather than inferring intent from the query.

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

Start from the questions, slide copy and diagnostic needs. Put the contract
in the [refresh plan](../data-refresh.md) or reference a shared one by ID.
Fill every row; explain inapplicable fields.

| Field | Specify independently |
|---|---|
| Claim and consumer | Question, slide or diagnostic, ordered output names and types, units, exact vs estimated values, order consumed |
| Population | Inclusion, exclusions, unmatched rows and nulls. For time-based measures: which clock, UTC `[start, end)`, lag and partial periods |
| Grain | What counts once, group and join keys, multiplicity, deduplication, ties, ranking and limits |
| Numerator and denominator | Which eligible rows or groups contribute to each, excluded states, absent vs explicit zero cells, weighting and why pooling is valid |
| Evidence | Labelled inputs, independently expected complete rows, applicable result relations, distinguishing mutation, runnable command, assumptions still unverified |

Inventory standalone queries, dashboard views, adaptations, reconciliations and diagnostics, even
without a slide citation. Compare IDs with contracts, final queries, mutations
and fixture evidence **before** building maps that could hide duplicates.
Fail on duplicate, missing, stale or newly uncontracted IDs, not just different
counts. Keep blocked queries or tiles in a separate list with reasons, never in tested
totals or as zero. A blocked required source blocks the claim.

## Four separate checks

1. **Composition.** Replay the real builders, bindings, base views, exclusions
   and suffixes. Check exactly the query to be sent. Record any reconstructed
   inputs and the uncovered differences. A tile hash omits adaptations; even
   an exact match only proves identity, not intent. Keep exports, sensitive
   KQL, schemas, identities, diagnostics and connection details out of public
   artifacts. Use ignored, unserved scratch or an authorized private runbook.
2. **Static analysis.** For KQL run the [Kusto.Language checker](#static-batch-manifest)
   wherever supported against a reviewed, closed schema. Check diagnostics,
   bindings and output types. [Trace the effective paths](#trace-population-and-grain)
   against the contract. Parsing and binding never prove intent.
3. **Behavior.** Use [synthetic micro-databases](query-fixtures.md) to compare
   complete rows to independent expectations. Detect at least one well-typed,
   same-shape query mutation per ID. Test applicable [metamorphic relations](query-fixtures.md#metamorphic-relations)
   by transforming inputs to the unchanged final query. Shrink failures.
   Either approved fixture execution or a bounded offline model of the actual
   clauses can satisfy this check. Reject unmodelled variants and report the
   model's bounds. If neither method covers a case, mark its behavior
   **unverified**. Report engine execution separately as **unverified** when
   only the model ran.
4. **Arithmetic and runtime.** Use [Lean](../lean.md) for derived formulas
   under explicit assumptions. Even pure counts need checks 1–3. Follow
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
In §4 link the stable, non-sensitive ID to the contract and final composition
revision. In §6 record or link, per ID:

- Lineage and grain findings, schema and key assumptions, unresolved paths.
- Fixture purposes and expected vs actual rows, relations exercised and
  outcomes, mutations detected or missed, minimized counterexamples.
- Replay command, checker and behavioral method (engine vs bounded model),
  coverage limits, unsupported semantics and separate outcomes for the four checks.

Keep sensitive details only where the source policy permits. On refresh,
invalidate affected findings and rerun the relevant checks when composition
(including bindings), schema assumptions, metric definition or material
downstream transforms change. Reuse fixtures, expectations and evidence only
where their dependencies still hold. Recheck the current composition and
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

Recheck affected claims after a decision. In consumer workspaces, link the
checks from the host and member layouts and [upgrade the workspace](../workspaces.md)
to a reviewed release; do not patch the installed skill.

## Public StormEvents exercise

**Contract `hail-share`.** Return the two exact counts needed for January
2007's hail share among hail and thunderstorm wind events. Count every
eligible observation once, including identical rows. One output row,
`HailEvents:long, Eligible:long`; zero eligible means no defined share.

**Lineage of the composed `tile-by-type` plus suffix:**

| Path | Population and grain |
|---|---|
| `Samples.StormEvents` → `WindowStorms` | One event per row. `StartTime:datetime` in `[2007-01-01, 2007-02-01)` UTC, not ingestion time. |
| `TypedStorms` | Same grain; `EventType:string` in the two bound types. Both filters reach the counted rows. No join or deduplication. |
| `count() by EventType` → sort → `take 10` | One row per observed type. At most two, so the cap cannot drop a group. |
| `extend Hail` → ungrouped `summarize` → `take 1` | Per type, `Hail` is `Events` for hail, else zero. `HailEvents ← sum(Hail)` counts hail observations; `Eligible ← sum(Events)` pools **all** surviving event counts, not groups. One row even for empty input (both sums zero). |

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

Node models only this fixed pipeline, ISO dates and small counts with the
two denominator choices. It skips the two .NET checks without opt-in. Require
no skips for the full exercise. Neither path executes KQL or verifies live data.

## Sources and how to use them

- [Microsoft, Kusto.Language semantic analysis](https://learn.microsoft.com/en-us/kusto/api/netfx/kusto-language-parse-queries): inspect bound symbols, not just tokens.
- [Buneman, Khanna & Tan, *Why and Where* (2001)](https://doi.org/10.1007/3-540-44503-X_20): separate why rows exist from where values originate.
- [Zhong et al., *Semantic Evaluation for Text-to-SQL with Distilled Test Suites* (2020)](https://arxiv.org/abs/2010.02840): use several discriminating databases; here contract labels replace a reference query.
- [*X-Data: Generating Test Data for Killing SQL Mutants* (2010)](https://ieeexplore.ieee.org/document/5447862/): choose rows that expose plausible wrong joins or filters.
- [Chen, Cheung & Yiu, *Metamorphic Testing* (1998)](https://arxiv.org/abs/2002.12543): derive follow-up inputs from required result relationships.
- [Claessen & Hughes, *QuickCheck* (2000)](https://doi.org/10.1145/357766.351266): express properties and generate inputs satisfying their preconditions.
- [He et al., *VeriEQL* (2024)](https://arxiv.org/abs/2403.03193): state integrity constraints and bounds; passing examples are not an equivalence proof.
