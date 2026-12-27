# Generative Adversarial Nets

An interactive research talk on [Goodfellow et al.'s 2014 paper, arXiv:1406.2661v1](https://arxiv.org/abs/1406.2661v1).
Follow the two training turns, change the generator's mix, then see why
convincing individual samples and half-accurate judging do not prove a match.

From the Cracktro checkout root:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/gan --serve . --port 0
```

Serve the repository root so the shared engine is available. **Two inks**
starts on the first click or keypress unless muted. Beneath the melody,
two notes follow the generator shares, not the judge's scores. One
disappears at mode collapse; the other fades out for the optimal judge's retest.

Use **Right** and **Left** to move through steps, **G** for the map,
**N** for notes, **I** for two-page spreads, and **Q** to toggle motion. On **Balance the mix**, the
slider accepts arrow keys when focused. The final **Bibliography** links
back to the slides and the paper.

The ticket diagrams, two-category calculator, and telemetry exercise are
original illustrations, not outputs of a trained model. The paper's images
are linked, not reproduced. See the [evidence snapshot](refresh/gan-paper.md)
for the authors' reported values and what they do (and do not) measure.

The finale's reveal and inactive-slide accessibility regression can be checked
with `node --test demos/gan/gan.browser.test.mjs` from the workspace root.
It requires Playwright and a Chromium-compatible browser.
