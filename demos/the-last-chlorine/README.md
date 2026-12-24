# The Last Chlorine

An interactive reading of [Freedman and Gossett's 1989 study](https://pmc.ncbi.nlm.nih.gov/articles/PMC203047/):
follow a chlorinated solvent to its endpoint, then decide what the
measurements can actually prove.

Run this from the repository root and open the printed preview URL:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/the-last-chlorine --serve . --port 0
```

Use the arrow keys to advance and rewind, **G** for the map, **Q** for reduced
motion, or **M** to hear the optional soundtrack. On the finale, **Reveal
answer** exposes the takeaway visually and to assistive technology; **Reset
question** hides it again. The
[slide notes](slides.md) and [measurement provenance](refresh/freedman-gossett-paper.md)
can be read without opening the deck.
