### When will the project ship? {#experiments}

#### Notes

illustrative

#### Summary

Sample implementation and review durations for an April 1 start. Compare the usual review process with one that takes half as long. Each advance adds 10,000 paired trials.

#### Keywords

simulation, Monte Carlo, experiments, uncertainty, project dates, paired trials, percentile

#### Captions

- Can we promise the average finish date?
- The average hides the late finishes. Look at the date by which nine out of ten simulated projects finish instead.
- How do we know the faster group didn't just get easier projects?
- We pair the trials. Each pair shares the same implementation time, and only review gets faster.

#### Reading

[{"type":"text","text":"Each project starts on April 1. Implementation ranges from four to fifteen days, with eight most likely. Review ranges from one to eight days, with three most likely. Halving review time leaves implementation unchanged. The P90 date rounds the estimated 90th percentile up to midnight; it is not a guarantee."}]

#### Visualization

slide-type: data
analytical-intent: distribution, comparison
narrative-pattern: contrast
techniques: table, custom:live-simulation, custom:paired-trial-diagram
composition: single
animation: custom:manual-advance
devices: direct-labels
continuity: move from the two time paths in #dynamics to many possible finish dates for the same project
