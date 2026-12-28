### Open SOC 2 Type 2 and read the opinion {#find-report}

#### Summary

For a GitHub Enterprise Cloud security review, obtain the applicable SOC 2 Type 2 report and read the auditor’s opinion.

#### Keywords

organization settings, compliance, GitHub Enterprise Trust Center, restricted use, SOC 1, SOC 2 Type 2, auditor’s opinion, qualifications

#### Captions

- My vendor file has a link to a public announcement. Can I close the security review?
- Get the report instead. In your organization’s settings, open Compliance. Ask an authorized owner if you can’t access the reports.
- Both downloads say Type 2. Does that mean both passed?
- That label tells you about testing over time. Choose SOC 2 for security and read what the auditor actually concluded.

#### Steps

- The selection moves to SOC 2 Type 2 for security rather than SOC 1 Type 2 for financial reporting.
- The opinion names the system, criteria and period to check before relying on the tests.

#### Reading

[
  {"type":"text","text":"In GitHub Enterprise Cloud, choose Organizations, select your organization and open Settings → Compliance. GitHub lists SOC 1 Type 2 and SOC 2 Type 2. Use View or Download for the relevant report. If you cannot access it, contact an authorized owner or visit the GitHub Enterprise Trust Center."},
  {"type":"text","text":"Use SOC 2 for the security question. Use SOC 1 when assessing controls relevant to internal control over financial reporting. Type 2 describes the examination over a period, not a pass or fail."},
  {"type":"text","text":"Record the exact title, system, reporting period and retrieval date. Read the independent auditor’s opinion and any basis for a modification. Keep the report and detailed test material within the permitted audience. No private report or test result appears here."}
]

#### Visualization

slide-type: guide
techniques: flow-diagram, illustration
composition: sequential
animation: staged-transition
devices: highlight, direct-labels

#### Rank

total: 78.8
scores: thesis 3, arc 3, focus 3, encoding 1, evidence 3, voice 3, memorability 0
fingerprint: 5ccc8b547e63
review: e060c84b-5f02-4edf-9da1-8269bfff0acb
rubric: 3
ranked: 2026-12-28
why: The access fallback and warning about Type 2 are useful, but a generic numbered menu replaces the path and the two similar download choices with successive paragraphs.
fix: Flow diagram — “Open SOC 2 Type 2 and read the opinion”: trace Settings → Compliance through a fork between the two report names to a magnified opinion with scope and dates.
