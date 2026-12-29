---
deck: .
category: Science
description: Follow chlorine and carbon tracers through a landmark 1989 groundwater-remediation study of PCE and TCE.
tags: science, chemistry, biology
slides: slides.md
serve: ../..
publish: references, refresh, slides
url: https://githubnext.github.io/cracktro/demos/the-last-chlorine/
social-image: https://githubnext.github.io/cracktro/demos/the-last-chlorine/og.png
social-image-alt: The Last Chlorine. A vinyl chloride molecule with one chlorine tag waits at a lock before chlorine-free ethylene.
audience: Technical generalists and environmental engineering students new to groundwater remediation and carbon tracers.
imageGeneration: off
visualization: editorial
---

# The Last Chlorine

An interactive reading of the 1989 laboratory study by David L. Freedman and
James M. Gossett. Original diagrams and reported measurements show ethylene
formation from PCE and TCE, with a carbon tracer linking PCE to ethylene.
None of the tested bottles cleared all its vinyl chloride.

## Audience

No background in organic chemistry, microbiology, or isotope tracing is
assumed. Readers should leave able to distinguish three claims in a new
cleanup report: the parent pollutant disappeared, the endpoint formed from it,
and conversion was complete. This is a historical laboratory study, not a
field treatment guide.

## Preview

From the repository root:

```sh
node skills/cracktro/serve.mjs --dir demos/the-last-chlorine --serve . --port 0
```

Open the printed URL. Use Right and Left to step through the experiments,
G for the slide map, M for the optional soundtrack, and Q to toggle animation.
The [source and measurement notes](../refresh/freedman-gossett-paper.md)
distinguish the reported values, schematic visuals, and hypothetical finale.
