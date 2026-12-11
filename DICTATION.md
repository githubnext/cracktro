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
@copilot
@msagl/core
@msagl/renderer-svg
@playwright/cli
@playwright/test
a11y
a11y.md
ado-pipelines.md
agentic workflows
AGENTS.md
aria-label
aw.agent
aw.box
aw.crew
aw.cues
aw.history
aw.lanes
aw.process
band
BANDS
brand-grid
brand.json
brand.md
build/slides.js
captions.js
child-sessions.md
CHROME_PATH
CI/CD
CLI
codegraph
CodeGraph
concept-style.md
content-rules.md
CONTRIBUTING.md
Copilot
copilot-swe-agent
cracktro
Cracktro
CracktroDeck
CracktroDeck.ansi
CracktroDeck.evidence
CracktroDeck.reducedMotion
CracktroGraph
CracktroRank
CracktroSim
CracktroUASExplorer
create_session
create-pull-request
CSS
DailyOps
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
gh-aw-bot
gh-proxy
GitHub
GitHub Actions
GitHub Pages
github-actions.md
GraphQL
graph.js
graph.md
graph/layout.mjs
illustrative
index.html
inventory.json
IssueOps
JavaScript
kicker
kinetic
kinetic.js
LabelOps
layerSep
layoutGeomGraph
LinkedIn
lsp.md
mascots
MCP
mechanics.md
medianHoursToMerge
mergedAt
MSAGL
msagl.js
node --check
node --test
nodeSep
noop
onNext
onPrev
OpenTelemetry
OTEL
pdf.js
perf.md
playwright
playwright-core
prefers-color-scheme
prefers-reduced-motion
qmd.md
README.md
rectilinear
refresh/
release-notes.md
repo-analysis.md
repo-memory
report_incomplete
requestAnimationFrame
reveal()
routeEdges
runtime.d.ts
runtime.js
safe-outputs
scaffold.mjs
serve.mjs
setup.md
sfx
sim.js
SKILL.md
SKILL_DIR
SKINS
slide-patterns.md
slides.md
SOLO
speaker-notes.md
spline
SplineBundling
SplineRouter
StraightLine
still()
story-craft.md
story-delight.md
story-evidence.md
story-rank.md
story-review.md
storytelling.md
sugiyama
SugiyamaLayoutSettings
SugiyamaSplines
SVG
synthetic
THEME
theme.md
tick(t)
timeout-minutes
TTS
TypeScript
uas-explorer.md
viewBox
visual-language.md
voice.json
voice.md
WebAudio
WebGL
WebMCP
workflow_dispatch
workflow-prompts.md
YAML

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
