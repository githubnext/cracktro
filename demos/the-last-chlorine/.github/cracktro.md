---
deck: .
slides: slides.md
serve: ../..
audience: Technical generalists and environmental engineering students new to groundwater remediation and carbon tracers.
imageGeneration: off
visualization: editorial
---

# The Last Chlorine

An interactive reading of the 1989 laboratory study by David L. Freedman and
James M. Gossett. Original vector diagrams and reported measurements explain how
the authors traced two groundwater pollutants to ethylene without showing
complete removal of vinyl chloride in the tested bottles.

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
