# The Weight of a Gust

An interactive guide to [Rik Wanninkhof's 1992 study](https://doi.org/10.1029/92JC00188). Compare winds with identical means, trace the fit back to radiocarbon estimates, and see where a wind-only model stops being useful.

From the repository root:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/wanninkhof --serve . --port 0
```

Use the arrow keys to advance and reveal the builds. On **Do the gust and lull cancel out?**, use Tab to reach the gust slider, then the arrow keys to change the gust size. Reset returns it to 4 m/s; after advancing, the right card shows the two-interval average and its surplus over steady wind. The experiment is synthetic; it does not simulate physical ocean flow. See the [archival evidence ledger](refresh/wanninkhof-paper.md) and the bibliography at the end of the talk.

At `#surface`, predict the net CO₂ direction, then advance to [open the water column](stories/surface.json). Advance again to swap the pressures, then once more to compare winds. Arrow widths are schematic, not measured ratios.

Press **I** (or open `?layout=spatial#gust-lab`) to read the same slides as two-page spreads. **Enter** opens a panel and **Esc** zooms out, keeping your gust size and build. Browsing spreads leaves the 3D cutaway asleep; it starts only once `#surface` becomes the current slide.

**Waterline** starts on the first click or keypress unless muted.
Four glass notes alternate above and below a steady A on the cover.
At `#gust-lab`, set **Gust size** to zero to hear the A alone. Raise it
to bring back the rolling melody and two notes a fifth on either side of
the mean. The two notes follow the wind
arrows, not transfer velocity. The score fades out at the calculation and
stays silent through the evidence, closing exercise and references.

The citation buttons below the slide content open individual references. The
[#bibliography](https://githubnext.github.io/cracktro/demos/wanninkhof/#bibliography)
appendix links back to the slides that cite each work.
