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
node skills/cracktro/serve.mjs --dir demos/path-dependence --serve . --port 0
```

Open the served URL in a browser. Use **Right** and
**Left** to move through steps, **G** for the map, **N** for notes, and **Q**
to toggle motion. The final **Bibliography** links back to the slides and the
paper.

For the optional **One Strand** score, append `?score=1` before the slide
hash, then press **M** or click **Score** to listen or mute. Try
`?score=1#urn-lab`: the title's four notes sound together, one per practice.
Each voice follows its share of adopters, leveling off at 55%. Change the
seed to hear another note dominate, then weaken feedback to hear the chord
reopen, with a fifth voice for entrant E. The original chord returns once
when the fourth pilot opens the route. Reading and references stay silent.

Figure 1 is redrawn, not reproduced. The urn runs on **Replay the urn** are
synthetic, simulated live by the seeded model in [`sim/urn.js`](sim/urn.js), and
are not the paper's model or a measurement. See the
[evidence snapshot](refresh/path-dependence-paper.md) for the paper's only
reported count and what it does (and does not) measure.
