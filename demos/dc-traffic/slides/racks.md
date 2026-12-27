### Check what crosses the rack boundary {#racks}

#### Summary

Measure the rack boundary instead of borrowing a site template. CLD1 and EDU1 reverse which destination gets most server traffic, and a separate measure shows the application mix can differ even between racks in one site.

#### Keywords

rack locality, rack uplink, destination share, server traffic, application byte mix, CLD1, EDU1, PRV2, Figure 8, Figure 2

#### Captions

- You're debugging a slow service. Would you rule out its uplink based on what you saw at another site?
- No. At the campus site the uplink carries the bulk of the traffic. That tells us where to look, not what caused the slowdown.

#### Steps

- Reveal EDU1: most server traffic left its rack, reversing CLD1's split.

#### Reading

[
  {"type":"text","text":"Figure 8 (section 6.1, PDF pp. 8–9) splits the server traffic at each site into the shares staying behind and leaving its rack edge switch. Approximate stacked-bar readings: CLD1 is 76% in-rack versus 24% leaving; EDU1 is 11% in-rack versus 89% leaving. Read percentages of all server-generated traffic at the site, not the ratio of one segment to the other."},
  {"type":"text","text":"CLD1 is just one example from the cloud sites, which had a common operator. The introduction says 80% stays in-rack, while section 6.1 says nearly 75% on average. Do not turn either wording into a universal rule. The plot does not specify the exact aggregation across racks or time."},
  {"type":"text","text":"Figure 2 (section 4, PDF p. 5) measures a different share: bytes by application at individual sniffers. At PRV2_3 the majority is HTTP; at PRV2_4 the majority is Others, a catch-all, not one application. This is separate from the site-level destination comparison and does not prove an effect of service placement."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast, reveal
techniques: bar-chart
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: benson2010
  role: supporting
  claim: Figure 8 shows different rack locality by site; Figure 2 shows different application byte mixes among PRV2 sniffers.
  locator: section 6.1, Figure 8
  note: PDF pp. 8–9 for destination shares, read approximately from the stacked percentages. See section 4, Figure 2, PDF p. 5 for application mix and section 1, PDF p. 2 for the conflicting summary wording.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 27d44f4c9d42
rubric: 3
ranked: 2026-12-27
why: Median of three: rack-boundary bars make the reversal instant; measurement basis not visible.
fix: State the percentage basis and period on the bars.
