# Collect a private Year in Review snapshot

Agents can run the collector locally under Node 24+ with the configured
GitHub token. Follow the [scope and credential guidance](SKILL.md#trust-boundary-and-commands).
Inspect provenance locally; never commit, host or paste snapshots or API
responses into chat. Use a private directory outside the checkout. All
examples use fictional identifiers; run from this directory.

```sh
umask 077
# Set PRIVATE, CACHE and the collector credential as in the playbook.
node collect.mjs --subject ExamplePilot --year 2025 --previous \
  --repo example/lantern --repo example/map --budget 1000 \
  --cache "$CACHE" --max-wait 15 --out "$PRIVATE/raw.json"
# Gaps from the budget or a rate limit: rerun with the same --cache, new --out.
unset GH_TOKEN GITHUB_TOKEN
```

## Layered collection

An active engineer can touch thousands of PRs in a year; reading each one over
REST exhausts both the budget and the rate limit long before the story is
known. The collector reads in waves, cheapest and highest-value first, and
records each wave's requests and cache hits in `provenance.waves`:

| Wave | Reads | Cost |
| --- | --- | --- |
| `overview` | Monthly contribution groups, all closed months in one aliased GraphQL query (the ongoing month alone); `commenter:`, `reviewed-by:`, `involves:` and `merged-by:` search; discussions | A few requests. A search over 1,000 results bisects its `updated:` range on a fixed day grid until each slice fits. |
| `repositories` | Visibility, metadata, languages and the newest 100 releases (with resolved tag commits), deployments and milestones, five repositories per GraphQL query | One request per five repositories |
| `candidates` | Agent-authored PRs the subject touched, ranked first: comments, submitted reviews with their inline comments, merge details, files, closing issues, ten items per GraphQL query | One request per ten PRs, plus one REST read of commits per **steered** PR (GraphQL types commit authors as `User`, so agent commits are only identifiable over REST) |
| `items` | Every other discovered issue and PR, the same batched way | One request per ten items |
| `context` | Releases, deployments or milestones whose first 100 could not reach back to the window start | Paged REST, deliberately late |
| `releases` | Tag links for releases without a resolved commit | Rare REST reads |
| `commits` | Default-branch commits by the subject, then one REST read each for files and size | The most expensive layer, so it is last |
| `automation` | Workflows, gh-aw lock headers and monthly runs | Per repository and month |

A batch with GraphQL errors is split until the failing item is isolated;
partial data is never used, and only that item's feeds become gaps. A
connection that overflows its first page (more than 100 reviews, 50 inline
comments on one review, 100 timeline events, or 100 comments that all fall
inside the window) falls back to paginated REST for that item only. Files
beyond the first 100 are paged over REST.

## Cache, rate limits and resuming

- `--cache DIR` keeps every successful response on disk, so a later run
  replays it at no request or rate-limit cost. Use a private directory beside
  the snapshot, never the checkout, a synced drive or a web root.
  Entries are namespaced by a hash of the credential (a different token never
  reads another's entries) and written atomically with mode `0600`. Every REST
  read is projected onto an **allowlist** of the fields the collector uses, and
  GraphQL selects only IDs, logins, dates, counts, paths and visibility, so
  bodies, titles, names, emails, commit messages, patches and payloads never
  reach the disk. Public-only runs drop private repository names from
  contribution groups before caching. Batched results are cached per month,
  repository and item, so new discoveries never invalidate earlier batches. A
  paged list is cached only once every page validated. Failures, including
  `incomplete_results` pages, are never cached: a rerun retries exactly the gaps.
  `--max-age HOURS` (default 168) ignores older entries; `provenance.cacheOldest`
  records the oldest replayed response. Keep the private cache separate from
  staging so cleanup does not destroy resumable work. Expiry limits reuse,
  not storage: remove the cache when the agreed retention window ends.
- Keep each command identical across resumed runs (subject, year, scope,
  flags); only `--out` changes. Queries for an ongoing window omit their
  moving upper bound so their cache keys survive between runs. Each run writes
  a complete new snapshot; never merge snapshots by hand.
- Compare `provenance.waves`, cache hits and unresolved gaps after each pass.
  More gaps can mean a later wave was reached. Stop retrying an unchanged
  cap: issue search splits dense time ranges, but the Actions run feed
  currently queries whole months. A month exceeding 1,000 runs can remain
  truncated even with a larger budget. Mark that source partial; `--month`
  does not subdivide it. Don't treat a cached ongoing window as live data:
  check `cacheOldest` and refresh with a shorter `--max-age` when needed.
- Primary limits are tracked per resource (`core`, `search`, `graphql`) from
  the `x-ratelimit-*` headers. When a resource is exhausted, or GitHub returns
  a primary, secondary or `Retry-After` limit, the collector waits for the
  reset if it is within `--max-wait MINUTES` (default 15), at most three times
  per read. A longer wait stops that resource (a secondary limit stops all
  reads) and records `rate limited`; rerun later with the same cache.
  `provenance.waitedMs` totals the time spent waiting.
- DNS failures, resets, malformed bodies and 5xx responses retry twice with
  1 s and 4 s backoff before becoming `transport or invalid response` gaps.

- `--subject LOGIN --year YYYY --out NEW_FILE` are required. One UTC calendar
  year, clipped at collection time. `--previous` adds the entire preceding
  year to the **same** snapshot. Compare equivalent scope and full months
  only. A login is not proof of identity; verify renames and machine accounts.
  For a [monthly pilot](SKILL.md#one-month-analysis-instead-of-a-deck), use
  `--month 1` through `--month 12` instead of `--previous`. UTC bounds are
  inclusive month start to exclusive next month start, clipped at collection.
  The non-anonymous handoff reports enumerated events, not search totals.
- Repeat `--repo OWNER/NAME` for an exact allowlist. Prefer it. Omit for
  account-wide discovery visible to the token. An unscoped read can see
  nonpublic contribution metadata **in memory** even in public-only mode.
  Use a public-only credential if those reads are not authorized.
- GitHub.com only. The collector reads `GH_TOKEN` or `GITHUB_TOKEN` from
  its environment; it does not invoke `gh` itself.
  Anonymous REST is possible with explicit public scope, but GraphQL is then
  missing. Discovery and `--include-private` require authentication online.
  Grant only authorized repository reads (metadata, contents, issues, pull
  requests, discussions, Actions and deployments as needed). No write,
  workflow dispatch, log, artifact, secret or administrative access needed.
  `--include-private` allows private/internal data in this **private** file;
  it does not grant access or override [export policy](SKILL.md). Prefer
  separate runs for public and personal cuts.
- `--budget N` caps **network** requests for one run (default 1,000); cached
  replays are free. Reads are sequential, no redirects, 30-second timeout per
  request. REST uses `Link` pagination (100/page); GraphQL follows cursors for
  discussions and overflowing closing issues (up to ten pages). Discovery uses
  monthly top-100 groups; monthly filtered runs are capped at 1,000. A cap,
  `incomplete_results`, timeout, failed page, permission failure or exhausted
  budget records a gap. Items the budget stopped before inspection count as
  unattempted. Inspect `remaining`, `reset` and `retryAfter` in private
  provenance. Don't rotate credentials to evade limits. Narrow scope rather
  than extrapolate.
- Without `--cache`, responses are cached **in memory** for one run only. The
  private [normalized snapshot](activity.schema.json) lets export rerun
  without contacting GitHub. Create a new snapshot for changed access, scope
  or freshness. Output uses exclusive creation and mode `0600`; apply
  equivalent ACLs on Windows. Delete obsolete files and revoke temporary
  access. Do not serve the parent directory.

## Supplemental local sources

```sh
# No network. Files and checkout must already be on the owner's machine.
node collect.mjs --subject ExamplePilot --year 2025 --offline \
  --repo example/lantern --archive "$PRIVATE/hour.json.gz" \
  --include-private --git "example/lantern=$PRIVATE/lantern" \
  --out "$PRIVATE/supplement.json"
```

Both flags repeat and also work alongside live collection. `--offline`
requires at least one of them. Never fetch others' history or run repository
code to fill a gap.

| Adapter | Evidence and limits |
| --- | --- |
| `--archive FILE` | Owner-supplied [GH Archive](https://www.gharchive.org/) newline JSON, optionally `.gz`. Only explicit public events, matching scope and subject: repository creation, issue/PR opening, merge, review, issue/inline comment, release. A push is not commit authorship. Missing hours and payload changes matter. Outside personal mode, archive events require **current** public repository metadata in this snapshot. Offline-only archives cannot establish that. |
| `--git OWNER/NAME=CHECKOUT` | Trusted checkout root, Git on PATH. Reads `HEAD` history, author dates and NUL-separated numstat; no clone or fetch. Matches only GitHub noreply login addresses, including numeric prefix, not display names. Addresses are neither verified identities nor saved. Git caps: 60 seconds, 64 MiB output. Binary lines excluded, renames counted as delete/add. Shallow clones and aliases can undercount. Unconfirmed local commits may be unpublished: they require `--include-private` and remain private even with a public remote. |

## Evidence, not inferred credit

| Source | What the collector records |
| --- | --- |
| GraphQL | Without explicit scope, monthly `contributionsCollection` discovers commit, issue, PR, review and creation repositories. Only an actual creation contribution attributes creation to the subject. Scoped REST creation dates alone are context. Discussion search records authored discussions, not replies. Restricted counts flag gaps; they do not become invented events. |
| Search and item details | `involves:`, `reviewed-by:` and `merged-by:` include comment-only repositories and potentially older threads updated after the window opened. Filter individual actions by timestamp. Openings, reviews, issue comments, inline comments, selected issue triage (labels, assignments, milestones, closing/reopening), merges, changed files, labels, changed lines and merged PR days. Details come from batched GraphQL, or REST for overflowing or unauthenticated reads. Search is indexed, not a ledger. A review and its inline comments are separate observations, not independent decisions. |
| Commits and languages | Default-branch commits filtered by author login and time, then checked against linked author and author date. Rewrites, author/committer date skew, coauthors, forks and non-default branches can change totals. Files and labels support [classification](privacy.mjs) of docs, tests, dependencies, maintenance, refactoring and CI. Repository language bytes are **current context**, not personal expertise. |
| Delivery and project metadata | Visibility, fork/archive flags, default branch, creation, releases by publication, deployments and milestones by creation. Not proof of successful production delivery. A merged subject PR links only to same-repo GraphQL closing issues and releases whose tag resolves to its exact merge SHA (lightweight or one annotated tag). No text matching or proximity guesses. |
| Actions | Workflow creation and monthly runs; only `workflow_dispatch` actors are eligible for personal run attribution. `agentic` requires a matching workflow Markdown source, lock filename and generated gh-aw header. No execution, log parsing or model inference. Current configuration is not historical proof; removed workflows and expired runs may be absent. |

Canonical IDs are `owner/name:kind:key` (lowercase repository; artifact number,
SHA or API ID). Direct records outrank context; confirmed API records outrank
supplements. `context: true` never means the subject acted. Unknown and deleted
accounts stay unknown. A GitHub `User` is a human proxy, `Bot` or `[bot]`
indicates automation; only the explicit agent-login list in `collect.mjs`
promotes an actor to agent. Branch names and ordinary bot activity don't.

For steering, subject `comment`, `inline` and submitted `review` events carry
the agent PR author as `peer`, one `links: ["owner/name:pr:NUMBER"]` and an
ISO `date`; `changesRequested` reflects the review state. Ordinary comments
are **not** triage. Only a matching interaction admits the agent PR and its
non-subject commits as context. `revision` uses commit time, linked author
and the same PR link; no agent inference from the PR alone. Older PRs may
have in-window feedback without an opening row. The PR commits endpoint
caps at 250 and cannot recover force-pushed history. Sequence does not
establish who requested, performed or caused a change. No comment bodies,
titles, patches, commit messages or workflow contents are saved.

Union `commenter:` and `reviewed-by:` with broader discovery, including
older PRs and those updated after the window. Use publication time: inline
comments come from their submitted parent review and its author (nested in
GraphQL, joined by ID over REST). Ignore
pending drafts, unverified parents and legacy inline rows lacking `published`.
Archive inline events use public event time. Match revisions to the exact
case-normalized agent login, not a product family. A merge is not feedback.

Declare the request budget before collection. Agent candidates from every
verified repository are read before any other item, ordered by repository name
and then SHA-256 of `owner/name:number`. The budget can stop collection mid-PR;
a resumed run with the same cache continues from there. `timelines`
counts distinct discovered agent PR candidates in verified scope, not the
population. Attempted means selected for inspection; unattempted is the
remainder. Usable means at least one complete conversation or review feed;
failed means neither. Complete requires all applicable reads without gaps.
Capped overlaps these groups. `omitted` lists affected feeds, not identities.
Discovery failures can hide entire repositories. No rate or absence
conclusion follows from incomplete coverage. Anonymous exports omit this
breakdown and the monthly metrics.

## Verify before export

Check `provenance` privately: snapshot and half-open UTC bounds, scope,
authorization flags (never the token), metadata, request paths/queries and
statuses, archive SHA-256, local Git tip, duplicates, completed sources and
gaps. Cross-check sampled dates, IDs, visibility, actor types and links in
the authorized source. A successful process **can write a partial result**.
`complete` means the selected API reads finished for that elapsed month,
not that all past activity survives. `partial` marks observations with a
known gap, including ongoing months; unbounded failures conservatively affect
the entire window. `missing` means no base observation or a future month.
Offline supplements alone never certify a full month. Do not turn unknown
months into zeros, join incompatible snapshots or publish unexplained gaps.
