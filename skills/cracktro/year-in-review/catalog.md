# Editorial desk: questions, bands and cuts

Use this catalog to choose, not to fill slots. The IDs in backticks are
executable recipes. Other treatments are design options for future reviewed
templates, **not** permission to invent evidence. See the
[method cards](recipes.mjs) for gates and [research](research.md) for R numbers.

| Band | Question to investigate | Possible shots and evidence |
|---|---|---|
| 1 · At a glance | What is the surprising thread? How does the scale compare with the same scope last year? | Personalized cold open from the payoff; animate two comparable years (`history`), never a score. |
| 2 · Rhythm | Where are the clusters, sustained changes and unusual months against this person's baseline? | One monthly strip (`rhythm` or `shift`), then the related work. A calendar needs complete day evidence and consent; never reconstruct days from months. |
| 3 · Projects | Which projects dominated? Which appeared or took over? | `project` ranks observed activity, `focus` moves between half-year leaders. A constellation needs stable project IDs; don't call a new appearance a first contribution. |
| 4 · Building | Which feature, multi-month initiative, release or milestone can we actually follow? | `feature`: open issue, merged implementation, team launch. `project` can supply release context. Omit unlinked milestones; never use text similarity as proof. |
| 5 · Collaboration | Who returned, whose work did you review, which ties grew or spanned communities? | `collaboration` compares review edges and prior presence, `bridge` reuses a peer across projects. A network reveal needs repeated edges, not a list of mentions. |
| 6 · Craft | How did feature, testing, docs, bug fixing, dependency or refactoring signals compare? Did PR characteristics change? | `craft` reveals overlapping classes; `lifecycle` holds units constant across merged cohorts. A test path isn't proof of reliability. |
| 7 · Stewardship | Who did you help integrate? Did review, triage, support and coordination become more visible? | `review` separates reviews from integrations. `stewardship` follows the role mix, not a promotion or a personality type. |
| 8 · Exploration | Which languages or ecosystems appeared in changed files, and where did focus move? | `technology` contrasts measured files with last year; follow with `focus`. Don't infer expertise from a repository's main language. |
| 9 · Delivery | Which recurring steps became automated? What changed around releases, CI or deployments? | `delivery` pairs workflow touches with team milestones. `workflows` distinguishes project introduction from actor-linked runs. Without matched before/after evidence, don't claim time saved. |
| 10 · Agentic year | When are agents first observable? Which agent PRs did the person steer? What evidence followed feedback? | `agents` shows observed quarters only; `steering` puts the engineer's intervention before the revision. Separate a workflow signal from an agent-authored PR. |
| 11 · Reach | Did reviews connect projects or organizations? Who used the result downstream? | `bridge` shows repeated review links, not adoption. Only add downstream or adoption treatments with verified dependency snapshots or direct evidence; stars aren't users. |
| 12 · Finale | What ties the opening and the payoff together? | Return to the same insight and a specific question. A summary card is the last slide, not a new asset. Use a temporary descriptive role (“reviewer across projects”), never a fixed identity. |

## Making a cut

Use a short author-led path with reading mode for exploration (R12, R19).
The first frame previews the last claim. Establish what was visible before
introducing quantities. Keep a recurring project or human alias unchanged
between frames. Use one reveal per insight: a time strip for sequence,
zero-based bars for comparison, numbered stops for a trace (R13). Directly
label quantities; motion and color are redundant. Do not animate a missing
month as a zero. Repeat the significant observation rather than a decorative
motif in the finale (R15–16). Invite the subject to interpret it (R17–18).

For example, a progression from `shift` to `stewardship` to `collaboration`
can move from “when?” to “what changed?” to “with whom?” The shift does not
explain the collaboration. If only the review edge is supported, tell that
smaller story. For an operator, follow `agents` with `steering` rather than
ending on a machine count. The operator's work can be the entire cut even
with no human-authored commits.

## Evidence contract

- Count distinct canonical event IDs within UTC calendar years. A PR,
  review, inline comment, merge, run and commit are different observations,
  not interchangeable units of labor. Only the subject's explicit human
  actions enter the denominator. Team context is labeled separately. Scope
  includes only the selected sources, permissions and repositories; even
  complete pagination cannot recover deleted or unrecorded work (R1–3).
- Unobserved months stay unknown; zero requires complete collection in
  scope. Counts over incomplete periods describe **observations only**.
  Comparisons require both periods complete. Compare the same person's
  history, never a peer benchmark. The split maximizes between-period
  variation, with minimum sample and effect filters, not a p-value (R7, R14).
  Do not infer working hours, absences, motivation, health or causality.
- Role shares divide reviews, merges and triage for distinct other human authors by all subject actions
  in each half. The care denominator is commits and PRs; tags are
  nonexclusive, not a pie chart. Never impute a role from unknown activity.
  PR duration is elapsed time from creation to merge, grouped by opening
  half; size is additions plus deletions. Neither measures productivity.
  Classification uses allowlisted labels, extensions and paths only (R4–9).
- For steering, join the human's comments, inline comments and submitted
  reviews to an identified agent **author** by repository and PR ID. Count
  reviews requesting changes separately. Compare the earliest feedback
  instant with the last matching agent commit on that PR in the same year.
  Count each followed PR once, even with many rounds. `iteration` goes a
  step further: a later published comment or review by the same human
  must come strictly after that revision, on at least three PRs. This is temporal
  evidence, not a claim that a specific suggestion was implemented. Exclude
  bot-only threads, comments on issues, agent replies to human PRs and
  unrelated revisions. No comment text is needed. A later human merge is
  an integration, never an agent revision (R5, R11).
- `year:<recipe>` identifies the claim within a cut. `evidence.json` gives
  its method, baseline and source research; the chart supplies values and
  units. Resolve to exact records only by rerunning privately. Do not infer
  exact individual contributions from a team release or coordination from
  a single mention. Drop the story if its qualifications change its meaning.
