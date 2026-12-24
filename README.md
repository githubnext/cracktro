# Cracktro

Cracktro is a coding agent skill that turns a repository or research paper into
an interactive browser presentation. Walk through a code change, trace a claim
back to its source, or let the audience test a prediction.

[Open the starter deck](https://githubnext.github.io/cracktro/demo/) · [Browse the gallery](https://githubnext.github.io/cracktro/) · [Get started](#get-started) · [Features](#features) · [Playable demos](#playable-demos) · [Contribute](#contribute)

## Cracktro in motion

| [Watch the cube reveal (7s)](https://github.com/user-attachments/assets/d7f44537-196b-423f-bde2-ffcb355218c3) | [Watch the orbital loom (16s)](https://github.com/user-attachments/assets/0070868a-334d-45c8-adcd-a6c0929de452) |
| --- | --- |
| [![Watch the cube separate into mint, blue and violet layers.](docs/exploded-cubes.jpg)](https://github.com/user-attachments/assets/d7f44537-196b-423f-bde2-ffcb355218c3) | [![Watch four strands of colored particles form a spiral galaxy.](docs/orbital-loom.jpg)](https://github.com/user-attachments/assets/0070868a-334d-45c8-adcd-a6c0929de452) |
| [Open the 3D slide](https://githubnext.github.io/cracktro/demo/#feature-cracktro3d) and press **→** twice to tilt the cube and pull its layers apart. | [Open the loom](https://githubnext.github.io/cracktro/demo/#feature-orbital-loom) and follow 544 points as they weave a sphere, a trefoil knot and a galaxy. |

## Get started

For local deck generation, use Node.js 24+ and npm. From the host repository,
install Rig and its Copilot SDK dependencies first, then Cracktro:

```bash
if [ ! -f .agents/skills/rig/SKILL.md ]; then
  gh skill install githubnext/rig rig --agent universal </dev/null
fi
(
  cd .agents/skills/rig || exit 1
  npm install --workspaces=false --ignore-scripts --no-save --no-package-lock --no-audit --no-fund &&
    node --input-type=module -e 'await import("@microsoft/copilot-sdk"); await import("./rig.ts")'
)
gh skill install githubnext/cracktro skills/cracktro --agent universal --force </dev/null
```

Ignore both installed skill directories in Git. The coordinator [checks Rig inference](skills/cracktro/setup-install.md#rig-for-child-sessions)
before research. Preview and builds need only Cracktro.

```text
/cracktro create deck
```

See the [skill guide](skills/cracktro/README.md) for prerequisites, preview
commands and examples. To try the starter in this checkout instead, see
[Open the demo in GitHub Copilot](#open-the-demo-in-github-copilot).

Hosting several talks? [Cracktro workspaces](skills/cracktro/workspaces.md)
discover each `Cracktro.md` and publish one gallery with a shared runtime,
resource library and Pages workflow.

<details>
<summary>Install options, GitHub Actions and SAML troubleshooting</summary>

The explicit skill path skips the selection prompt. `</dev/null` keeps
non-interactive shells from waiting for input. In these shells, bare
`gh skill install githubnext/cracktro` lists skills without installing one.

Without `@version`, the CLI selects the latest tagged release, falling back
to the default branch if no release exists. [Pin a reviewed release](skills/cracktro/setup-install.md#install)
for CI. In GitHub Actions, replace `vX.Y.Z` with that release:

```yaml
- uses: actions/checkout@v5
- uses: githubnext/cracktro@vX.Y.Z
```

See [action inputs](skills/cracktro/setup-install.md#install-with-github-actions),
the [release tarball installer](skills/cracktro/setup-install.md#fast-install-from-a-release-tarball)
to skip the `gh` API, or the [anonymous `curl` fallback](skills/cracktro/setup-install.md#when-saml-blocks-github-cli)
if enterprise SAML blocks access.

</details>

## Features

### Build a story from evidence

- **Start in your repository.** Discover its [docs and publishing layout](skills/cracktro/setup.md),
  scaffold a deck, and [refresh the runtime](skills/cracktro/update.md) without rewriting the slides.
- **Explain what changed.** Compare modules across milestones in a
  [Git history heatmap](skills/cracktro/git-history-visualization.md), then open a diff that shows the change.
- **Present a paper.** Turn a study into an [interactive talk](skills/cracktro/paper/SKILL.md)
  with experiments, source citations and a [bibliography](skills/cracktro/bibliography.md).
- **Keep measurements current.** Record [how to reproduce a chart](skills/cracktro/data-refresh.md),
  present a saved snapshot or run [live queries](skills/cracktro/data-refresh-live.md) on stage.

### Let the audience explore

- **Navigate a system.** Follow a request through a dependency graph with a
  [guided tour](skills/cracktro/graph-tours.md), or compare directory sizes in a
  [treemap](skills/cracktro/treemap.md).
- **Show structure and motion.** Use one [animation graph](skills/cracktro/animation-graph.md)
  to synchronize diagrams, 3D and sound. Slice through a
  [voxel model](skills/cracktro/voxels.md) or assemble a scene from
  [3D meshes](skills/cracktro/cracktro3d.md).
- **Run experiments.** Give viewers controls for a [simulation running in a Web Worker](skills/cracktro/simulator.md)
  or let them investigate a stalled pull request in [RepoTown](skills/cracktro/repotown.md).
- **Bring the room into the talk.** Run [live quizzes, votes and leaderboards](skills/cracktro/room-activities.md).

### Present, check and share

- **Control the pace.** Reveal a slide one step at a time, jump between sections
  with the slide map and follow [speaker notes](skills/cracktro/speaker-notes.md).
- **Choose the look and sound.** Switch [skins](skills/cracktro/theme-skins.md)
  and light or dark themes. Add [music that responds to the slide](skills/cracktro/soundtrack.md),
  captions and [recorded narration](skills/cracktro/voice.md). Viewers can mute sound and reduce motion independently.
- **Rehearse in a browser.** [Playtest the deck](skills/cracktro/playtest/SKILL.md),
  check [accessibility](skills/cracktro/a11y.md) and measure [performance](skills/cracktro/perf.md).
- **Publish and export.** [Integrate the deck with your site build](skills/cracktro/setup-build.md)
  or export selected slides to PDF. The landing page links to a
  [published PDF for readers without JavaScript](skills/cracktro/pdf.md#viewing-without-javascript).

## Playable demos

Open the [demo directory](https://githubnext.github.io/cracktro/demo/#feature-demos)
or pick a slide below. Use the arrow keys to advance, **G** for the slide map,
**M** for sound and **Q** for motion.

| [![A closing bracket earns bit 1 but an extra zero earns bit 0.](demos/llguidance/og.png)](https://githubnext.github.io/cracktro/demos/llguidance/) |
| --- |
| [LLGuidance: One bit per token](https://githubnext.github.io/cracktro/demos/llguidance/) — follow regex derivatives, Earley charts and trie searches into a token mask. [Source and preview](demos/llguidance/README.md) |

| [![A voxel Napoleon on a white horse in front of a striped setting sun, under the word Waterloo.](demos/waterloo/og.png)](https://githubnext.github.io/cracktro/demos/waterloo/) |
| --- |
| [Explore Waterloo](https://githubnext.github.io/cracktro/demos/waterloo/) — follow Napoleon through the mud, ridge and clock of 18 June 1815. [Source and preview](demos/waterloo/README.md) |

| [Into the Radio Shadow](https://githubnext.github.io/cracktro/demos/odyssey/) | [Generative Adversarial Nets](https://githubnext.github.io/cracktro/demos/gan/) |
| --- | --- |
| [![An illustrated city map follows a laptop into the radio shadow behind a building.](docs/radio-shadow.jpg)](https://githubnext.github.io/cracktro/demos/odyssey/) | [![A neon print lab compares three real shapes with a generator that prints only diamonds.](docs/gan-samples.jpg)](https://githubnext.github.io/cracktro/demos/gan/) |
| See what mobile apps give up as bandwidth falls. [Source and preview](demos/odyssey/README.md) | Change the generator's mix to explore mode collapse. [Source and preview](demos/gan/README.md) |

| [Trace an agent's answer](https://githubnext.github.io/cracktro/demos/tokengeist/#trace-lab) | [Compare steady and gusty winds](https://githubnext.github.io/cracktro/demos/wanninkhof/#gust-lab) |
| --- | --- |
| [![A four-hop trace reaches both the build ID and the budget cap at a cutoff of 0.85.](docs/trace-lab.jpg)](https://githubnext.github.io/cracktro/demos/tokengeist/#trace-lab) | [![Equal wind changes produce unequal losses and gains in gas transfer velocity.](docs/gust-lab.jpg)](https://githubnext.github.io/cracktro/demos/wanninkhof/#gust-lab) |
| Set **Depth limit** to **4 hops**, then raise the cutoff to **0.95**. Which source disappears? | Move **Gust size**, predict whether the changes cancel, then advance one step to see the result. |
| [Tokengeist](https://githubnext.github.io/cracktro/demos/tokengeist/) · [Source and preview](demos/tokengeist/README.md) | [The Weight of a Gust](https://githubnext.github.io/cracktro/demos/wanninkhof/) · [Source and preview](demos/wanninkhof/README.md) |

### More decks

| Deck | What to explore | Source |
| --- | --- | --- |
| [Inside the token factory](https://githubnext.github.io/cracktro/demos/onnx-webgpu/) | Six ONNX Runtime WebGPU changes and their benchmarks | [Preview guide](demos/onnx-webgpu/README.md) |
| [Organizational Path Dependence](https://githubnext.github.io/cracktro/demos/path-dependence/) | How a feedback loop locks in a choice | [Preview guide](demos/path-dependence/README.md) |
| [The Hidden Carbon Bill](https://githubnext.github.io/cracktro/demos/ocean-carbon/) | How carbon moves through marine microbes and back into the water | [Preview guide](demos/ocean-carbon/README.md) |
| [An invisible pull](https://githubnext.github.io/cracktro/demos/dark-matter/) · [Una fuerza invisible](https://githubnext.github.io/cracktro/demos/dark-matter/?lang=es-CL) | What moving stars tell us about dark matter, for families | [Preview guide](demos/dark-matter/README.md) |

### Listen to the soundtrack

Sound starts on the first click or keypress. Each deck remembers its mute
setting. Press **M** or click the speaker to toggle sound. A disabled speaker
marked **scoring not available** means the deck has no soundtrack.

- **Shuttle** plays on the starter's title, [Orbital Loom](https://githubnext.github.io/cracktro/demo/#feature-orbital-loom)
  and finale. Other sections have their own music.
- In [Every Star Has a Footnote](https://githubnext.github.io/cracktro/demos/cyp2d6/#title),
  listen for the opening question to return lower and slower in the finale,
  or follow the melody over a sustained D–A fifth on the [activity-score slide](https://githubnext.github.io/cracktro/demos/cyp2d6/#activity-score).
- In [Waterline](https://githubnext.github.io/cracktro/demos/wanninkhof/#gust-lab),
  move the gust slider to zero and back. The middle pitch stays fixed.

### Starter deck screenshots

Select a screenshot to open that slide in the live deck.

<!-- cracktro-gallery:start -->
<!-- Generated by the cracktro skill (verify/gallery.mjs); rerun it instead of editing. -->
<p align="center">
  <a href="https://githubnext.github.io/cracktro/demo/#feature-sound-and-skins"><img src="https://github.com/user-attachments/assets/7a2482ec-843f-44d5-b03a-edc20ad5c496" alt="Slide: Agents propose, a person decides" width="100%"></a>
</p>
<p align="center">
  <a href="https://githubnext.github.io/cracktro/demo/#feature-crew"><img src="https://github.com/user-attachments/assets/bebc25cd-b71f-464c-82ab-399e1add51be" alt="Slide: Agents join the crew; nobody leaves" width="49%"></a>
  <a href="https://githubnext.github.io/cracktro/demo/#feature-data-story"><img src="https://github.com/user-attachments/assets/7cb502bd-cdd4-472e-8616-a0b4b481556e" alt="Slide: One slow run stands out" width="49%"></a>
</p>
<p align="center">
  <a href="https://githubnext.github.io/cracktro/demo/#bands-lines-and-columns"><img src="https://github.com/user-attachments/assets/f8281c98-c5c4-4b3f-a38a-7e9fa909cfec" alt="Slide: → reads a band, ↓ skips to the next" width="49%"></a>
  <a href="https://githubnext.github.io/cracktro/demo/#design-a-theme"><img src="https://github.com/user-attachments/assets/07c9bde8-f2f5-4630-b4dc-ac4047788ca1" alt="Slide: One data entry restyles the whole deck" width="49%"></a>
</p>
<!-- cracktro-gallery:end -->

### Open the demo in GitHub Copilot

In a checkout of this repository, run `node skills/cracktro/scaffold.mjs --with statistics`
to generate `demo/`. In the Copilot app, enable project extensions for the trusted
checkout and reload extensions. Ask **Open the `cracktro-deck` canvas at slide
`feature-statistics`**. Click the deck to focus it, use the arrow keys to navigate,
or press **G** for the slide map. Omit the slide to start at the title.

Each panel serves just `demo/` on a temporary read-only loopback port. Cloud
sessions need a host that routes canvas loopback traffic to the sandbox. If
canvas tools or routing are unavailable, use a [private forwarded browser
preview](skills/cracktro/README.md#preview-automation) instead.

## Contribute

Start with the [contributor guide](CONTRIBUTING.md) for the source map,
debugging steps and tests. Coding agents should also read [AGENTS.md](AGENTS.md).

To report problems after creating a deck, start a fresh agent session with the
skill installed and run:

```text
/cracktro reflect on the "Create deck" session
```

The [reflection playbook](skills/cracktro/reflection/SKILL.md) reviews the
session and its child sessions for bugs and unclear instructions, then files
one anonymized issue in this repository.

## Acknowledgements

The [research bibliography and acknowledgements](docs/references.md)
credit the work that shaped Cracktro and explain how each source was used.
