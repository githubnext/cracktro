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

Open the printed URL. Press **Right** or **Space** to advance, or jump to
`#trace-lab`, `#reported-results`, or `#bibliography`. Open `#ontology&concept=trace`
to explore how the synthetic claim relates to its sources. The deck shares the
Cracktro runtime with the other demos; it does not call a model or download
benchmark data.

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
paper's 16 figures. See [figure attribution](figures/ATTRIBUTION.md) for
licensing, crop disclosure, and PDF page numbers.
