---
keywords: art direction, design decisions, source register, references, provenance
---

# Decision and source register

**Incomplete import.** The procedural art-direction report was not attached to
the request or present in the checkout. No report ordinal can be inferred from
the order of the anchors. The [CSL-JSON](bibliography.csl.json) contains the
eight requested anchors (including the requested Lasseter DOI, distinct from
the original publication in the engine references), WCAG and four precedents
from the [3D register](../cracktro3d/references.md). These are design leads,
not an assertion that a report has been imported or that thresholds are validated.
Use [the importer](import.mjs) on transcribed `{ordinal, provenance, item}` rows;
retain the returned register even for duplicates. Do not merge by title or topic.

| Check / decision | CSL IDs | Cracktro adaptation, not a published threshold |
| --- | --- | --- |
| Role coverage, stable identity, bounded relationships, single focus and callbacks | staging, narrative | All objects named; one primary per beat, paired worlds excepted. Adjacent or majority repeats prompt review. |
| Templates, rigs, depth, staging, holds and secondary action | staging, camera | Two to four bands; each move exposes an edge. No automatic camera planning. |
| Technical light, family palette, detail, contours, hazards and atmosphere | ink, shape, wcag | One accent plus a redundant cue; three families plus one hero; two-pixel warning. The shader approximates edge emphasis, not suggestive contours. |
| Copy space, contrast, dominance, visual noise, dressing | clutter, wcag | No intrusion for critical labels. Area times declared contrast and the 1.5 ratio are proxies, not feature congestion. |
| Protected silhouette, cutaway and foreground overlap | occlusion, cutaway | Bounds proxy: warn below 80% subject / 90% evidence visibility and above 15% intrusion. |
| Flat alternative, exact endpoint, stable keys, membership, order, isolated encoding | correspondence, narrative | Shared graph and absolute phase intervals. Review preference does not establish comprehension. |
| Textual conclusion, no ambient data motion, neutral export, Q and forced colors | wcag, motion, staging | HTML/SVG carries meaning; every hold must read without motion or GL. |
| Native budgets, lifecycle, deterministic replay, draw counters and projected LOD | webgl, instancing | One family at eight siblings; 76 bytes per instance. Standard caps and 1080p 60/30 target/floor are local engineering policy. |
