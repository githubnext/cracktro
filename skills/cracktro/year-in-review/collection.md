# Collect a private Year in Review snapshot

**Owner only.** Follow the [isolation and consent rules](SKILL.md#trust-boundary-and-commands)
first. The collector is not a tool for the editor. It runs locally under Node
24+, separately from export and playback. Never commit, host, send or paste
the result, its provenance or API responses into an agent session. Use a
private directory outside the workspace, with owner-only permissions. All
examples use fictional identifiers; run from this directory.

```sh
umask 077
# Supply GH_TOKEN (or GITHUB_TOKEN) through the owner's environment.
node collect.mjs --subject ExamplePilot --year 2025 --previous \
  --repo example/lantern --repo example/map --budget 1000 \
  --out "$PRIVATE/raw.json"
unset GH_TOKEN GITHUB_TOKEN
```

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
- GitHub.com only. No token lookup from the shell, Git remotes or a browser.
  Anonymous REST is possible with explicit public scope, but GraphQL is then
  missing. Discovery and `--include-private` require authentication online.
  Grant only authorized repository reads (metadata, contents, issues, pull
  requests, discussions, Actions and deployments as needed). No write,
  workflow dispatch, log, artifact, secret or administrative access needed.
  `--include-private` allows private/internal data in this **private** file;
  it does not grant access or override [export policy](SKILL.md). Prefer
  separate runs for public and personal cuts.
- `--budget N` sets the total remote request ceiling (default 1,000). Reads
  are sequential, no redirects, 30-second timeout per request. REST uses
  `Link` pagination (100/page); GraphQL follows cursors for discussions and
  closing issues (up to ten pages). Discovery uses monthly top-100 groups;
  search and monthly filtered runs are capped at 1,000. A cap, `incomplete_results`,
  timeout, failed page, permission failure or exhausted budget records a gap.
  A rate limit stops the affected API resource (all reads on 429, Retry-After
  or secondary limits); inspect `remaining`, `reset`
  and `retryAfter` in private provenance. Wait before retrying; don't rotate
  credentials to evade limits. Narrow scope rather than extrapolate.
- Responses are cached **in memory**, bounded to eight entries for one run
  and credential. The private [normalized snapshot](activity.schema.json)
  is the reusable disk cache: rerun export without contacting GitHub. Create
  a new snapshot for changed access, scope or freshness. Output uses exclusive
  creation and mode `0600`; apply equivalent ACLs on Windows. Delete obsolete
  files and revoke temporary access. Do not serve the parent directory.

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
| REST search and details | `involves:`, `reviewed-by:` and `merged-by:` include comment-only repositories and potentially older threads updated after the window opened. Filter individual actions by timestamp. Openings, reviews, issue comments, inline comments, selected issue triage (labels, assignments, milestones, closing/reopening), merges, changed files, labels, changed lines and merged PR days. Search is indexed, not a ledger. A review and its inline comments are separate observations, not independent decisions. |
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
older PRs and those updated after the window. Use publication time: REST
inline comments join their submitted parent review by ID and author. Ignore
pending drafts, unverified parents and legacy inline rows lacking `published`.
Archive inline events use public event time. Match revisions to the exact
case-normalized agent login, not a product family. A merge is not feedback.

Declare the request budget before collection. Within each verified repository
(sorted by name), select agent candidates first in SHA-256 order of
`owner/name:number`. The budget can stop collection mid-PR. `timelines`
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
