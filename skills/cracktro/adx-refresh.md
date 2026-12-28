---
keywords: Kusto refresh, KQL parsing, Kusto.Language, KQL schema, KQL intent, ADX snapshot, query manifest, result validation, query evidence
---

# Refresh and verify ADX evidence

Start with [ADX tools, access and safe queries](adx-dashboard.md). Work from a
confirmed private/internal checkout for non-demo data. For a deck requiring real
queries, missing access or unverified required results block completion. Keep the
last approved snapshot; never silently substitute cached, literal or synthetic data.

## Freeze the measurement before querying

- [Record the contract first](adx/query-intent.md#first-read), separately
  from reading KQL or prior results. Include each active ID, even diagnostics,
  adaptations and reconciliation queries. Preserve the original question,
  requirement sources and [ambiguity decisions](adx/intent-validation.md#resolve-material-ambiguity).
- Inventory every required query by stable, non-sensitive ID. Map each measured
  slide claim to its query IDs; include reconciliation queries. Mark optional,
  blocked and literal queries separately from the required live batch.
- Record the source/variant (standalone, dashboard reproduction or adaptation).
  For time-based measures, record the time field, UTC `[start, end)` window,
  as-of time and ingestion lag. Freeze one refresh
  clock for the batch and derive each window explicitly. Use the requested lag
  and history depth, not a universal default. Check actual source coverage.
  Exclude, clamp or label partial buckets, including ones whose label predates
  the window. Keep different source, window and population families separate.
- Record input and output grain, deduplication, eligibility and exclusions,
  join keys and cardinality, null/zero policy, units, estimator, tie-breaking
  and the denominator for each rate. Do not infer identity, membership or
  provenance from a display label alone.
- For a derived query, preserve the source, filters and window unless testing
  a stated change. Cite the original tile, clarify what changed, and use
  “derived from the tile,” not “the dashboard shows.”

## Check query intent separately from slide math

Parse the **final composed KQL** after binding and inlining bases, and repeat
after any change, including appended filters. Run the [four separate checks](adx/query-intent.md#four-separate-checks).
The offline checker below
uses Microsoft's [Kusto.Language](https://github.com/microsoft/Kusto-Query-Language/tree/master/src/Kusto.Language)
(`Microsoft.Azure.Kusto.Language`): `KustoCode.Parse` checks syntax and
`ParseAndAnalyze` checks names and types against supplied schemas. See the
[upstream examples](https://github.com/microsoft/Kusto-Query-Language/blob/master/src/Kusto.Language/readme.md)
to inspect the syntax tree or construct more complete `GlobalState` definitions.
Resolve syntax errors before submitting a query.

### Offline KQL checker

Requires .NET SDK 8 or later and the pinned NuGet package. Review and approve
the package and its license before restoring it. Build once during setup; the
checker itself only reads the local files and does not connect to ADX:

```sh
dotnet build <skill-dir>/adx/kql-check/KqlCheck.csproj -c Release
dotnet <skill-dir>/adx/kql-check/bin/Release/net8.0/KqlCheck.dll \
  .cracktro-work/adx/query.kql --schema .cracktro-work/adx/schema.json
```

Use `query.kql` for the final standalone query or save exactly the `csl`
string from a composed request in ignored scratch. For the JSON emitted
by `dashboard.mjs kql`, for example:

```sh
jq -ej '.csl | select(type == "string")' .cracktro-work/adx/tile.query.json \
  > .cracktro-work/adx/query.kql
```

Supply the default database name and a `tables` map from each table name to
its column names and KQL scalar types. Use the exact spelling and case seen
by the query, without KQL quoting in the JSON keys. Declare every referenced
source column, including join keys; the binder infers aliases and computed
columns. For `*` projections, supply the complete input schema. For example:

```json
{
  "database": "Synthetic",
  "tables": {
    "Measurements": { "CategoryId": "long", "Reading": "real" },
    "Categories": { "CategoryId": "long", "Enabled": "bool" }
  }
}
```

Column types: `bool`, `int`, `long`, `real`, `decimal`, `datetime`, `timespan`,
`guid`, `string`, `dynamic`. Supply reviewed, current definitions, not guessed
ones. The checker supports one database's tables, not custom functions,
additional databases or clusters; unresolved dependencies are not validated.
Dynamic property names cannot generally be checked from this schema. Use the
library with a fuller `GlobalState` for those cases, or mark them unverified.
Omit `--schema` for syntax **only**, not field-name validation.

The JSON output identifies `mode` and diagnostics by code, severity, and
character offset/length without echoing query text or names. Exit `0` means no
error diagnostics, `1` means error diagnostics, and `2` means input or
analysis failed. A clean result covers only the supplied schemas and the
library's analysis; it does not prove live validity or query intent.

For contracts, use [batch manifest mode](adx/query-intent.md#static-batch-manifest)
to check resolved references, output shape and mutations. To exercise the
checker with public synthetic fixtures after building it:

```sh
CRACKTRO_KQL_CHECK_TEST=1 node --test <skill-dir>/adx/kql-check.test.mjs
```

Parsing does not run KQL or establish read-only behavior, table access,
correct results or permission to publish. Inspect the complete tree, including
shared views, nested expressions and cross-cluster references, against the
[safe-query rules](adx-dashboard.md#4-run-read-only-bounded-kql); do not
treat a parser, a regex or `dashboard.mjs` heuristics as a security boundary.
Keep query text, schemas and diagnostics in private scratch; never send them
to an online parser or paste them into public artifacts. If an approved parser
or needed schemas are unavailable, report the syntax or semantic check as
blocked and manually inspect the query without claiming parser validation.

## Compose, query, validate, replace

1. **Compose:** Use `adx/dashboard.mjs kql` for tiles. A reviewed deck-local
   script can emit the planned queries and expected columns, bounds and query
   IDs. Keep connection details, exact executable queries and hashes in ignored
   scratch or an authorized private runbook. Track both the tile `textSha256`
   and the exact sent query (or its hash) including bindings and adaptations.
   If rules change, diff in private; recompute the baseline or retain the
   previous rule as a separately labeled series.
   Reconcile IDs and [review evidence dependencies](adx/query-intent.md#evidence-on-refresh).
   [Freeze reconstruction](adx/intent-validation.md#reverse-translation)
   before checking omissions and extras. Trace
   population and grain on the final queries. Run [labelled fixtures,
   same-shape mutations and applicable metamorphic relations](adx/query-fixtures.md).
   Mutate only read-only query text, never production. Test database creation
   and fixture loads require an isolated local-only deployment.
   A semantic contradiction blocks the claim, even with a clean manifest.
2. **Query:** Apply the [read-only checks](adx-dashboard.md#4-run-read-only-bounded-kql)
   to each final request before Kusto MCP submission. If the target or absence
   of side effects is uncertain, stop without submitting. A success message
   without a dataset, timeout, truncation, or partial error is **unverified**.
   Record the outcome without exposing the payload. For a slow or oversized
   query, filter early and split into independently bounded facets using the
   same population and clock. Reconcile against a control total; do not add
   distinct counts across facets with overlapping entities. Never retry access
   failures through other identities, endpoints or clients.
3. **Validate:** Save only aggregate JSON envelopes in ignored, unserved scratch.
   `adx/check-result.mjs` requires a nonempty `value` array with the specified
   columns and row budget. It emits only the row count, not data. Empty grouped
   output is not zero: use an ungrouped `summarize Count = count()` with the same
   filters and verify the numeric zero. This is a shape check, not a check of
   types, cardinality, provenance, completeness, or data clearance.
4. **Replace:** Use a deck-local offline transform to match exactly one result
   to each required query ID and expected composed revision/window. Validate
   types, keys, coverage, caps and reconciliation before writing anything.
   [Trace aggregates through calculations, chart and claim](adx/intent-validation.md#trace-the-claim).
   Write the reviewed aggregate snapshot atomically only after the whole required
   batch passes. Update dates, slide copy, notes and provenance together.

```sh
node <skill-dir>/adx/check-result.mjs .cracktro-work/adx/storm-events.json \
  --column EventType --column Events --max-rows 10
```

Scripts prepare requests and validate/build snapshots offline; they do not
invoke the connector, fetch credentials, or configure a browser/live feed.

## Refresh plans and slide evidence

Follow [the slide refresh convention](data-refresh.md). For ADX use
`None (not a workflow) | n/a | Dashboard tile <title> | <signal>` when not mining
specific workflows. Record shareable dashboard/page/tile titles, resolver
command, query IDs/status, UTC window and lag, filters, rule hash, expected
shape and baseline. Link the [per-query findings and coverage limits](adx/query-intent.md#evidence-on-refresh)
from validation. Refer to the authorized runbook for sensitive inputs.

If asked to show KQL on slides, use a reviewed, non-executable excerpt or
redacted template labeled with its omissions and linked to the query ID. Remove
identifiers and any sensitive logic or filters; if clearance is uncertain, show
method and provenance instead. Never stage the executable query bundle,
result envelopes, or dashboard export, even when Pages is private.
