# Tokengeist

An interactive Paper2Cracktro demo of how multi-turn attribution traces an
agent's answer past the nearest restatement to the turns that supplied its
evidence. The trace lab lets you change recursion depth and pruning, then
challenges you to distinguish provenance from correctness.

From the repository root, run:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/tokengeist --serve . --port 0
```

Open the printed URL. Press **Right** or **Space** to advance. Press **I** to switch
to spatial spreads: **Esc** shows the whole spread, **Left/Right** zoom out and select slides,
and **Enter** opens the selected panel. Jump to
`#trace-lab`, `#reported-results`, or `#bibliography`. Open `#ontology&concept=trace`
to explore how the synthetic claim relates to its sources. The deck shares the
Cracktro runtime with the other demos; it does not call a model or download
benchmark data.

In the trace lab, **Depth limit** controls how many hops the trace follows.
**Relative cutoff** prunes candidates below a fraction of the strongest local
score; use the select or drag the ruler. At four hops, the synthetic T4
15-minute budget cap remains at 0.90 (an inclusive tie) but is pruned at 0.95.
**Reset trace** restores one hop and a 0.85 cutoff.

**Ghost Print** starts on the first click or keypress unless muted.
The title traces two fifths backward (B4, E4, A3) beneath a recurring
melody. At `#trace-lab`, E4 holds the restatement. Set depth
to four: the build ID adds A3 and the budget cap adds B4. Raise the cutoff
from 0.90 to 0.95 and only B4 fades out. These tones follow provenance,
not correctness. All other slides are silent.

The lab uses a synthetic build-log transcript and fixed scores. Its model
prunes during traversal rather than building the entire candidate graph first.
The benchmark values come from Table 2 of
[Tang, Barke, and Agarwal, arXiv:2607.22610v2](https://arxiv.org/abs/2607.22610v2);
they are reported results, not a reproduction. The evidence atlas covers the
paper's 16 figures. Choose **Show evidence** on the results slide to inspect
Table 2, or on an atlas slide to open the original figures without overlays.
See [figure attribution](figures/ATTRIBUTION.md) for
licensing, crop disclosure, and PDF page numbers.
