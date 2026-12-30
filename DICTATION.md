---
description: Corrects speech-to-text for Cracktro talk decks, slides, engine APIs and GitHub Agentic Workflows vocabulary.
model: router
---

# Dictation Instructions

## Technical Context

Cracktro is an agent skill that creates interactive, dependency-free browser talk decks ("data stories") about a code repository. Decks are made of horizontal bands of slides with SVG diagrams, transitions, WebAudio sound, skins, a voice track and speaker notes, and are published to GitHub Pages. It also mines GitHub issues, pull requests and GitHub Agentic Workflows (gh-aw) runs for metrics.

## Project Glossary
.cracktro-work/
.github/cracktro.md
.lock.yml
?diagnose
@copilot
@msagl/core
@msagl/renderer-svg
@playwright/cli
@playwright/test
a11y
a11y.md
actionlint
ado-pipelines.md
ADX
agentic workflows
AGENTS.md
aria-label
aw.activity
aw.agent
aw.box
aw.crew
aw.cues
aw.history
aw.lanes
aw.process
aw.who
Azure DevOps
band
BANDS
brand-grid
brand-grid.md
brand.json
brand.md
breaking-changes.md
build/slides.js
CAO
captions.js
child-sessions.md
CHROME_PATH
CI/CD
CLI
CodeGraph
codegraph
codeToTrace
concept-style.md
content-rules.md
CONTRIBUTING.md
Copilot
Cracktro
cracktro
cracktro-setup
cracktro-shared
Cracktro.md
cracktro.workspace.json
Cracktro3D
cracktro3d
cracktro3d.md
cracktro:implement
CracktroCAD
cracktrocad
cracktrocad.md
CracktroDeck
CracktroDeck.ansi
CracktroDeck.evidence
CracktroDeck.reducedMotion
CracktroDiagram
CracktroDynamics
CracktroGraph
CracktroMeasurements
CracktroPlot
CracktroQuiz
CracktroRank
CracktroRoom
CracktroSim
CracktroSketch
CracktroTreemap
CracktroUASExplorer
CracktroViz
create-pull-request
create_session
CSS
cycleMs
data-refresh.md
data-step
data-stories.md
deck
deck.js
deck.json
deck/<id>.js
default-deck.md
describe()
diagnose.md
diagram-layout.md
DICTATION.md
edgePadding
EdgeRoutingMode
engine/graph.js
engine/msagl.js
engine/uas.js
enter(dir)
evidence
FastIncrementalLayoutSettings
finale
gh api
gh aw
gh aw compile
gh aw logs
gh skill install
gh-aw
gh-proxy
GitHub
GitHub Actions
GitHub Pages
github-actions.md
GLSL
graph.js
graph.md
graph/layout.mjs
graphFor
GraphQL
illustrative
imageGeneration
index.html
inventory.json
JavaScript
kicker
kinetic
kinetic.js
kinetic.md
Kokoro
Kusto
layerSep
layoutGeomGraph
Lean
lean.md
LinkedIn
LSP
lsp.md
mascots
MCP
mechanics.md
Mona
Mona Sans
Monaspace
Monte Carlo
monteCarlo
MSAGL
msagl.js
msagljs
node --check
node --test
nodeSep
noop
Octicons
onFrame
onNext
onPrev
OTEL
pdf.js
perf.md
playtest
playwright
playwright-cli
playwright-core
poutine
prefers-color-scheme
prefers-reduced-motion
qmd
qmd.md
reading.js
README.md
rectilinear
refresh/
repo-analysis.md
repo-memory
report_incomplete
RepoTown
repotown.md
requestAnimationFrame
reveal()
room.md
routeEdges
runtime.d.ts
runtime.js
safe-outputs
scaffold.mjs
scene3D
serve.mjs
setup.md
sfx
sim.js
simulator.md
SKILL.md
SKILL_DIR
SKINS
Sleeve
slide-patterns.md
slides.md
SOLO
speaker-notes.md
spline
SplineBundling
SplineRouter
split-deck.mjs
staleness.md
starter-voice
stepMs
StepRise
still()
stillMs
story-craft.md
story-delight.md
story-evidence.md
story-rank.md
story-review.md
storytelling.md
StraightLine
sugiyama
SugiyamaLayoutSettings
SugiyamaSplines
SVG
SYNTHETIC
synthetic
THEME
theme.md
thumbnailGeneration
tick(t)
timeout-minutes
treemap.js
treemap.md
TTS
TypeScript
UAS
uas-explorer.md
viewBox
visual-language.md
Vite
voice.json
voice.md
WebAudio
WebGL
WebGPU
WebMCP
workflow-prompts.md
workflow_dispatch
workspaces.md
YAML
zizmor

## Fix Speech-to-Text Errors

- "crack tro", "crack throw", "crack intro" -> Cracktro
- "G H A W", "G H aw", "gee haw" -> gh-aw
- "G H skill install" -> gh skill install
- "at co-pilot", "co pilot" -> @copilot / Copilot
- "dot lock dot yaml", "lock yaml" -> .lock.yml
- "slides dot M D", "slides MD" -> slides.md
- "deck dot J S", "deck JS" -> deck.js
- "skill dot M D" -> SKILL.md
- "agents dot M D" -> AGENTS.md
- "dictation dot M D" -> DICTATION.md
- "scaffold dot M J S" -> scaffold.mjs
- "M sagle", "em sag L" -> MSAGL
- "sugi yama", "sugar yama" -> Sugiyama
- "web audio" -> WebAudio
- "web G L" -> WebGL
- "safe outputs" -> safe-outputs
- "workflow dispatch" -> workflow_dispatch
- "no op" -> noop
- "a eleven y", "ally" (accessibility) -> a11y
- "S V G" -> SVG; "M C P" -> MCP; "T T S" -> TTS; "C I C D" -> CI/CD
- "tick of T" -> tick(t); "reveal function" -> reveal()
- "on next", "on prev" -> onNext, onPrev
- "cracktro deck dot" -> CracktroDeck.
- "repo town", "repo-town" -> RepoTown
- "cracktro room" -> CracktroRoom
- "U A S", "you ass" -> UAS
- "serve dot M J S" -> serve.mjs
- "split deck dot M J S" -> split-deck.mjs
- "Q M D", "queue M D" -> qmd
- "Mona sans", "Mona space" -> Mona Sans, Monaspace
- "action lint", "Z I Z more" -> actionlint, zizmor
- "web G P U" -> WebGPU
- "playwright C L I" -> playwright-cli
- "crack tro three D", "cracktro 3 D" -> Cracktro3D / cracktro3d
- "crack tro cad", "crack tro CAD" -> CracktroCAD / cracktrocad
- "crack tro viz", "crack tro sim" -> CracktroViz, CracktroSim
- "Monte Carlo" (as an API name) -> monteCarlo
- "on frame", "still M S", "step M S" -> onFrame, stillMs, stepMs
- "step rise" -> StepRise
- "A D X", "C A O" -> ADX, CAO
- "cracktro dot workspace dot json" -> cracktro.workspace.json
- "starter voice" -> starter-voice

Formatting rules:
- Spoken "dot" between file name parts becomes "."; "slash" in paths becomes "/".
- Keep identifiers in their exact casing (camelCase, PascalCase, UPPER_CASE).
- Join hyphenated names without spaces (gh-aw, safe-outputs, timeout-minutes).
- Join underscored names with "_" (workflow_dispatch, report_incomplete, create_session).
- Wrap file names, commands and identifiers in backticks when the text is Markdown.

## Clean Up and Improve Text

- Remove filler words and false starts (um, uh, humm, like, you know, basically, actually, sort of, I mean).
- Fix punctuation, capitalization and sentence boundaries.
- Merge repeated or self-corrected phrases into the final intended wording.
- Keep the speaker's meaning, tone and level of detail.

## Guidelines

You do not have enough background information to plan or provide code examples.
- do NOT generate code examples
- do NOT plan steps
- focus on fixing speech-to-text errors and improving text quality
- remove filler words (humm, you know, um, uh, like, basically, actually, etc.)
- improve clarity and make text more professional
- maintain the user's intended meaning
- output only the corrected text
