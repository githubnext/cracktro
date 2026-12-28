---
keywords: synthetic micro-databases, labelled fixtures, local SQL, datatable, mutation testing, metamorphic testing, offline KQL model, modelKql, counterexample shrinking, contrastive fixtures
---

# Test query behavior with synthetic inputs

Use for [query intent check 3](query-intent.md#four-separate-checks). Start
from the independent contract. **Never mutate production.** Prefer a disposable
local engine. Database, table or other object creation and fixture loads
**require an isolated, local-only deployment** with invented data, no production
credentials, remote sources or network exposure. Use a fresh in-memory
database or verify the actual disposable instance before setup, loading
and cleanup. A local client or `localhost` port may forward to production.
Never inherit a live connection string. If unsure, stop without writing.

On existing authorized sources, [check every variant before execution](query-intent.md#before-execution).
Only bounded, read-only queries are allowed. Inline literals in a read-only
query do not create a database. No remote setup, writes, temporary tables or
cleanup. Follow source restrictions for every variant; [CAO](../cao-mining.md)
allows named queries only, never raw SQL or custom variants.

## Synthetic micro-databases

Before inspecting results, invent the smallest legal tables that distinguish
the contract from a plausible mistake. For each fixture name that mistake,
label which observations contribute to which cells and why, and calculate
complete expected rows by hand or independent arithmetic. Keep labels out of
the query. Never derive answers from candidate output or copy its predicates
into the reference calculation.

Choose cases by risk, combining them only if a failure stays interpretable:

- Empty and singleton inputs; included vs excluded rows; duplicate events
  vs repeated identities (row count or distinct people?).
- Missing lookup matches, one-to-many and many-to-many keys (loss or fan-out?).
- Null or unavailable values, zero denominators and missing dimension
  combinations (absent cell, zero or undefined?).
- Just before, on and after each boundary; late arrivals; tied timestamps
  and ranks in both orders (wrong clock, inclusive end or arbitrary winner?).
- Unequal group sizes and skewed values (mean of means or pooled estimate?).

Where authorized and supported, bind only the source tables to typed
KQL `datatable` or SQL `VALUES`/CTE fixtures. Preserve the final operators,
bindings and schema constraints; record any substitution. Compare complete
typed rows including keys, nulls and multiplicity, in order if consumed, as
multisets otherwise. Compare exactly unless the contract justifies a numerical
tolerance in advance. Never let rounding conceal a missing row.

**Mutation testing changes the query, not the data.** Run at least one
well-typed, same-output-shape semantic mutation per query. Show which fixture
rejects it and how the answer differs. A compiler error or text diff doesn't
count. If it survives, find a distinguishing input or explain equivalence
under the constraints and choose another mutation.

## Offline KQL model

For small invented tables, use [modelKql](kql-model.mjs) from a Node test.
Pass the **final** query text, the [static checker's schema](../adx-refresh.md#offline-kql-checker)
and a map of table names to rows. Do not translate the filters into JavaScript.
For example, use `schema` and the `mean-reading` query from the
[manifest example](query-intent.md#static-batch-manifest):

```js
import assert from "node:assert/strict";
import { modelKql } from "./kql-model.mjs";

const fixtures = {
  Measurements: [
    { CategoryId: 1, Reading: 0 }, { CategoryId: 1, Reading: 4 },
    { CategoryId: 1, Reading: -1 }, { CategoryId: 2, Reading: 8 },
  ],
  Categories: [{ CategoryId: 1, Enabled: true }, { CategoryId: 2, Enabled: false }],
};
const { rows, trace } = modelKql(kql, schema, fixtures);
assert.deepEqual(rows, [{ Mean: 2 }]);
assert.deepEqual(trace.joins, [{ kind: "inner", key: "CategoryId" }]);
assert.deepEqual(modelKql(kql.replace(">= 0.0", "> 0.0"), schema, fixtures).rows, [{ Mean: 4 }]);
```

Keep expected rows, mutations and policy assertions in the consuming test.
`trace` lists aggregate names, joins and numeric `take` limits in parse order,
including view definitions. It can expose a changed cap that didn't affect
the fixture. It does not prove which branches contributed. Compare unordered
outputs as multisets; do not rely on tie order.

- Supply all and only the declared columns per row, with non-null `bool`,
  `string`, safe-integer `long`, finite `real` or `datetime` values. Use
  `YYYY-MM-DD` (midnight UTC) or UTC timestamps with seconds, up to three
  fractional digits and `Z`. Datetimes return as ISO UTC with milliseconds.
- Use simple identifiers, literal `let` bindings, zero-argument `view ()`
  definitions, `where` with `and`, same-type comparisons, string `in` a
  `dynamic` string array, and `extend New = iff(predicate, yes, no)`.
  Use double-quoted strings. No general arithmetic, nulls or estimates.
- `join kind=inner (pipeline) on Key` preserves all matches and returns
  the right key as `Key1`. Other name collisions are rejected. `summarize`
  supports named `count()`, `sum(column)` and `avg(column)` measures with
  at most one `by` column. Empty ungrouped averages are unsupported.
- `order by Key asc` or `desc` takes one numeric, datetime or printable
  ASCII key. A positive `take` that drops rows requires an explicit sort
  in that pipeline and no tie at the cutoff.

Unsupported syntax or an invalid fixture throws, even on an empty input.
Report uncovered cases as **unverified**; don't simplify a query to make it
pass. This is bounded behavioral evidence, not Kusto execution. Run the
static checker separately. See the [executable examples](kql-check.test.mjs).

## Contrastive fixtures

**Definition mutation:** same rows, change one rule. Label both answers
before opening the query. Both can be correct for different questions.
Still run the **implementation mutation**: change query, keep contract
and expected rows fixed.

One window, one logical run per workflow. Repo A: X fails then passes on
retry; Y passes. Repo B: Z passes.

| Nearby question | Expected answer | Distinguishing observation |
|---|---|---|
| How many workflows failed at least once? | 1 | X contributes once; no denominator |
| What fraction of executions failed? | 1/4 | Both attempts of X count |
| What fraction of workflows experienced failure? | 1/3 | Collapse X but retain its earlier failure |
| What fraction of logical runs eventually failed? | 0/3 | X recovered |
| What fraction of repositories experienced failure? | 1/2 | X and Y share A |

Which question does the query answer? Cite the deciding operator.
If ordinary data hides the difference, amplify it: append X's retry
to the three initial attempts. Ever-failed workflows stay at 1; execution
failure rate falls from 1/3 to 1/4. Link this [metamorphic pair](#metamorphic-relations)
to the requirement, as in [StormEvents](query-intent.md#public-stormevents-exercise).

## Example: SQLite in memory

For the [mean-reading contract](query-intent.md#static-batch-manifest), only
`0` and `4` qualify. Expect one real `Mean` of `2.0`. Run this SQL example
only in a fresh local SQLite `:memory:` database:

```sql
WITH Measurements(CategoryId, Reading) AS (VALUES (1, 0.0), (1, 4.0), (1, -1.0), (2, 8.0)),
     Categories(CategoryId, Enabled) AS (VALUES (1, 1), (2, 0))
SELECT avg(Reading) AS Mean
FROM Measurements JOIN Categories USING (CategoryId)
WHERE Enabled = 1 AND Reading >= 0.0;
```

Mutate `>=` to `>`: expect `4.0`. Restore the query and add `(2, 100.0)`
to `Measurements`: the mean must remain `2.0` because category 2 is disabled.
This tests SQLite, **not** KQL or another SQL dialect. If compatible execution
is unavailable, mark it **unverified**. Report bounded offline
modelling separately, as in [StormEvents](query-intent.md#public-stormevents-exercise).

## Metamorphic relations

**Change the input, not the query.** Even without a complete expected answer,
the contract can predict how two results must relate. Select applicable
relations per query; justify exclusions. Record **property, preconditions,
input change, expected output relation, comparator/tolerance and what a
failure would mean**. Run both inputs against the same final composition,
holding all other inputs fixed. Compare affected and unaffected cells, not
just a headline. A constant wrong answer can pass invariance tests; include
a predicted change where possible and keep the labelled checks.

| Input change | Required relationship and conditions |
|---|---|
| Permute rows | Order-independent results stay equal; resolve ties first. |
| Add excluded observations | Eligible metrics stay equal if exclusion applies before contributing to any branch. |
| Add events outside the window | No change unless history informs eligibility, lookbacks or state. |
| Add an unrelated group | Existing independent groups stay equal; global ranks, top-N and shares may change. |
| Rename identities bijectively | Only corresponding labels change. Rename all references; exclude label-based selection or tie-breaking. |
| Replicate all eligible observations equally with fresh event IDs | Row counts scale and defined pooled ratios stay fixed if every copy, including the original, survives selection with the original multiplicity, contribution and weight. A top-N limit can discard copies. Distinct people do not scale when person IDs repeat. |
| Add one eligible success | Failure rate cannot rise for a positive base denominator and unchanged existing contributions. |
| Add one eligible failure | Under the same conditions the failure rate cannot fall. |
| Split disjoint populations | Additive measures sum to the whole. Overlapping identities break distinct-count addition; recombine weighted means via weighted sums and total weights, not by adding means. |
| Duplicate lookup matches | Entity measures stay fixed only if the contract collapses equivalent matches and the schema permits duplicates. |
| Shift events and window together | For relative time, shift temporal inputs including bound parameters equally and align output labels back. Calendar boundaries may invalidate this. |
| Change unused columns | No change if neither values nor row selection depend on them. |

Do not assume exact equality, additivity or monotonicity for approximate
aggregates. Justify error bounds for the paired comparison or report it
unverified. For multiple variants prefer bounded enumeration or deterministic
generation; record seeds, bounds and case counts.

**Shrink failures.** Remove unrelated rows or groups, then simplify keys,
values and times. Rerun after each step, keeping only reductions that preserve
constraints, preconditions and the same discrepancy. For a relation shrink
the base and regenerate its partner. Retain the minimized synthetic example,
expected vs observed difference and replay command as [regression evidence](query-intent.md#evidence-on-refresh).
