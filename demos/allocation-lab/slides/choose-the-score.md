### Change the score, change the winner {#choose-the-score}

#### Notes

illustrative

#### Summary

The smallest absolute gap and the smallest ratio can prefer different allocations.

#### Keywords

Partition, ratio minimization, NP-hard, additive valuations, approximation scheme

#### Captions

- Getting within a bound is different from proving no other split can beat you.
- With subtraction, Split A wins: 4 beats 5. With division, A's smaller denominator flips the result: B wins, 3.5 beats 5.

#### Steps

- Move the winner outline from Gap to Ratio. The crossing lanes keep both finish orders visible: Split A wins by Gap (4 vs 5), but Split B wins by Ratio (5 vs 3.5, in A/B order).

#### Reading

[
  {"type":"text","text":"Original synthetic comparison for identical additive valuations. The profiles (1, 5, 5) and (2, 2, 7) can both come from goods with common values (1, 2, 2, 3, 3). The absolute gaps are 4 and 5, so the first profile wins. The largest-to-smallest ratios are 5 and 3.5, so the second wins when the minimum is positive."},
  {"type":"text","text":"In the 2004 paper, exact minimization of the absolute gap is NP-hard even for two players sharing identical additive values: zero gap asks for an equal-sum partition. For general monotone value oracles, deterministic exact minimization of either objective has an exponential worst-case query lower bound. For the ratio, the paper gives a polynomial-time approximation scheme for identical additive valuations, fully polynomial when the number of players is fixed. Neither ratio result is a scheme for the absolute gap."}
]

#### Visualization

slide-type: data
analytical-intent: ranking
techniques: slope-chart
animation: staged-transition

#### Bibliography

- ref: lipton-2004
  role: supporting
  locator: section 3, pages 127–130
  note: Theorems 3.1 and 3.3 and Section 3.1.1; the positive load profiles are synthetic.
