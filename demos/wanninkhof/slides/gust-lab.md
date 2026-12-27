### Do the gust and lull cancel out? {#gust-lab}

#### Notes

illustrative

#### Summary

Equal wind changes cancel in the wind average. They do not cancel in modeled transfer velocity: squaring makes the gain from the gust larger than the loss from the lull.

#### Keywords

gusts, wind variance, mean square, synthetic lab, draw your prediction

#### Captions

- We spend equal time below and above six meters per second. As the gusts grow, will transfer stay the same? Pause and sketch your guess.
- Compare the dashed prediction with the solid model. Squaring both wind speeds makes the gain larger than the loss. The hatched gap shows where the prediction differs.

#### Reading

[{"type":"text","text":"Compare two synthetic, equal-duration wind intervals against steady wind at 6 m/s. Sketch the average transfer velocity for gust sizes from 0 to 6 m/s. With the plot focused, Left and Right choose a size, Up and Down adjust the guess, Enter marks a point and Delete clears it. Commit locks the prediction locally. Next step reveals the model and hatches the gap. Without a guess, an example assumes no change. Go back a step to revise. Reset clears the prediction and restores 4 m/s."},{"type":"text","text":"At the default setting, the wind offsets are −4 and +4 m/s, giving 2 and 10 m/s. The 1992 short-term fit (Eq. 3, Schmidt number 660) squares each interval's wind. Compared with steady transfer of 11.16 cm/h, the lull loses 9.92 cm/h and the gust gains 19.84 cm/h. Averaging the two changes leaves a surplus of 4.96 cm/h, for an average of 16.12 cm/h. At zero departure the average is 11.16 cm/h; at 6 m/s departure it is 22.32 cm/h. These are modeled transfer velocities, not gas fluxes."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: line-chart, custom:hatched-prediction-gap
composition: superposed
animation: progressive-reveal

#### Bibliography

- ref: wanninkhof-1992
  role: methodology
  claim: The lab uses the paper's short-term quadratic at fixed Sc. Its winds are constructed, not observed.
  locator: page 7376
  note: Eq. 3.
  display: footer

#### Evidence

docs: refresh/wanninkhof-paper.md

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: fd68508dc53f
rubric: 3
ranked: 2026-12-23
why: Focus/encoding: the small cryptic 'cancel the lull loss / split what's left' mini-bars compete with the lopsided bars and +4.96 readout; the squared k(u) curve causing the asymmetry is never shown.
fix: Data-stories §8 convexity reveal: plot k=0.31u², drop 2/6/10 m/s onto it and animate the chord midpoint rising above the curve; title 'Squaring makes the gust outweigh the lull.'
