---
keywords: Kusto refresh, KQL intent, ADX snapshot, query manifest, result validation, query evidence
---

# Refresh and verify ADX evidence

Start with [ADX tools, access and safe queries](adx-dashboard.md). Work from a
confirmed private/internal checkout for non-demo data. For a deck requiring real
queries, missing access or unverified required results block completion. Keep the
last approved snapshot; never silently substitute cached, literal or synthetic data.

## Freeze the measurement before querying

- Inventory every required query by stable, non-sensitive ID. Map each measured
  slide claim to its query IDs; include reconciliation queries. Mark optional,
  blocked and literal queries separately from the required live batch.
- Record the source/variant (dashboard reproduction or adaptation), time field,
  UTC `[start, end)` window, as-of time, and ingestion lag. Freeze one refresh
  clock for the batch and derive each window explicitly. Use the requested lag
  and history depth, not a universal default. Check actual source coverage.
  Exclude, clamp or label partial buckets, including ones whose label predates
  the window. Keep different source, window and population families separate.
- Record input and output grain, identity/deduplication, eligibility and
  exclusions (staff, test accounts, skip/cancel outcomes), join keys and
  cardinality, null/zero policy, units, estimator, tie-breaking, and the
  denominator for each rate. A plan, runner label, or account-name match is
  not proof of execution location, environment, or company identity.
- For a derived query, preserve the source, filters and window unless testing
  a stated change. Cite the original tile, clarify what changed, and use
  “derived from the tile,” not “the dashboard shows.”

## Check query intent separately from slide math

Use a runnable independent reference calculation on synthetic fixtures for
nontrivial KQL. Compare it with the **final composed query**, including shared
bases, bindings, joins and appended filters. Where the final KQL cannot be
executed against fixtures, check its inspected clauses and label the uncovered
semantics; a duplicated reference calculation is not a KQL execution.

For a multi-query deck, check that every active query has a contract and no stale
contract is left over. Demonstrate that an incorrect query changes expected
results (e.g. duplicate join matches, same entity in multiple groups, start/end
boundary, distinct vs. event count, skip exclusion, tied timestamps, missing
cohort cells). Reconcile matching grain and denominator; summed group distincts
can double-count and may be estimates, not just a rounding difference. Use
[Lean](lean.md) for display formulas and rounding, not as proof of KQL behavior.
Report fixture coverage, live checks and unverified assumptions separately.

## Compose, query, validate, replace

1. **Compose:** Use `adx/dashboard.mjs kql` for tiles. A reviewed deck-local
   script can emit the planned queries and expected columns, bounds and query
   IDs. Keep connection details, exact executable queries and hashes in ignored
   scratch or an authorized private runbook. Track both the tile `textSha256`
   and the exact sent query (or its hash) including bindings and adaptations.
   If rules change, diff in private; recompute the baseline or retain the
   previous rule as a separately labeled series.
2. **Query:** Submit reviewed, bounded requests via Kusto MCP. A success message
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
shape and baseline. Refer to the authorized runbook for sensitive inputs.

If asked to show KQL on slides, use a reviewed, non-executable excerpt or
redacted template labeled with its omissions and linked to the query ID. Remove
identifiers and any sensitive logic or filters; if clearance is uncertain, show
method and provenance instead. Never stage the executable query bundle,
result envelopes, or dashboard export, even when Pages is private.
