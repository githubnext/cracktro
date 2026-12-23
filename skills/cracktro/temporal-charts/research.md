---
keywords: temporal charts, time series, animation, static charts, research
---

# Animated charts for temporal data: when to play, when to hold still

**Use playback when motion itself answers the question. Use a persistent chart when the reader must compare moments.** A moving patch is a pattern the eye can follow; a peak that recurred five frames ago is a value the reader must remember. For a talk that asks both questions, show the animation and leave its history on screen.

[Open the offline demo](demo.html) in a browser. No build, network, or installation is required.

## What “animated” means

There are three clocks: **data time** (when observations happened), **playback time** (when the viewer sees them), and **presentation time** (when the speaker makes a point). They need not advance together. Distinguish:

- **Temporal playback:** each frame represents another observation time. An animated map can use both spatial axes for geography and use playback for the third variable, time. The cost is that yesterday's map disappears.
- **Animated transition:** the data time can stay fixed while the chart changes, for example when bars rearrange from alphabetical to ranked order. Motion explains where an item went, not how its value evolved. A transition through rank three is not a recorded third-place finish.
- **Narrative reveal:** the chart already contains history; a presenter advances a cursor, uncovers a line, or highlights an interval. This directs attention without asking the audience to reconstruct the whole trajectory. A reveal is not a live feed.

These are different interventions. An experiment showing that a transition helps a reader track a mark does not establish that playback helps a reader compare trends.

## What the evidence supports

This is a selective synthesis, not a systematic review. The rows distinguish measured outcomes from authoring advice. They should not be pooled: the tasks, controls, displays, and definitions of success differ.

| Study and comparison | What happened | Where the result stops |
|---|---|---|
| [Griffin et al., 2006](#sources): identify clusters moving across maps, animation vs. small multiples | Readers identified patterns correctly on 70.5% of animated trials vs. 64.8% of static trials and responded faster with animation. Pace interacted with cluster coherence. | Detecting coordinated motion is not reading an exact value. The experiment does not establish a universal playback speed. |
| [Heer & Robertson, 2007](#sources): transitions between statistical graphics | In two controlled experiments, animated transitions could improve graphical perception. A staged change lets readers follow a particular correspondence rather than decode simultaneous changes. | The thing changing can be the *encoding*, not the world. Staging is not evidence that more frames always help. |
| [Robertson et al., 2008](#sources): animated multivariate scatterplots vs. overlaid trails and small multiples | In analysis, both static views were faster; small multiples were more accurate than animation. Animation was fastest in the presentation condition and participants enjoyed it, yet made many errors. | Enjoyment, speed, and accuracy are different outcomes. A presenter directing attention is not the same as a reader hunting for an unknown trend. |
| [Archambault et al., 2011](#sources): dynamic node-link diagrams | Small multiples were faster on all five graph-comprehension tasks. But readers made fewer errors with animation when identifying sets of nodes or edges added in the same time slice. | A recommendation based on average time alone would hide the accuracy advantage on these tasks. Layout stability had little measured effect here. |
| [Brehmer et al., 2019/2020](#sources): animated vs. small-multiple scatterplots on phones | Across nine trend-comparison tasks with 96 participants, small multiples were consistently faster. Accuracy varied by task; the static group was slightly less confident. | A small screen is not itself a reason to animate. Target and distractor trajectories matter; confidence is not accuracy. |

Two useful lenses explain the apparent disagreement. Tversky, Morrison & Bétrancourt distinguish **congruence** (the display changes in a way that matches the phenomenon) from **apprehension** (the viewer can actually perceive the relevant change). A pulsing front can satisfy both; twelve crossing trajectories may satisfy only the first. Chevalier et al. distinguish roles such as keeping context, encoding data, and directing attention. Choose the outcome to evaluate *after* naming the role. More recent keyframe authoring systems such as Gemini2 help divide complex transitions into meaningful stages; their recommendation studies measure preferences, not whether viewers recover temporal facts more accurately.

## Choose a technique by the question

These are design recommendations informed by the studies above, not claims that each pair has been experimentally ranked.

| Reader's question | Useful motion | What to keep visible |
|---|---|---|
| Where did a front move? | Play equally spaced maps or station snapshots; keep geography and thresholds fixed. | Time stamp, legend, and a time-by-location heatmap or selected maps for checking recurrence. |
| When did a metric cross a threshold? | Reveal a line up to the narrated observation, then stop. | Time axis, threshold and full trace. Mark the first **observed** exceedance; the actual crossing may lie between samples. |
| How did one entity move through two measures? | Follow a labeled point in a fixed scatterplot, with an optional short trail. | A full trajectory with time markers; use entity small multiples when overlapping trails hide reversals. |
| Who overtook whom? | Reorder labeled bars by stable entity ID to orient the audience at a particular change. | A bump chart for rank history or lines for magnitude. Rank is not margin; label ties and membership changes. |
| Is there a recurring cycle, or just a burst? | A calendar cursor can link an episode to its date; playback alone hides repeats. | Calendar heatmap or aligned seasonal profiles; distinguish missing from zero and name the time zone. |
| What changed in a network? | Highlight entries and exits in a stable layout at a chosen step. | Before/after or small multiples and a change list. A layout algorithm moving a node is not evidence that the underlying entity moved. |

**Guard the time mapping.** Equal screen time per observation is “one sample per step,” not constant elapsed time if timestamps are irregular. Use elapsed-time spacing when velocity matters, or label a compressed gap. Distinguish an interval count from an instantaneous measurement. Hold discrete states rather than tweening imaginary observations. Break traces across unknown spans; if interpolation is a justified model, distinguish it from the samples. Fix domains and denominators across frames unless the scale change is itself the point.

**Let the viewer stop.** Start still, offer pause, replay and keyboard stepping, label the current time, and retain a static chart or table that answers the same question. Do not rely on hue, motion, audio, or an exact click time alone. For reduced-motion users, skip nonessential tweens; for live streams, separate pausing the display from stopping data collection. See [WCAG 2.2, Understanding SC 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) for the actual conditions on automatic movement and updates.

## Try it: one dataset, two ways to see time

The [demo](demo.html) shows six fixed stations, seven one-minute bins, and one shared count-to-color scale. The transit map reads one row of the heatmap at a time. Select a station to see its seven-minute bar chart, or select a bar to seek the map. The heatmap is also a labeled data table and works without JavaScript.

1. **Track direction.** Play from minute 0. The darkest cell advances from A to F through minute 5. Station positions never change, so the apparent movement is a change in counts, not a moving axis.
2. **Check recurrence.** Which station reaches nine arrivals twice, and when? Read down B: minutes 1 and 6. The final frame alone cannot establish that the earlier peak happened. Scrub back to confirm it.
3. **Name the inference you cannot make.** These are counts, not person-level trajectories. The eastward sequence does not prove that the same people crossed all six stations.

For a deck, use a presenter step to advance the map and leave the station history visible. Review the slide with motion disabled: can a reader still identify the direction and both peaks from the labeled matrix? Use the consuming deck's own sourced observations, not the demo counts, for a measured claim.

To evaluate a real design, give different readers equivalent unseen datasets, counterbalance view order, and record correctness, response time, and confidence separately for direction and recurrence. This toy example illustrates a distinction; it is not a replication or a user study.

## Sources

- Wolfgang Aigner, Silvia Miksch, Heidrun Schumann & Christian Tominski. *Visualization of Time-Oriented Data*, 2nd ed., Springer. [Book DOI](https://doi.org/10.1007/978-1-4471-7527-8). Background on temporal data and representation choices.
- Barbara Tversky, Julie Bauer Morrison & Mireille Bétrancourt (2002). “Animation: can it facilitate?” *International Journal of Human-Computer Studies* 57(4), 247–262. [DOI](https://doi.org/10.1006/ijhc.2002.1017).
- Amy L. Griffin, Alan M. MacEachren, Frank Hardisty, Erik Steiner & Bonan Li (2006). “A Comparison of Animated Maps with Static Small-Multiple Maps for Visually Identifying Space-Time Clusters.” *Annals of the Association of American Geographers* 96(4), 740–753. [DOI](https://doi.org/10.1111/j.1467-8306.2006.00514.x).
- Jeffrey Heer & George Robertson (2007). “Animated Transitions in Statistical Data Graphics.” *IEEE TVCG* 13(6), 1240–1247. [DOI](https://doi.org/10.1109/TVCG.2007.70539) · [author page](https://idl.uw.edu/papers/animated-transitions).
- George Robertson, Roland Fernandez, Danyel Fisher, Bongshin Lee & John Stasko (2008). “Effectiveness of Animation in Trend Visualization.” *IEEE TVCG* 14(6), 1325–1332. [Publisher record](https://ieeexplore.ieee.org/document/4658146) · [author page](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/).
- Daniel Archambault, Helen C. Purchase & Bruno Pinaud (2011). “Animation, Small Multiples, and the Effect of Mental Map Preservation in Dynamic Graphs.” *IEEE TVCG* 17(4), 539–552. [DOI](https://doi.org/10.1109/TVCG.2010.78).
- Fanny Chevalier, Nathalie Henry Riche, Catherine Plaisant, Amira Chalbi & Christophe Hurter (2016). “Animations 25 Years Later: New Roles and Opportunities.” *Advanced Visual Interfaces*. [DOI](https://doi.org/10.1145/2909132.2909255).
- Matthew Brehmer, Bongshin Lee, Petra Isenberg & Eun Kyoung Choe. “A Comparative Evaluation of Animation and Small Multiples for Trend Visualization on Mobile Phones.” IEEE VIS 2019; *IEEE TVCG* 26(1), 2020. [DOI](https://doi.org/10.1109/TVCG.2019.2934397) · [author manuscript](https://arxiv.org/abs/1907.03919v2).
- Younghoon Kim & Jeffrey Heer (2021). “Gemini2: Generating Keyframe-Oriented Animated Transitions Between Statistical Graphics.” [Author manuscript, arXiv:2108.04385](https://arxiv.org/abs/2108.04385).

**Reuse boundary.** This synthesis, the demo code, and its invented data are original material distributed under the [Cracktro skill's MIT license](../LICENSE). The single-file demo includes the notice so it can travel on its own. The papers are references, not bundled assets: no figures, screenshots, datasets, or source code were copied from them. Public access to a paper does not put its figures under MIT.
