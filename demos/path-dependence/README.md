# Organizational Path Dependence

An interactive research talk on Sydow, Schreyögg and Koch's *Organizational
Path Dependence: Opening the Black Box* (Academy of Management Review 34(4),
2009), read from the [pre-publication proof PDF](https://www.wiwiss.fu-berlin.de/forschung/pfadkolleg/downloads/summer_school_2009/Paper_Sydow_Schrey__gg_Koch.pdf).
Watch options narrow through three phases into a lock-in, replay an
increasing-returns urn, meet the four self-reinforcing loops, tell path
dependence apart from its look-alikes, and learn the test the authors propose:
no loop, no path.

From the Cracktro checkout root:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/path-dependence --serve . --port 0
```

Open the served URL in a browser. Use **Right** and
**Left** to move through steps, **G** for the map, **N** for notes, and **Q**
to toggle motion. The final **Bibliography** links back to the slides and the
paper.

**One Strand** starts on the first click or keypress unless muted.
Try `#urn-lab`: the cover melody continues over four notes sounding together, one per practice.
Each voice follows its share of adopters, leveling off at 55%. Change the
seed to hear another note dominate, then weaken feedback to hear the chord
reopen, with a fifth voice for entrant E. The original chord returns once
when the fourth pilot opens the route. Reading and references stay silent.
Manual urn runs announce the final leader, lock-in verdict and entrant picks
to screen readers.

Figure 1 is redrawn, not reproduced. The urn runs on **Replay the urn** are
synthetic, simulated live by the seeded model in [`sim/urn.js`](sim/urn.js), and
are not the paper's model or a measurement. See the
[evidence snapshot](refresh/path-dependence-paper.md) for the paper's only
reported count and what it does (and does not) measure.
