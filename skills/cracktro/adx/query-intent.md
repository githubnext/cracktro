---
keywords: ADX query intent, KQL verification, database schema, measurement contract, denominator, mutation testing, synthetic fixtures, StormEvents, Kusto.Language
---

# Does the query measure the claim?

Start with [access and privacy](../adx-dashboard.md#1-tools-and-access).
Write the contract **before reading the implementation**. A valid query can
return the expected columns and feed a correct formula while measuring the
wrong population. Require both static and behavioral evidence.

Start with the question, not a particular database layout. Map each concept
to the relevant tables, columns, types and keys in the reviewed schema.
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
| Denominator | Eligible rows or groups, excluded states, absent vs explicit zero cells, weighting and why pooling is valid |
| Evidence | Labelled inputs, independently expected complete rows, distinguishing mutation, runnable command, assumptions still unverified |

Inventory standalone queries, dashboard views, adaptations, reconciliations and diagnostics, even
without a slide citation. Compare IDs with contracts, final queries, mutations
and fixture evidence **before** building maps that could hide duplicates.
Fail on duplicate, missing, stale or newly uncontracted IDs, not just different
counts. Keep blocked queries or tiles in a separate list with reasons, never in tested
totals or as zero. A blocked required source blocks the claim.

## Four separate checks

1. **Composition.** Replay the real builders, bindings, base views, exclusions
   and suffixes. Check exactly the KQL to be sent. Record any reconstructed
   inputs and the uncovered differences. A tile hash omits adaptations; even
   an exact match only proves identity, not intent. Keep exports, sensitive
   KQL, schemas, identities, diagnostics and connection details out of public
   artifacts. Use ignored, unserved scratch or an authorized private runbook.
2. **Static analysis.** Run [Kusto.Language](https://github.com/microsoft/Kusto-Query-Language/tree/master/src/Kusto.Language)
   against closed synthetic schemas. Check diagnostics, resolved sources and
   columns, closed output names/types and syntax-tree rules for filters, joins
   and estimators. Review the actual predicates, keys and operator placement.
   Record schema assumptions. Optimization hints are advisory: never replace
   exact `count_distinct` with estimated `dcount` just to clear a suggestion.
3. **Behavior.** Compare all rows, not just totals or schema, against an
   independent calculation on labelled synthetic inputs. Preserve duplicates;
   compare order when consumed, otherwise compare multisets. Run at least one
   well-typed, same-shape mutation per query and show that the answer changes
   on the same inputs. A compiler failure or an assertion that a string changed
   does not count. Use approved fixture execution or a bounded model of the
   actual clauses; no general interpreter required. Reject unsupported cases,
   state what was modelled vs executed, and enumerate small boundary spaces
   where practical. Report bounds, case counts and uncovered semantics.
4. **Arithmetic and runtime.** Use [Lean](../lean.md) for derived formulas
   under explicit assumptions. Even pure counts need checks 1–3. Follow
   [batch validation](../adx-refresh.md#compose-query-validate-replace) for
   live evidence. Only approved matching live tile results are **reproduced**;
   reconciled adaptations are **derived**. Report each unavailable check as
   **unverified**, not passed. Keep the last approved snapshot on failure.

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

## Decide discrepancies explicitly

Record intended rule, observed rows and decision for each mismatch. Never
regenerate expected answers from the implementation. These synthetic cases
illustrate three acceptable decisions:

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

From the upstream root with .NET SDK 8+ and Node, restore the approved pinned
package from a NuGet feed or cache, then run locally. No ADX access, private
inputs, deck or browser required.

```sh
dotnet build skills/cracktro/adx/kql-check/KqlCheck.csproj -c Release
CRACKTRO_KQL_CHECK_TEST=1 node --test skills/cracktro/adx/kql-check.test.mjs
```

The test composes the January tile and appends a hail-share calculation.
Among the two selected types, one hail event and two identical wind events
qualify. The start is inclusive, the end exclusive; a flood is out of scope.
Expect one row: `HailEvents=1, Eligible=3`. `startofday(EventType)` fails
binding (`KS107`). Changing `sum(Events)` to `sum(Hail)` in the denominator
still binds with the same columns, but the fixture model returns `1, 1`.
The labelled reference catches that difference. The model covers this fixed
pipeline and denominator choice only, not ADX execution. Require all three
tests to run; the default Node suite skips the two .NET checks without opt-in.
