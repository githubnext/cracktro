---
name: cracktro-refresh-d3-observations
description: Recheck the 2011 benchmark and the pinned D3 Selection software snapshot used in the deck.
---

# D3 evidence and refresh

## 1. Slides

`performance` separates initialization and frame rate; the join lab is a
synthetic trace of actual node references, not the paper's benchmark.

## 2. Window & snapshot

Data delivery: snapshot. The history is fixed to the InfoVis 2011 paper.
The executable source is the independent `d3-selection` v3.0.1 release from
November 3, 2026, not a claim about what all versions do or that the release
replicates the research. Its reviewed local build is 24,514 bytes uncompressed
and 5,821 bytes with gzip `-n -9` on December 28, 2026.

## 3. Sources

- [2011 PDF](https://idl.cs.washington.edu/files/2011-D3-InfoVis.pdf), SHA-256
  `1ee71542c75574fb727f105aa49289bb20ec72f2641037a3d8822dc226841143`.
  §§6.1–6.2 and Figs. 10–11. D3, Protovis and Flash used two examples on one
  MacBook Pro with Chrome 11 beta and Flash Player 10.2. Faster initialization
  and higher frame rate are distinct findings.
- [Pinned native join](https://github.com/d3/d3-selection/blob/ec6aa4a8eaa7d52eeb7a085190ebccdfc12a14b1/src/selection/join.js)
  and [bundle provenance](../public/d3-selection/d3-selection.provenance.md).

## 4. Refresh

Verify the paper digest and review the plotted directions against the
description rather than transcribing estimated points. To update D3, follow
the vendor verification recipe and rerun the browser regression. Recheck
the D3 bibliography reference and the bundle checksum and byte counts.

Do not reuse the text's exact multipliers: the plotted stacked-graph FPS
comparison does not consistently match the prose multiplier. The deck shows
only the supported qualitative ordering as workload size grows. No raw
observations were available for reproduction. The paper is linked at its
publisher/institution rather than bundling its figures.
