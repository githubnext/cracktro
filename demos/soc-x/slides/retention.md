### Can the log reach back eight days? {#retention}

#### Summary

The enterprise audit log keeps Git events for less time than other events, so a push can fall out of reach before a review begins.

#### Keywords

GitHub Enterprise Cloud, retention, push event, rolling window, inclusive dates, duration comparison, lookback

#### Captions

- April through September sounds close to the general log window. Surely a push from last week is safe?
- Count both endpoints and those months span 183 days. But the event type matters more than the report length.
- Which clock applies to our push?
- Git events get seven days in this log. Eight days later we need an earlier capture, even if we can still read the approval.

#### Steps

- The Git bar reaches seven days. The dashed marker at eight days lies beyond it. This limit does not apply to the approval.

#### Reading

[
  {"type":"text","text":"The bars share a zero baseline and a linear scale in days. GitHub’s December 2024 announcement covers 1 April through 30 September 2024. Count both dates: April 30 days, May 31, June 30, July 31, August 31 and September 30, for 183 calendar days."},
  {"type":"table","caption":"Duration comparison against a hypothetical 183-day lookback","columns":["Duration","Days","Days short"],"rows":[["Historical reporting period",183,0],["Enterprise audit log, generally",180,3],["Git events in that log",7,176]]},
  {"type":"text","text":"GitHub Enterprise Cloud documentation checked on 28 December 2026 gives the two rolling retention windows. Subtract each from 183 to get the shortfalls. This compares lengths only. It does not measure lost events, establish retention in 2024 or imply a SOC retention requirement."},
  {"type":"text","text":"Fictional lookup: eight full days after the push for change #418, the day-eight marker sits outside the seven-day Git event window. That window does not control the lifetime of the commit or the pull request review. Look for a prior export or stream. Absence from the current log cannot rule out a push."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: contrast, reveal
techniques: bar-chart
composition: single
animation: progressive-reveal

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 069bd22e72f5
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The tiny Git bar against two long spans is striking and sourced, but comparing against 183 days squeezes the crucial one-day miss into about two pixels; no qualifying inner chart motion was detected.
fix: Bar chart — “Day eight is too late for Git events”: grow the marks on the shared scale, then enlarge days zero through eight so the probe visibly overshoots the seven-day bar.
