---
keywords: Night shift, image examples, demo deck, preview, images
---

# Night shift

Serve `skills/cracktro/` over HTTP (for example, from the repository root
`python3 -m http.server 8080 --bind 127.0.0.1 --directory skills/cracktro`).
Open [the example](http://127.0.0.1:8080/images/examples/). Use Right and
Left for slides and reveals. The worker needs HTTP, not `file:`.

**Single Bay** starts on the first click or keypress unless muted.
The opening plucks fall an octave, two seconds apart, under a rising and
falling melody that continues over a steady kick through the whole deck.
On [Dispatch](http://127.0.0.1:8080/images/examples/#dispatch),
choose **Add two sorters**: the high C on the left becomes a low C on the
right as the wait moves from sorting to loading. The busy bay holds the
same F in the middle. The sound follows the displayed worker results, not
the button or the number of boxes. Leaving Dispatch drops the queue voices, not the tune.

| Hash | What the audience sees | Why this medium |
|---|---|---|
| `#night-shift` | `depot`, full bleed | The quiet left third leaves room for the opening question. |
| `#bottleneck` | Same plate, tighter editorial crop | Focus attention on the route through the depot, not on the count of illustrated boxes. |
| `#parcel-detail` | `parcel`, contained in a 620 × 620 frame | Isolate the unit of work; Right adds the wait and loading time without moving the image. |
| `#flow` | Native SVG | Aligned intervals show exactly where the second and third parcels wait. |
| `#dispatch` | `depot` plus the pipeline worker | Predict the effect, then choose **Add two sorters** or press Right. Reverse the comparison with Left. |
| `#takeaway` | Type alone | Leave the audience with one result and a question about the bay. |

This is a teaching model, not operational evidence. Nine identical parcels
arrive at time zero. Each stage takes two seconds, with unlimited queues and
no travel time. At six seconds both crews have shipped two. Five wait to
sort with one sorter; six wait to load with three. Busy parcels are not
waiting. Neither the art nor the belt positions are measurements.

[Image records](images.json) describe the two generated assets. The
[negative reviews](negative-reviews.json) are synthetic rejection fixtures,
not observations about these images. For matched stimuli rather than a
tour of this deck, see the [controlled study](../../playtest/image-study.md).

### Provisional calibration

An independent agent inspected eight 1280 × 720 presenter frames and the
final-step mosaic. In [rubric order](../../image-quality.md), with no visible
blockers, the judgments were:

| Slide | Scores | /100 | What to reconsider |
|---|---|---:|---|
| Night shift | 3333323333 | 96.7 | Daylight reads as before the shift, not night. |
| Bottleneck | 3233323223 | 86.7 | The repeated setting adds little; don't count the pictured parcels. |
| Parcel detail | 3233333333 | 96.7 | The change of scale clarifies the two operations. |
| Dispatch | 3332333233 | 93.3 | Flat live markers contrast with the dimensional scenery. |

These are editorial proxies, not audience measurements. Four related
positive slides cannot validate a cutoff. Keep 80 provisional and check
the rejection cases independently.
