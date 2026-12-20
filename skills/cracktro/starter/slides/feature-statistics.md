### One review workflow, five questions {#feature-statistics}

#### Notes

illustrative

#### Summary

Would you cut extra reviews? Compare the observed merge gap with the effect of replaying each fictional pull request both ways. Survey responses, a bootstrap interval, sequential CI checks and held-out predictions show four other questions the same team can ask.

#### Keywords

statistics, simulation, population, sampling, inference, Bayes, regression, causal modeling, pull requests, code review

#### Captions

- If a pull request takes longer when it gets extra review, should we cut back on reviews?
- First, ask which changes get that extra attention. The trickiest ones might take longer anyway.
- So predicting a delay and explaining it are different jobs?
- Exactly. Regression can predict a delay. A causal model lets you try both review policies on the same simulated changes, under assumptions you choose.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: overview-to-detail
techniques: bar-chart, dot-plot, interval-plot, scatter-plot, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: move from choosing a process model in #feature-simulators to choosing a statistical question about a review workflow
