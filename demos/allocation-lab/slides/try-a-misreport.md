### Envy-freeness can reward a misreport {#try-a-misreport}

#### Notes

illustrative

#### Summary

A rule that always picks an envy-free allocation when one exists can give a player a better bundle for misreporting.

#### Keywords

strategyproofness, private valuations, incentives, counterexample, truthful mechanism

#### Captions

- What if the numbers come from the people hoping to get the trays?
- A solver only sees the reports. Someone can move the apparent fairness boundary and improve their real outcome.

#### Steps

- Change the report of the player without the token. Their reported values tip the balance: 0.4 for their bundle, 0.6 for the other.
- Move the token. Their reported values balance at 0.5 each, while their true utility rises from 0.6 to 0.7.

#### Reading

[
  {"type":"text","text":"Small synthetic illustration of Theorem 4.1, not the paper's original numbers. A truly values goods X, Y and token at (0.6, 0.3, 0.1); B at (0.3, 0.6, 0.1). Every envy-free allocation gives each player their favorite, and either can hold the token. Take the truthful outcome where B receives the token."},
  {"type":"text","text":"If A reports (0.4, 0.5, 0.1) while B reports truthfully, B must receive Y for a reported envy-free split, so A must receive X plus token to reach half the reported total. A's true utility rises from 0.6 to 0.7. If the truthful outcome initially gives the token to A, exchange their roles. This does not prove impossibility for every approximate mechanism."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
techniques: bar-chart, custom:reported-bundle-balance
animation: staged-transition

#### Bibliography

- ref: lipton-2004
  role: methodology
  locator: section 4, page 130
  note: Theorem 4.1; original three-good illustration instead of the paper's almost-divisible egg example.
