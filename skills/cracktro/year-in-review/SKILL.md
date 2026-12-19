---
name: year-in-review
description: Select a personal GitHub Year in Review documentary from a sanitized Cracktro evidence report. Recognize product work, review, collaboration and human guidance of coding agents.
---

# Year in Review

**Start with the person, not a leaderboard.** One engineer may have shipped a
feature; another may have spent the year shaping changes that appear under
someone else's name. Especially on agent PRs, lead with the human decisions.
This is a constrained Cracktro export, not permission to mine a person from
an agent session. No repository discovery, arbitrary slide code, transcript,
avatars, external media, voice, telemetry or live refresh in this path.

## Try the cuts (Node 24+, from this directory)

```sh
node examples.mjs ./previews
```

Open `previews/NAME/index.html` locally. The same static folder works on a
static host; no token, npm install, server or checkout needed for playback.
The checked-in decks are the exact data consumed by the shared renderer:
[maker](examples/maker.json) follows an idea through a release,
[steward](examples/steward.json) follows a review relationship between projects,
and [operator](examples/operator.json) recovers a human's part in agent work.
Use arrows to navigate, **F** for presentation, **Q** to toggle motion, Tab
for accessibility controls and the reading view. Respect system reduced
motion. Review notes, missing values and the evidence sidecar before sharing.

## Trust boundary and commands

**Owner only, not the storytelling agent:** run collection and export in a
private account or machine the agent cannot access. Use a fresh private
directory outside the checkout, synced drives, agent workspace, logs and web
root. A folder name or prompt does not isolate data. Never give the editor
a shell, GitHub connection, token, repository, raw file, key or shared history.
If a separate file-only session without those capabilities is unavailable,
skip the agent; the deterministic cut works without it. Do not upload a
personal report to a third party. Review organizational policy and consent
first. Do not use this workflow to evaluate employees.

```sh
umask 077
# Set PRIVATE to an existing private absolute directory and use a least-privilege
# read token in the collector environment only. Replace the fictional scope.
node collect.mjs --subject ExamplePilot --year 2025 --previous \
  --repo example/lantern --cache "$PRIVATE/cache" --out "$PRIVATE/raw.json"
# Budget or rate-limit gaps? Rerun with the same --cache and a new --out: cached
# reads replay, and only the unread layers reach GitHub.
unset GH_TOKEN GITHUB_TOKEN
node export.mjs prepare --raw "$PRIVATE/raw.json" --key "$PRIVATE/export.key" \
  --out "$PRIVATE/handoff"
```

Collection is layered, not a crawl: an overview, then ranked waves that batch
GraphQL and spend the budget on agent-PR timelines first. See
[collection scope, waves, cache, limits and gaps](collection.md) and the
[private schema](activity.schema.json). Stop on scope drift or unexplained
gaps. `prepare` binds a fresh random 32-byte key to the snapshot and policy
digest (so a later build cannot silently revert to a different mode) and creates a **new** handoff
directory containing only `report.json`. Reuse that key for this cut only.
Never transfer the enclosing directory. A fresh export needs a new key.

| `--policy FILE` on every export command | Subject | Other humans | Repositories |
|---|---|---|---|
| omitted or `{"mode":"shareable","publicNames":["example/lantern"]}` | visible | export aliases | public only, named only by exact permission, otherwise aliased |
| `{"mode":"personal"}` | visible | authorized logins | authorized names, including separately opted-in private data; never distribute |
| `{"mode":"anonymous"}` | alias | omitted | omitted; only coarse public care/review/steering counts |

No names are approved by default. Check that approved public names themselves
do not expose collaborators. Private rows are dropped outside personal mode.
HMAC aliases use separate subject/project/peer domains. No identity table is
exported. Dates become months or quarters. Repeated human review edges need
three observations per group. Singular operator stories may identify the
subject but never name the agent PR, other humans or linked artifacts.
Anonymous requires 30 events and at least 10 signals per selected category,
rounds down to tens, and removes the timeline. **Pseudonyms are not
anonymity.** A year, a rare combination of aggregates or background knowledge
can still identify someone. Withhold the handoff or the whole export if that
risk is unacceptable. Do not weaken thresholds to get a story.

## Editor session: input report only, output a JSON array only

1. Read the sanitized candidates, their evidence, scope and limitations.
   Use the [questions and band catalog](catalog.md), [recipes](recipes.mjs)
   and [research](research.md). Never recalculate, scrape, classify from
   names, invent numbers, quote comments or try to reverse aliases.
2. Choose **one thread** and one to eight available IDs. Favor an observed
   relationship or linked accomplishment over a high count. Set context,
   follow a project or person, reveal a contrast, **put the payoff last**.
   Drop weak or redundant beats. A short cut is better than filling bands.
   If no candidate survives, decline publication.
3. Return e.g. `["agents","steering"]` to the owner. This is the entire
   edit interface: order and selection drive the hook, evidence, reflection
   and chapter transitions. No free-form fields or arbitrary slide text.
   Keep human steering when showing agent activity. Distinguish **operator**
   (feedback, requested changes) from **author** (agent) and **integrator**
   (merge). A later commit supports a sequence, not proof of compliance.
   Never assign an agent's authored commits to the human or vice versa.

## One-month analysis instead of a deck

The **owner** substitutes `--month 11` for `--previous` in the collection
example, then runs `prepare` as above. Check `provenance.gaps` privately.
Use public-only credentials and the default shareable policy. The Node
collector keeps API responses in process; do not substitute a `gh` pipeline
whose stderr or GraphQL failure can bypass filtering. Test the boundary
with `node --test collect.test.mjs year.test.mjs` before real data. If
isolation or error containment fails, stop rather than forwarding logs.

Give a fresh, file-only child session just `report.json` and this prompt:

> Analyze the supplied public monthly report for the named subject. Return
> a private draft, not a deck or a post. Never query GitHub, request raw
> data, or infer missing values. State the UTC month (inclusive start,
> exclusive next month). Report `monthly` enumerated counts separately
> from any independently supplied search-index totals. Distinguish PRs
> opened, those also merged in-window, and issues opened. Report timeline
> candidates, attempted, unattempted, usable, complete, failed, capped and
> omitted types. Distinguish feedback events from distinct PRs; change
> requests are a subset of reviews. Credit the human's published feedback,
> then matching agent revisions, then further published human feedback.
> Do not infer causal impact, acceptance, or authorship from ordering.
> Mark null or missing stages unknown. When coverage is partial, give only
> observed lower bounds, never rates, extrapolation or absence claims.
> If no supported story survives, say so. Do not expose identifiers beyond
> the approved subject, or include individual event details.

## Owner: render, verify, release

Save only the returned array to `cut.json` in the private directory. Omit
`--plan` on both commands for an automatic cut. Use the same reviewed code,
snapshot, key, policy and cut for both. Never run editor-supplied code.

```sh
node export.mjs build --raw "$PRIVATE/raw.json" --key "$PRIVATE/export.key" \
  --plan "$PRIVATE/cut.json" --out "$PRIVATE/playback"
node export.mjs validate --raw "$PRIVATE/raw.json" --key "$PRIVATE/export.key" \
  --plan "$PRIVATE/cut.json" --out "$PRIVATE/playback"
```

The owner process recomputes evidence from scratch; it never accepts the
handoff as trusted input. It compares **every byte and path** to a fresh
render, including embedded JSON, JS, CSS, notes, links, tooltips and engine
assets. Extra maps, files, symlinks, hard links, edits or missing files fail.
Keep the private directory immutable during checks. On error quarantine the
output; never publish a partial folder. Transfer **only** the validated
playback folder, without host-injected scripts, analytics, archives of the
parent or unvalidated derivatives. Personal stays private. Remove the raw
snapshot, key and staging copies according to the agreed retention policy.

## Extending

Add a source to the private adapters and document visibility, time semantics,
deduplication and gaps. Update the schema and `privacy.mjs` projection rather
than passing through source fields. Add a referenced rule in `recipes.mjs`,
its gated computation in `analysis.mjs`, and its opening/closing in `story.mjs`.
Use a fixed vocabulary and existing card types; never interpolate uncontrolled
text. Anonymous is opt-in per rule after risk review. Add positive, negative,
missing-data and disclosure cases. Run `node --test *.test.mjs`, regenerate
the examples to a fresh directory and compare the JSON. Review offline
keyboard navigation, reading equivalents, chart scales and motion at talk
size. For new classification rules, independently label a consented sample,
report false positives and misses by source, and reject weak rules. Synthetic
fixtures establish behavior, not population accuracy.
