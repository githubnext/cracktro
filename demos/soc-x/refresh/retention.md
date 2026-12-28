---
name: cracktro-refresh-retention
description: Recompute the measured data on the cracktro "Retention" slide and update public/deck/retention.js.
---

## Workflows mined

| Workflow file | Repo | Role in the slide's flow | Signal mined |
| --- | --- | --- | --- |
| None | N/A | Enterprise audit-log lookup | Public report dates and documented retention windows only |

## 1. Slide

Find `retention` in `public/deck/retention.js` and `slides/retention.md` (band `trail`).
Compare three durations on one linear scale in days: report period **183**, enterprise audit log **180** generally, **7** for Git events.
Reveal a fictional lookup **eight full days after a push**. A pull request approval is a different record.

## 2. Window & snapshot

**2024-04-01 through 2024-09-30 inclusive** is the fixed report example. **2026-12-28** is the documentation snapshot.
Data delivery: snapshot. Preserve the dated comparison through every reveal; no live requests or rolling report substitution.

## 3. Sources

- [GitHub changelog, 6 December 2024](https://github.blog/changelog/2024-12-06-the-latest-github-and-github-copilot-soc-reports-are-now-available/), opening paragraph: the announced reports apply from April 1 to September 30, 2024.
- [GitHub Enterprise Cloud, Audit log for an enterprise](https://docs.github.com/en/enterprise-cloud@latest/admin/concepts/security-and-compliance/audit-log-for-an-enterprise), “What are audit logs?”: 180 days generally; seven days for Git events.

## 4. Queries

`ev-span`: Count each calendar date once, including both endpoints, for the announced period only.
`ev-gap`: For a hypothetical lookback of that length ending at lookup, compare both documented durations separately.
Measure days beyond each window, floored at zero. These are exact duration comparisons, not event counts or estimates.
Read §3, check product and event type, then transcribe the dates and windows into this offline calculation:

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
const day = iso => Date.parse(iso) / 86400000;
const start = day('2024-04-01'), end = day('2024-09-30');
assert.ok(Number.isInteger(start) && Number.isInteger(end) && start <= end);
const period = end - start + 1;
const audit = 180, git = 7;
const gap = n => Math.max(0, period - n);
assert.equal(period, 30 + 31 + 30 + 31 + 31 + 30);
console.log(JSON.stringify({start, end, period, audit, git, auditGap: gap(audit), gitGap: gap(git)}));
JS
```

Baseline (UTC day ordinals; all durations in days):
`{"start":19814,"end":19996,"period":183,"audit":180,"git":7,"auditGap":3,"gitGap":176}`

## 5. Update steps

Recheck both sources before presenting. If either changes, revisit `reconsider` before replacing the approved snapshot.
Update labels, bar lengths, annotations, caption dates, notes, citations, ledger and proof together.
Keep the fictional request distinct from the measured dates. Check the host refresh index and any content-rule exceptions.

## 6. Validation

The six full months sum to 183 dates. Both source endpoints and both windows are present. No sampling or event data.
A 183-day lookback would exceed the general window by 3 days and the Git window by 176. Neither gap measures missing records.
Run §4 and the proof below. From the repository root run `node --check demos/soc-x/public/deck/retention.js` and
`node skills/cracktro/story/check.mjs demos/soc-x/refresh/retention.md`. Check public content rules and both source links.
Capture both holds in preview. Check exact lengths, dates, the fictional label and reverse navigation, including reduced motion.

## 7. Pitfalls

Do not count the announcement date, use the next reporting cycle or mistake the default search display for retention.
Compare lengths, not overlapping dates. Do not infer 2024 retention, SOC requirements, audit findings or whether a push occurred.
An earlier export or stream may exist. The seven-day limit concerns Git events in this log, not commits or approvals.

## Lean

Run from `demos/soc-x`: `sed -n '/^```lean$/,/^```$/p' refresh/retention.md | sed '1d;$d' | lean --stdin`.
The proof checks arithmetic for ordered UTC dates and whole-day windows, not the source texts.

| Claim on slide | Lean theorem | Code (path:line) |
| --- | --- | --- |
| Inclusive period: 183 days | `inclusive`, `span_baseline` | `refresh/retention.md:41` |
| Hypothetical gaps: 3 and 176 days | `gap_rule`, `gap_baseline` | `refresh/retention.md:43` |

```lean
def span (start finish : Nat) := finish - start + 1
def gap (period window : Nat) := period - window
-- intent: Count both dates, even for a single date.
-- code: refresh/retention.md:41
theorem inclusive (a b : Nat) (h : a ≤ b) : a + span a b = b + 1 := by unfold span; omega
-- intent: The announced period spans 183 calendar dates.
-- code: refresh/retention.md:41
theorem span_baseline : span 19814 19996 = 183 := by decide
-- intent: Count only days beyond the window, never a negative shortfall.
-- code: refresh/retention.md:43
theorem gap_rule (p w : Nat) : gap p w + min p w = p := by unfold gap; omega
-- intent: The same length would exceed the two windows by 3 and 176 days.
-- code: refresh/retention.md:43
theorem gap_baseline : gap 183 180 = 3 ∧ gap 183 7 = 176 := by decide
```

## Story

```json story
{
  "id":"retention","workflows":["enterprise-audit-log-lookup"],"status":"measured",
  "spatial":{"candidate":false,"reason":"The question is exact duration, not physical scale. Flat aligned lengths need no viewpoint, assembly, route, spatial population or camera movement."},
  "engines":{"considered":["plot","animation-graph"],"reason":"Use a common linear bar scale for the fixed durations and a reversible presenter signal for the lookup. No simulation or imagery."},
  "intent":{
    "source":"prompt","provenance":["Cracktro.md §Audience and trail storyboard","refresh/deck.json §trail"],
    "problem":"A reviewer wants to identify a push eight days later and has a dated approval.",
    "outcome":"Choose which evidence to preserve before the Git window closes.",
    "mechanism":"Compare the age of the push with the Git-specific window, not the broader audit-log window.",
    "beneficiaries":"Engineers collecting change records and reviewers checking a particular release.",
    "success":["The reader names the seven-day exception and asks for an earlier capture of the push."],
    "questions":["How long was the announced report period?","Which window applies to a push eight days ago?"],"evolution":[]
  },
  "evidence":[
    {"id":"ev-dates","level":"context","claim":"GitHub announced a report period from April 1 through September 30, 2024.","source":"https://github.blog/changelog/2024-12-06-the-latest-github-and-github-copilot-soc-reports-are-now-available/ (opening paragraph)","window":"2024-04-01..2024-09-30","snapshot":"2026-12-28"},
    {"id":"ev-span","level":"context","claim":"Counting both endpoints gives 183 calendar days.","source":"refresh/retention.md §4","derived_from":["ev-dates"],"value":"183 days","window":"2024-04-01..2024-09-30 inclusive","snapshot":"2026-12-28"},
    {"id":"ev-windows","level":"mechanism","claim":"GitHub Enterprise Cloud documents a seven-day exception for Git events in its enterprise audit log.","source":"https://docs.github.com/en/enterprise-cloud@latest/admin/concepts/security-and-compliance/audit-log-for-an-enterprise (What are audit logs?)","value":"180 days generally; 7 days for Git events","window":"Rolling lookback as documented on 2026-12-28","snapshot":"2026-12-28"},
    {"id":"ev-gap","level":"context","claim":"A lookback as long as that report period would exceed both documented windows.","source":"refresh/retention.md §4","derived_from":["ev-span","ev-windows"],"value":"3 days generally; 176 days for Git events","window":"Length of 2024-04-01..2024-09-30 inclusive versus windows documented 2026-12-28","snapshot":"2026-12-28","uncertainty":"Hypothetical duration comparison only; no event availability was measured."}
  ],
  "narrative":{
    "patterns":["discovery","prevention"],"structure":"reversal","techniques":["juxtaposition","callback","specificity"],
    "thesis":"Eight days after a push, the Git event falls outside the enterprise audit log’s seven-day window. Ask for an earlier capture.",
    "limits":["Fictional lookup, not an observed event.","The 2024 dates supply a length only. Today's documentation establishes neither historical retention nor an audit obligation."],
    "beats":[
      {"assertion":"GitHub announced a 183-day period. Even the general 180-day log window is shorter.","visual":"Align the dated period and general log window at zero. Ask where the push belongs.","evidence":["ev-dates","ev-span","ev-windows","ev-gap"]},
      {"assertion":"Git events have a seven-day window. The fictional push is already eight days old.","visual":"Reveal the short Git bar and the day-eight annotation without rescaling the comparison.","evidence":["ev-windows"]}
    ]
  },
  "concepts":[
    {"stars":5,"name":"Duration register","metaphor":"none","mechanics":"Read three labeled rows and reveal the relevant row.","scores":{"intent":3,"mapping":2,"evidence":3,"surprise":1,"comprehension":3,"originality":1,"feasibility":3},"visual":{"techniques":["table"],"composition":"single","animation":"progressive-reveal","scores":{"perception":2,"accuracy":3,"memorability":1,"accessibility":3,"originality":1,"performance":3}}},
    {"stars":7,"selected":true,"name":"Measure the reach","metaphor":"lookback ruler","mechanics":"Set the historical length beside the current windows. Reveal which reach applies to the push.","rationale":"An aligned scale makes seven days visibly short without hiding the small difference between 180 and 183.","scores":{"intent":3,"mapping":3,"evidence":3,"surprise":3,"comprehension":3,"originality":2,"feasibility":3},"visual":{"techniques":["bar-chart"],"composition":"single","animation":"progressive-reveal","scores":{"perception":3,"accuracy":3,"memorability":3,"accessibility":3,"originality":2,"performance":3}}},
    {"stars":9,"name":"Calendar tear-off","metaphor":"tear-off calendar","mechanics":"Turn a page for each day until a lookup reaches the eighth page.","scores":{"intent":2,"mapping":2,"evidence":2,"surprise":3,"comprehension":2,"originality":3,"feasibility":2},"visual":{"techniques":["unit-chart"],"composition":"sequential","animation":"staged-transition","scores":{"perception":2,"accuracy":2,"memorability":3,"accessibility":2,"originality":3,"performance":2}}}
  ],
  "metaphor":{"world":"lookback ruler","mapping":[{"source":"ruler origin","target":"zero elapsed days"},{"source":"measured length","target":"duration in days"},{"source":"mark past the short bar","target":"fictional push eight days old"}],"mechanics":["visualization: use one day scale with direct labels","revelation: expose the Git exception on advance","interaction: reverse to reconsider the initial prediction"]},
  "layout":"Measured chart that animates into evidence: aligned duration bars",
  "interaction":"Predict whether the push is in range. Advance to reveal the Git exception; reverse to restore the question.",
  "band":{"id":"trail","role":"Between the review record and the replay, expose why the push needs a separate, timely capture."},
  "visualization":{"takeaway":"The general window is not the Git window.","audience":"Engineers and vendor reviewers familiar with pull requests but new to assurance.","data":"Three durations in days: one historical inclusive span and two documented rolling windows. The eight-day request is fictional.","intent":["comparison","temporal"],"patterns":["contrast","reveal"],"engines":{"considered":["plot","matrix"],"reason":"Linear bar lengths show the contrast directly. A matrix needs counting and invites calendar overlap."},"inventory":"The duration comparison separates the revision check from the replay that joins a push notification to an export."},
  "review":{"stage":"slide","reviewer":"editor","scores":{"intent":3,"mechanism":3,"grounding":3,"significance":3,"metaphor":2,"delight":2,"visual":2,"originality":2,"honesty":3,"coherence":3},"notes":"Independent review of the rendered retention slide confirmed the dates, durations, scale and reversal. The labeled day-eight marker matters because the one-day gap is small at this scale.","tests":{"removal":"The dated spans still support the comparison without a ruler.","substitution":"The seven-day Git exception is specific to this lookup, not a generic approval deadline.","causality":"The 3- and 176-day differences are hypothetical, not lost events or control failures.","diversity":"The bars compare durations while the adjacent diagrams trace identifiers and combine records.","encoding":"The three bars share a zero and scale. The labeled Git window ends before day eight, and reversing restores the initial comparison."}},
  "reconsider":["GitHub changes the dates, product scope, event classification or retention windows.","The case age no longer exceeds the Git window or the story assumes a prior capture at lookup.","An updated period or window changes the sign of either comparison."]
}
```
