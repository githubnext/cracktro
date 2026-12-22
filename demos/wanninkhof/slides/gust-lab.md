### Do the gust and lull cancel out? {#gust-lab}

#### Summary

Equal wind changes cancel in the wind average. They do not cancel in modeled transfer velocity: squaring makes the gain from the gust larger than the loss from the lull.

#### Keywords

gusts, wind variance, mean square, synthetic lab

#### Captions

- Start at six meters per second. Use Gust size to take the same amount away in one interval and add it in the next. Will the transfer changes cancel?
- Think of those arrows as a loss and a gain. Cancel the loss against part of the gain, then share what's left across both intervals.

#### Reading

[{"type":"text","text":"Compare two synthetic, equal-duration wind intervals against steady wind at 6 m/s. Use Left and Right when the Gust size slider is focused to vary the departure from 0 to 6 m/s. Reset restores 4 m/s. Predict the average transfer velocity, then advance to reveal a second row aligned to the same zero line. Both rows show changes relative to steady wind, each in its own units."},{"type":"text","text":"At the default setting, the wind offsets are −4 and +4 m/s, giving 2 and 10 m/s. The 1992 short-term fit (Eq. 3, Schmidt number 660) squares each interval's wind. Compared with steady transfer of 11.16 cm/h, the lull loses 9.92 cm/h and the gust gains 19.84 cm/h. Averaging the two changes leaves a surplus of 4.96 cm/h, for an average of 16.12 cm/h. At zero departure the average is 11.16 cm/h; at 6 m/s departure it is 22.32 cm/h. These are modeled transfer velocities, not gas fluxes."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: custom:shared-zero-diverging-bars
composition: single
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

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 3fdb8fda8922
review: 67766418-113c-494d-833d-6068cd9d7be3
rubric: 3
ranked: 2026-12-22
why: The reviewer could sketch matching cyan arms over unequal cyan/lime arms. The held split strip shows cancellation and averaging but shares attention with the main plot.
fix: Shared-zero contrast: slide the loss over the gain on one axis, then split the exposed overhang.
