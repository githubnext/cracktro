# Cracktro slide list

Ordered slides of this deck, linked by stable Id (`#<id>`), never by position. Format: one `###` section
`<Heading> {#<id>}` per slide, then `####` fields Notes (optional: `illustrative`), Summary, Keywords, Captions,
Visualization (optional, agent-only: `key: value` lines classifying the drawn visualization; see the skill's
`visual-language.md`).
Band headers are generated from `BANDS` in deck.js (they have no deck/ file); list them too, with a Summary starting `Band header (<band>):`.
This starter is a tutorial about the deck itself: replace its sections together with the slide files in deck/ (one `deck/<id>.js` per slide, loaded by a script tag in index.html).
For a new talk without the tutorial, run `scaffold.mjs --minimal` before editing. The scaffold never overwrites
existing talk files; it seeds captions.js once, and the docs build refreshes captions after changes to this list.

### %TITLE% {#title}

#### Summary

Turn a repository into a talk your agent can keep current. The opening reveals three steps: copy the skill install command, invoke Cracktro in your agent, then open the generated deck in a browser. The slides that follow demonstrate what that deck can do.

#### Keywords

cracktro, tutorial, starter, getting started, gh skill install, copy command, generate, present

#### Captions

- Welcome to Cracktro! Is this a talk I'd have to build and maintain by hand?
- No. Start with the GitHub CLI command on screen: it gives your agent the skill, not a finished talk.
- So where does my own deck come from?
- Invoke Cracktro in your agent and tell it what your audience should learn. Open the generated deck in a browser. You're already looking at what that can become.

#### Reading

[{"type":"text","text":"Install: run `gh skill install githubnext/cracktro skills/cracktro --agent universal` in your repository. Generate: invoke Cracktro in your agent and ask for a talk about your repo. Present: open the generated deck in a browser. This tutorial shows what an interactive deck can do."}]

#### Visualization

slide-type: guide
techniques: custom:command-chip
composition: custom:three-stage-path
animation: custom:staged-reveal

### Slides can answer back {#features}

#### Summary

Band header (Features): watch a system run, look closer at the evidence, then try a scene that responds. Each press uncovers a chapter of clickable demos; the map marks where they sit in the deck.

#### Keywords

features, showcase, stage, visuals, diagrams, interaction, data, demo

#### Captions

- Up next, the Features section. Does motion just make a slide look busier?
- Start with the checks around a workflow run: motion lets you follow one packet through them. Then compare runs and look for what you'd miss at a glance.
- When do I get to try something myself?
- Open the city or the queue simulation. You go from watching what a system does to changing what happens next.

#### Reading

[{"type":"text","text":"The highlighted band in the map leads from animated workflow checks and data stories through click-to-inspect nodes and interactive worlds to moving diagrams and code. The tiles are shortcuts to the demos."}]

#### Visualization

slide-type: guide
techniques: custom:band-map, custom:action-tiles
composition: custom:agenda-divider
animation: custom:chapter-reveal

### Three checks wrap every workflow run {#feature-stage}

#### Notes

illustrative

#### Summary

Motion makes invisible layers visible: three illustrative checks wrap one workflow run, a travelling packet lights each as it crosses, and the labels still carry the story with motion off.

#### Keywords

opening, layers, rings, packet, workflow, input checks, token limits, output review, security, motion, reduced motion, illustration

#### Captions

- Here's one agent run: an issue goes in, a pull request comes out. So where are the safety checks?
- In a running system you can't see them, so we wrap them on one at a time, then send a single packet through.
- And every layer lights up as it passes. Is that why it moves?
- Exactly, that's where motion earns its place. Turn it off and the labels still tell it, and it's a picture, not a security assessment.

#### Reading

[
  {"type":"text","text":"In this illustrative diagram, an issue enters a workflow run and leaves as a pull request. Input checks filter what comes in, a token limit allows only what the run needs, and output review checks what goes out. A travelling packet lights each layer as it crosses; with motion off, the labelled layers carry the same story. It is a visual model, not a security assessment."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow, hierarchy
narrative-pattern: accumulation, journey
techniques: custom:boundary-rings, illustration
composition: single
animation: progressive-reveal, custom:travelling-packet
devices: direct-labels, highlight

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 47ebb6cfdfb8
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Boundary map with travelling packets': let the packet visibly stop at a failing ring once so the Peak shows a check doing work; title "Nothing leaves a run without crossing three checks"

### Agents propose, a person decides {#feature-sound-and-skins}

#### Notes

illustrative

#### Summary

Agents can fan one scheduled run out into parallel work, but every result rejoins at a maintainer who accepts, merges or sends it back; the stepped, moving flow lands on that human decision.

#### Keywords

flow, swimlane, hand-off, fan-out, fan-in, agents, trigger, maintainer, review, decision, ask for changes, travelling packet, motion

#### Captions

- One schedule wakes three agents at once. Drawn all together, wouldn't that look like chaos?
- It would, so we go step by step: the work fans out, then every result travels back to the same place.
- And who's waiting at that place?
- A person. Each result gets a yes or a not yet, and nothing ships before that. Motion shows the route; the decision stays human.

#### Reading

[
  {"type":"text","text":"In this illustrative run, a schedule starts three agents in parallel: one investigates the issue, one drafts a fix and one updates the docs. Their findings, pull request and docs draft travel back to one maintainer. The maintainer accepts the findings, merges the fix and asks for changes on the docs, which go back to the agent for another pass. Moving packets show where the work goes; with motion off, the labelled paths carry the same story."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: journey
techniques: swimlane, flow-diagram, illustration
composition: single
animation: progressive-reveal, custom:travelling-packet
devices: direct-labels, highlight, annotation

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 9c6a33ea1c2c
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Router / hub fan-out' with a distinct return beat (one result sent back) so it differs from the packet in #feature-stage; title "Three agents fan out; one maintainer decides what ships"

### An agent loops until the evidence answers {#feature-interaction}

#### Notes

illustrative

#### Summary

An agent's loop has no fixed length: in a simulated run the first tool output says what failed but not why, so the agent goes round again and answers only when the second lap's evidence explains the bug; presenter-controlled beats let the room follow each lap.

#### Keywords

reveal, steps, interaction, ArrowRight, Backspace, pacing, loop, agent loop, tool call, observation, laps, simulation

#### Captions

- People picture an agent as one question and one answer. Is that what's happening here?
- Not quite. It loops: it picks a tool, runs it, reads what comes back, then decides whether to go again.
- The first lap finds what failed. Isn't that the answer?
- That's the trap: it says what failed, not why. The second lap's evidence lets it stop, and the evidence sets the count, not a script.
- Can I walk through it at my own pace?
- Yes, every press is one beat, so you can hold on a lap, or step back when someone missed it.

#### Reading

[
  {"type":"text","text":"In this simulated run, a user asks why a test failed. On the first lap the agent runs the tests and learns that 3 items were expected but 2 came back: what failed, not why. It goes round the loop again, reads the code, finds that items.slice(0, -1) drops the last item, and only then leaves the loop with an answer. Each beat is one press of the right arrow; the left arrow retraces it. Nothing was executed against a live system."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: rhythm
techniques: custom:loop-ring, illustration
composition: juxtaposed
animation: progressive-reveal, custom:lap-marker
devices: direct-labels, annotation, highlight

#### Rank

total: 95.5
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 8a1ff9199e79
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Scenario console': dim earlier transcript lines as each lap lands to keep about four new things per step; title "The first lap finds a symptom; the second finds the cause"

### See inside a multi-agent run {#feature-uas-explorer}

#### Notes

illustrative

#### Summary

A synthetic Unified Agent Session recording of five agents, replayed in a worker, explored through one shared clock: a branch graph shows main fanning out and the researcher delegating again; a parent-and-child context comparison shows compaction and a reset; the largest MCP response stands out in characters; cumulative cost points at the most expensive inference call; and a security strip marks each intervention.

#### Keywords

UAS, unified agent session, explorer, replay, worker, subagents, delegation, branch graph, context window, compaction, MCP, payload, cost, AIC, security, firewall, safe outputs, story, return to story

#### Captions

- An agent run is mostly invisible. What actually happened inside this one?
- Five agents. Main fanned out to three subagents, and the researcher delegated once more.
- Did they all carry the same context?
- No. Main compacted and then reset; the researcher stayed small. Here they are side by side.
- Then one web search returned a huge response, measured in characters, not tokens.
- And the money? Cost piles up in main, and the star marks the single most expensive call.
- Finally, where the controls stepped in: a blocked host, a guarded write, a model policy and a failed safe output.

#### Reading

[
  {"type":"text","text":"This slide replays a synthetic Unified Agent Session recording, labelled as such, of five agents: main delegates to a researcher, a reviewer and a release writer, and the researcher delegates to a fetcher. Each press moves the same explorer to another perspective without reloading the recording: the branch graph of delegation; the context pressure of main beside the researcher, including a compaction and a reset; the largest MCP response, measured in characters before redaction; the cumulative cost and the most expensive inference call; and the security interventions, including a blocked host and a failed safe output. The audience can click, filter and switch views at any time, then return to the presenter's story. Nothing was executed against a live system."}
]

#### Visualization

slide-type: data
analytical-intent: hierarchy, part-to-whole, temporal
narrative-pattern: overview-to-detail, journey
techniques: custom:branch-graph, line-chart, treemap, custom:intervention-strip
composition: dashboard
animation: playhead, semantic-zoom, staged-transition
devices: highlight, annotation, direct-labels, evidence-drill

### One slow run stands out {#feature-data-story}

#### Notes

illustrative

#### Summary

A stepped synthetic chart compares eight run durations with an illustrative guide, median and outlier.

#### Keywords

chart, bars, data story, median, threshold, outlier, illustration, synthetic

#### Captions

- Can a handful of numbers really point at an outlier?
- They can. In this synthetic example, the slowest run takes fourteen minutes, six above the fictional guide.

#### Reading

deck

#### Rank

total: 83.3
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: d06d6bee8db1
rubric: 1
ranked: 2026-12-08
fix: data-stories.md §8 'Threshold story' (values → labelled guide → outlier flagged with shape and label), add the missing #### Visualization field and a caption per step; title "Run 8 takes 14 minutes, six past the guide"

### Same runs, three drawings {#feature-visual-concepts}

#### Notes

illustrative

#### Summary

One synthetic dataset morphs through three visualization concepts, a bar chart, a strip plot and a unit chart, each answering a different question, and the slide's recorded Visualization field.

#### Keywords

visualization, encoding, bar chart, strip plot, unit chart, morph, analytical intent, comparison, distribution, part-to-whole, visual-language, synthetic

#### Captions

- Same eight runs, three different drawings. Why not just pick one chart?
- Because each answers a different question: bars compare runs, a strip shows the gap, units show the cost.
- So the question comes first, and the drawing follows.
- Exactly. Pick the drawing that answers what you're asking.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison, distribution, part-to-whole
narrative-pattern: transformation
techniques: bar-chart, strip-plot, unit-chart
composition: sequential
animation: morph
devices: annotation, direct-labels, reference-line
continuity: redraws the eight runs of #feature-data-story to compare encodings

#### Rank

total: 86.4
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 0ce6a5c68c51
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Drillable unit chart by question' with visual-language.md morph: put each question in the heading at its step and drop the printed field at the last step; title "One slow run costs a quarter of all run time"

### Agents join the crew; nobody leaves {#feature-crew}

#### Notes

illustrative

#### Summary

Agents join a project's crew without replacing its people: an illustrative aw.crew fills in a maintainer, a community contributor and three agents the maintainer directs, and work rings show code, docs and reviews each keep a person beside an agent.

#### Keywords

crew, teams, aw.crew, people, mascots, maintainers, community, contributors, agents, engines, host, legend, rings, bubbles, steps

#### Captions

- Who actually builds a project like this?
- It starts with one maintainer, then the community joins in.
- And when three agents arrive, does somebody have to step out to make room?
- Nobody does. A maintainer directs them, and the rings show that every kind of work still has a person on it.

#### Visualization

slide-type: diagram
analytical-intent: hierarchy
narrative-pattern: accumulation
techniques: custom:crew-clusters, illustration
composition: single
animation: progressive-reveal, ambient
devices: pictograms, direct-labels, annotation, highlight
continuity: the maintainer who decides in #feature-sound-and-skins now directs the agents inside her crew

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: 22072d656ee5
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Stepped timeline and crew clusters': make the work rings the Peak step, pairing each ring with one person and one agent by position; title "Every kind of work keeps a person beside an agent"

### A community wall: 449 people, one grid {#feature-community}

#### Summary

The contributor wall that open-source READMEs carry, drawn by aw.crew with layout community: github/gh-aw's Community Contributions list, 449 people whose community-labelled issues were closed (README snapshot 11 Dec 2026), split into the 197 who came back for a second resolved issue and the 252 with one. Avatars keep a 40 pixel minimum and overlap rather than shrink, and their images load only when the slide first shows.

#### Keywords

community, contributors, readme, contributor wall, avatars, aw.crew, layout community, gh-aw, overlap, minimum size, lazy loading, people mode, teams

#### Captions

- Open-source READMEs end with a wall of faces: everyone who helped.
- Here is github/gh-aw's: 449 people whose issues were resolved, and 197 of them came back for another.
- When the wall fills up, the avatars do not shrink past forty pixels; they overlap instead.

#### Reading

[
  {"type":"table","caption":"github/gh-aw README Community Contributions, snapshot 11 Dec 2026 (README at 59de3eaf): community members by resolved community issues","columns":["Group","People"],"rows":[["Came back (2 or more resolved issues)",197],["First resolved issue",252],["Total",449]]},
  {"type":"text","text":"Each person is one round avatar, highest count first. Avatars keep a 40 pixel minimum and overlap when the wall is full. Faces follow the deck's people mode: mascots by default, GitHub avatars only when the layout sets people: github."}
]

#### Visualization

slide-type: data
analytical-intent: part-to-whole
narrative-pattern: reveal
techniques: unit-chart
composition: single
animation: ambient
devices: pictograms, direct-labels
continuity: the community that joins the crew in #feature-crew, counted one face at a time

### A person writes the agent's limits first {#feature-tooltips}

#### Notes

illustrative

#### Summary

Before an agent runs, a person has already written its limits: an illustrative flow fills one real gh-aw workflow file with the lines that name its engine, keep it read-only and send every write through safe outputs, so its work leaves only as a pull request a maintainer outside the file receives. Every node is a tooltip or evidence button that opens the explanation or verbatim lines behind it.

#### Keywords

tooltip, explain, click, node, halo, show evidence, aw.agent, aw.box, developer, coding agent, pull request, maintainer, workflow file, permissions, read only, safe outputs, engine, limits

#### Captions

- Who sets an agent's limits: the agent itself, or the person who writes its workflow?
- The person. Before it runs, one file already names the agent and lets it read the repository, but not change it.
- So how does its work get out?
- Through a single door: the agent holds no write token, and only the outputs the file lists, here a pull request, get out.
- And I have to take that on trust?
- You don't. Click any node and read the line that bounds it.

#### Reading

[
  {"type":"text","text":"An illustrative flow built around a real gh-aw workflow file, daily-doc-updater.md. A developer writes the file. Lines 41 and 42 name the agent's engine, Codex. Lines 8 and 9 give it read-only permissions on the repository's contents. Lines 23 and 24 list its safe output, create-pull-request: the agent holds no write token, so every write goes through safe outputs, and its work leaves the file as a pull request. That pull request reaches a maintainer, outside the file, who owns the repository. The developer and maintainer open a short explanation of their role; the agent, the lock and the pull request open the verbatim workflow lines behind them."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow, hierarchy
narrative-pattern: accumulation, journey
techniques: flow-diagram, code-listing, custom:file-boundary
composition: single
animation: progressive-reveal
devices: evidence-drill, annotation, highlight, direct-labels
continuity: the person who decides in #feature-sound-and-skins now writes the agent's limits before it runs

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 11bac01781d3
rubric: 1
ranked: 2026-12-08
why: Clear 4-step arc (empty file → engine → read-only → safe-outputs PR as Peak → maintainer), backed by real pinned workflow lines. But the boundary never visibly stops anything, so the limit is asserted, not shown. At the last step nothing is dimmed and green covers the labels, wires, file edge and note. Its 'a person decides' theme and boundary look echo #feature-sound-and-skins and #feature-stage.
fix: slide-patterns.md 'Boundary map with travelling packets' + 'Code ↔ consequence split' (visual-language.md highlight): at the Peak, bounce a direct-push packet off the file edge while the PR passes the single door, and dim the earlier line chips; title "The agent can't push; its only way out is a pull request"

### Your repo is a city {#feature-city}

#### Notes

illustrative

#### Summary

A synthetic repository drawn as an isometric WebGL city by the pinned Repotown release: issues are zoned plots, features buildings whose floors are their pull requests, Actions runs factories, agentic workflows agent factories, and the default branch the central plaza, each marked with its GitHub Octicon and state colour while Mona and Ducky walk between the lots they work on. Each step advances one story: Ducky files an issue, a Copilot agent factory opens a draft floor, CI fails and a Claude agent factory investigates, then Mona approves and merges and the issue closes.

#### Keywords

city, isometric, sim city, repository state, issues, features, pull requests, actions, runs, agentic workflows, octicons, mascots, webgl, game, repotown.js

#### Captions

- What if your repository were a city?
- Then issues are zoned plots, features are buildings with pull requests as floors, and agents work in agent factories.
- So what happens when a contributor files a bug?
- A plot is zoned, a Copilot agent factory picks it up, and a draft floor goes up. When the checks fail, a Claude agent factory investigates.
- And once the maintainer approves and merges, the floor is occupied and the issue closes.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: flow, part-to-whole
narrative-pattern: journey
techniques: custom:isometric-city, unit-chart
composition: single
animation: staged-transition, ambient
devices: pictograms, highlight, annotation
continuity: the limits a person writes in #feature-tooltips become one agent factory in a city where every agent works beside Mona and Ducky

### Choose the model that matches the process {#feature-simulators}

#### Summary

An overview of the simulator engines available in Cracktro: discrete-event pipelines, agent populations, system dynamics, Monte Carlo trials and one-dimensional fields, plus replayed UAS recordings. Each card points to a worked secondary slide that uses the engine's own typed state.

#### Keywords

simulation, simulator, micro-simulator, worker, pipeline, agents, system dynamics, Monte Carlo, PDE, UAS replay, engine catalog

#### Captions

- If I want to show a process, do I have to choose a domain-specific implementation?
- No. Start with the model shape: whole jobs in stages, competing populations, stocks and flows, repeated trials or fields changing along a line.
- What runs the examples?
- A dedicated Web Worker owns the model and clock. The slide renders snapshots and keeps the controls, so the engine stays out of the drawing code.

#### Reading

deck

#### Visualization

slide-type: guide
analytical-intent: comparison
narrative-pattern: overview-to-detail
techniques: custom:engine-catalog
composition: single
animation: progressive-reveal
devices: direct-labels
continuity: press Down for pipeline, agent population, dynamics, Monte Carlo, PDE and UAS replay worked examples

### More agents move the bottleneck {#feature-simulation}

#### Notes

illustrative

#### Summary

A discrete-event pipeline runs in a Web Worker. At the illustrative defaults, three jobs arrive per hour, each agent prepares 1.25 per hour, and one human reviewer clears up to 2.5 per hour. Compare one, two and four agents: the preparation line drains with four, but the review line grows. The chart counts whole jobs waiting, not jobs in progress. Adjust team size, arrivals or preparation rate, or press Add work to inject ten jobs.

#### Keywords

simulation, simulator, micro-simulator, worker, queue, backlog, agents, discrete-event, rpc, live, model, sim.js

#### Captions

- One agent, and issues arrive faster than they get fixed. When does this line stop climbing?
- At these illustrative rates, never. A second agent looks like progress, but the line still grows, just slower.
- So how many agents does it take?
- Three just clears it: together they fix 3.75 an hour against three arriving. Four give it more room, and the backlog drains, live, in a worker.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: temporal, flow
narrative-pattern: transformation
techniques: line-chart, big-number, custom:live-simulation
composition: juxtaposed
animation: progressive-reveal, custom:live-simulation
devices: direct-labels, annotation
continuity: the agents who join the crew in #feature-crew can drain the preparation backlog, but human review still limits merges

### An agentic software factory {#workflow}

#### Notes

illustrative

#### Summary

Two agents implement changes. Each change forks into tests and lint, then waits for both before review. A reviewer can send it back twice. Advance 20 events at a time and compare rework with shipped changes.

#### Keywords

simulation, workflow graph, parallel CI, fork, join, retries, backpressure, throughput

#### Captions

- The linter finished. Can the reviewer start?
- Not until the tests finish too. And if review sends the change back, both checks run again.
- So a busy factory might not be shipping much?
- Exactly. Advance the model and compare rework loops with shipped changes.

#### Reading

[{"type":"text","text":"Implementation splits into two parallel checks. The last check to finish releases the change to review. In this example review sends a change back with 30% probability. After two retries a further rejection ends the job. Extra work can keep workers busy without increasing throughput."}]

#### Visualization

slide-type: data
analytical-intent: flow, temporal
narrative-pattern: accumulation
techniques: table, custom:live-simulation
composition: single
animation: custom:manual-advance
devices: direct-labels
continuity: the two queues in #feature-simulation become a graph with parallel checks and rework

### Who gets a CI runner? {#agents}

#### Notes

illustrative

#### Summary

Eight developers and eight coding agents compete for three or eight runners. Compare both populations at the same tick to see how many checks finish and who is still waiting.

#### Keywords

simulation, agent-based, population, resources, contention, developers, CI runners

#### Captions

- Both groups are the same size. Do they get the same number of checks?
- Not necessarily. The coding agents submit more often, but everyone competes for the same runners.
- What changes when we add runners?
- Compare completed checks on both sides. Then look at who still has to wait.

#### Reading

[{"type":"text","text":"A developer writing a change has a 40% chance of submitting this tick. A coding agent has an 80% chance. Waiting individuals claim runners in a shuffled order. Each check uses one runner for one tick. The two scenarios change only the number of runners, from three to eight."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: table, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: zoom in on the people and agents competing for the checks in #workflow

### When does maintenance pay off? {#dynamics}

#### Notes

illustrative

#### Summary

Two teams start with the same technical debt. One spends everything on features and the other reserves a quarter of its time for maintenance. Compare delivery after five weeks and again at week 25.

#### Keywords

simulation, system dynamics, stocks, flows, feedback, delay, debt, maintenance, productivity

#### Captions

- Why would a team give up a quarter of its feature time?
- Shipping adds debt. A week later, that debt starts slowing the team down.
- So when does maintenance catch up?
- Advance five weeks at a time. Watch productivity change first, then compare the total points delivered.

#### Reading

[{"type":"text","text":"The model tracks two stocks: accumulated debt and delivered points. Maintenance takes time away from features but pays down debt. Productivity responds to debt with a one-week delay. Under these illustrative rates the maintenance team delivers less initially but more by week 25. This is not a staffing recommendation."}]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: transformation
techniques: table, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: instead of counting individual checks as in #agents, follow how each team's backlog changes its future output

### When will the project ship? {#experiments}

#### Notes

illustrative

#### Summary

Sample implementation and review durations for an April 1 start. Compare the usual review process with one that takes half as long. Each advance adds 10,000 paired trials.

#### Keywords

simulation, Monte Carlo, experiments, uncertainty, project dates, paired trials, percentile

#### Captions

- Can we promise the average finish date?
- The average hides the late finishes. Look at the date by which nine out of ten simulated projects finish instead.
- How do we know the faster group didn't just get easier projects?
- We pair the trials. Each pair shares the same implementation time, and only review gets faster.

#### Reading

[{"type":"text","text":"Each project starts on April 1. Implementation ranges from four to fifteen days, with eight most likely. Review ranges from one to eight days, with three most likely. Halving review time leaves implementation unchanged. The P90 date rounds the estimated 90th percentile up to midnight; it is not a guarantee."}]

#### Visualization

slide-type: data
analytical-intent: distribution, comparison
narrative-pattern: contrast
techniques: table, custom:live-simulation
composition: single
animation: custom:manual-advance
devices: direct-labels
continuity: move from the two time paths in #dynamics to many possible finish dates for the same project

### How does a pulse spread? {#pde1d}

#### Notes

illustrative

#### Summary

Two one-dimensional field simulations start from the same pulse. One only diffuses; the other also advects to the right. Compare the peak, integral and location of the highest cell as the field evolves.

#### Keywords

simulation, PDE, partial differential equation, diffusion, advection, field, conservation, fixed-step

#### Captions

- These two lines start with the same pulse. What should diffusion do?
- It lowers the peak and spreads the area across neighbouring cells.
- And when advection joins it?
- The whole profile shifts toward the right while diffusion still smooths the peak.

#### Reading

[{"type":"text","text":"The PDE model evolves a field along one-dimensional cells. The diffusion-only example has closed boundaries and a diffusion coefficient of 0.02. The paired example adds rightward advection at 0.35. Both preserve the illustrative field integral; the slide compares peak height and peak location rather than claiming a real physical material."}]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: transformation
techniques: line-chart, big-number, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: move from discrete populations and sampled trials to a continuous field on one line

### One review workflow, five questions {#feature-statistics}

#### Notes

illustrative

#### Summary

Would you cut extra reviews? Compare the observed merge gap with the effect of replaying each fictional pull request both ways. Survey responses, a bootstrap interval, sequential CI checks and held-out predictions show four other questions the same team can ask.

#### Keywords

statistics, simulation, population, sampling, inference, Bayes, regression, causal modeling, pull requests, code review

#### Captions

- If a pull request takes longer when it gets extra review, should we cut back on reviews?
- First, ask which changes get that extra attention. The trickiest ones might take longer anyway.
- So predicting a delay and explaining it are different jobs?
- Exactly. Regression can predict a delay. A causal model lets you try both review policies on the same simulated changes, under assumptions you choose.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: overview-to-detail
techniques: bar-chart, dot-plot, interval-plot, scatter-plot, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: move from choosing a process model in #feature-simulators to choosing a statistical question about a review workflow

### Draw thousands of nodes, live {#feature-graph}

#### Summary

The real dependency graph of github/gh-aw's Go code, 1,937 files and 11,120 call dependencies extracted with gopls (lsp.md), laid out ahead of time by the vendored MSAGL engine and drawn by Cracktro's own WebGL viewer; each step follows one gh aw compile through the same graph along real call edges: from the CLI's main.go down the 711-file cli package to compileWorkflowFile, into pkg/parser to validate the frontmatter, through CompileWorkflowData in the 839-file workflow package to buildJobs, out to one builder per job, and finally to the .lock.yml that compiler.go writes and compile_validation.go checks.

#### Keywords

graph, network, msagl, layout, webgl, svg, worker, precomputed, dependencies, massive, graph.js

#### Captions

- This is gh-aw's Go code: nearly two thousand files and eleven thousand dependencies between them. Laid out ahead of time, and drawn live.
- Now run gh aw compile. Main hands off to the compile orchestrator, which walks every Markdown workflow.
- First it parses: the frontmatter is read and validated against the workflow schema.
- Then it compiles: the workflow package generates the Actions YAML and assembles its jobs.
- One builder per job: the role check, activation, the agent itself and the safe outputs.
- Finally the lock file is written, read back and checked, action pins and all.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: flow, hierarchy
narrative-pattern: overview-to-detail
techniques: network-graph
composition: single
animation: semantic-zoom, staged-transition
devices: highlight, annotation
continuity: the queue in #feature-simulation showed one system over time; this graph shows how the files of one real codebase, gh-aw, depend on each other

### Or a small flow, laid out ahead of time {#feature-graph-flow}

#### Notes

illustrative

#### Summary

A synthetic release pipeline of 37 steps and 57 dependencies in four stages, laid out left to right by the vendored MSAGL layered layout at design time (graph/diagram.mjs) and baked into the slide as static SVG in the deck's own box style, with no graph.js at run time. The pipeline builds stage by stage, triggers first, then build, test and ship; then each step refocuses the whole flow, first on the 11 test checks, then on the publish gate that waits on 14 checks, then on one push followed through that gate to production.

#### Keywords

graph, flow, pipeline, msagl, layered, svg, small graph, design-time layout, static svg, diagram.mjs

#### Captions

- Not every graph is massive. Thirty-seven pipeline steps, laid out left to right and drawn as crisp SVG.
- The test stage: eleven checks run side by side once the build is done.
- Publish waits on fourteen checks, and any one of them can stop a release.
- One push, followed through the publish gate, staging and a canary, all the way to production.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: flow, hierarchy
narrative-pattern: overview-to-detail
techniques: network-graph
composition: single
animation: semantic-zoom, staged-transition
devices: highlight, annotation
continuity: #feature-graph drew thousands of packages with WebGL; the same tools draw a few dozen pipeline steps as SVG boxes in the deck's own style

### MSAGL bundles it, Cracktro draws it {#feature-diagram}

#### Summary

Six repositories, three agents and one review gate, laid out once at authoring time by the vendored MSAGL engine with bundled edge routing: people's pull requests share metro-style trunks that thread between the agents, agent pull requests join them at the gate, and the gate merges or sends back. MSAGL supplied only positions and routes; the slide draws its own cards, connectors, chips and pulses.

#### Keywords

diagram, flowchart, static layout, precomputed, msagl, edge bundling, bundled routing, authoring time, diagram.mjs, emit layout, offset-path, draw-on, no graph.js

#### Captions

- Six repositories. This layout was computed once, when the deck was written.
- Each repository hands work to a coding, a security or a docs agent.
- Every pull request heads for one review gate. People's pull requests share trunks that thread between the agents.
- The gate merges them, or sends them back. The slide drew every card and arrow; no layout engine runs here.

#### Reading

deck

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: accumulation
techniques: custom:edge-bundling, flow-diagram
composition: single
animation: progressive-reveal
devices: highlight, direct-labels
continuity: #feature-graph above draws thousands of nodes live; this example bakes a small graph's bundled layout into the slide

### Code that moves with the story {#feature-kinetic}

#### Notes

illustrative

#### Summary

A gh-aw workflow written in Markdown types itself in, then compiles into its lock file in a second panel. Each press links one block to the job it becomes: the prompt to a read-only agent job, and safe outputs to a separate job, the only one allowed to write. The scene is data for engine/kinetic.js, which animates typing, splits, focus, connectors and notes between beats.

#### Keywords

kinetic, code storytelling, code animation, line reveal, typing, focus, connectors, compile, lock file, safe outputs, kinetic.js

#### Captions

- Why show the Markdown and the compiled workflow side by side?
- So you can see where the prompt lands. It becomes a read-only agent job.
- If the agent can't write, what happens when it proposes a change?
- Safe outputs handle that in a separate job. Only that job gets write access.

#### Reading

deck

#### Visualization

slide-type: code
analytical-intent: flow
narrative-pattern: transformation
techniques: code-listing
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation
continuity: #feature-diagram drew a flow as boxes; this slide draws the same kind of connectors between lines of code

### A burst overflows one queue {#feature-shaders}

#### Notes

illustrative

#### Summary

Nine manual triggers hit factories that run one job at a time and queue at most three. Sent to one factory, three runs are accepted and six are refused; split across three factories, all nine are accepted and both lanes drain in 12 hours, raising throughput from 6 to 18 runs a day. A WebGL fragment shader loaded through engine/shaders.js paints running, queued and refused tiles, while SVG glyphs and lane labels carry the same states without WebGL.

#### Keywords

shader, WebGL, GLSL, fragment shader, shaders.js, factory burst, queue, refused runs, throughput, workflow_dispatch, fallback, reduced motion

#### Captions

- What happens if I fire nine runs at one factory at once?
- It takes three into its queue and refuses the other six. Those runs are dropped, not delayed.
- And if the same nine are split across three factories?
- All nine get in, and they drain in the same twelve hours. A shader paints the motion, but the tiles and labels tell the story without it.

#### Reading

[
  {"type":"text","text":"In this illustrative model, each factory runs one job at a time and queues at most three. Nine manual triggers sent to one factory: three are accepted and finish in 12 hours, six are refused. The same nine split across three factories: all are accepted and finish in the same 12 hours, so throughput rises from 6 to 18 runs a day. A WebGL shader animates the board; the tiles' glyphs and labels show every state without it."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: contrast
techniques: custom:dispatch-board, custom:fragment-shader
composition: juxtaposed
animation: progressive-reveal, custom:shader-motion
devices: direct-labels, highlight
continuity: #feature-simulation moved a bottleneck between stages; this board shows what a bounded queue does to a burst of triggers

### Prompt it, ship the folder {#build-with-the-skill}

#### Summary

Band header (Build with the skill): reveal the authoring process in three chapters: ask for a story, refine what the audience sees, and ship the same folder you preview.

#### Keywords

authoring, agent skill, editing, workflow

#### Captions

- Up next, the Build with the skill section. Do I need to specify every slide before asking the agent to start?
- Start with what the audience should learn. Once the story takes shape, you can refine the proof, narration and look without starting again.
- Is publishing a separate rebuild?
- No. Open the preview, check what your audience will see, then publish that same deck folder.

#### Reading

[{"type":"text","text":"The highlighted band in the map follows the work from prompting, shaping a data story and editing slides, through evidence, voice, theme and sound, to previewing, publishing and checking the release."}]

#### Visualization

slide-type: guide
techniques: custom:band-map, custom:action-tiles
composition: custom:agenda-divider
animation: custom:chapter-reveal

### One prompt loads only the guides it needs {#prompt-the-skill}

#### Summary

The /cracktro skill keeps its SKILL.md core always loaded and lets each prompt pull only the guides its task needs; name the skill, the outcome and the slide id.

#### Keywords

/cracktro, slash command, prompt, SKILL.md, router, reference guides, on demand, lazy loading, brand.md, theme.md, a11y.md, speaker-notes.md, slide id

#### Captions

- So what should you actually say to the agent?
- Less than you'd think. Its core rules ride along on every task; the rest of the skill stays on disk until a prompt asks for it.
- So asking for a skin loads different guides than asking about notes?
- Right: the colour guides load, then swap out for one notes guide. That swap is the whole trick.
- Then my prompt just needs the skill, the outcome and the slide id?
- That's it. The core does the routing.

#### Reading

[
  {"type": "text", "text": "The /cracktro skill's core file, SKILL.md, is always loaded. Its reference-file table and rules route each task to the guides it needs; the other guides stay on disk. A prompt such as \"Use /cracktro to add a high-contrast skin for a bright projector\" matches colour, contrast, skins and themes, so brand.md, theme.md and a11y.md load. \"Use /cracktro to tighten the speaker notes on #kiosk-captions-and-voice\" swaps them for speaker-notes.md alone. A good prompt names the skill, the outcome and the slide id."},
  {"type": "table", "caption": "Two example prompts and the guides they load", "columns": ["Prompt", "Guides loaded besides SKILL.md"], "rows": [["Use /cracktro to add a high-contrast skin for a bright projector", "brand.md, theme.md, a11y.md"], ["Use /cracktro to tighten the speaker notes on #kiosk-captions-and-voice", "speaker-notes.md"]]}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast, journey
techniques: flow-diagram
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 84.2
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 2
fingerprint: 8c7905c4b25e
rubric: 1
ranked: 2026-12-08
fix: visual-language.md direct-labels + highlight: mute the 14 unloaded guide names to a count so only the swapping LOADED pair carries colour; title "Each prompt swaps in only the guide it names"

### A chart request gets a topic; a question gets a thesis {#prompt-a-data-story}

#### Notes

illustrative

#### Summary

Two prompts race through the same stations: a chart request skips evidence and thesis and ends on a chart titled with its topic, while a question makes the /cracktro skill mine evidence first, drop what answers nothing, write the thesis, and only then draw a chart titled with that finding.

#### Keywords

data story, storytelling, data mining, prompt, /cracktro, storytelling.md, question, evidence, thesis, topic title, action title, strike-out, slope chart, illustrative

#### Captions

- What happens if I just ask the agent for a chart?
- You get one fast, but its title can only say what the data is about.
- And if I ask a question about the workflow instead?
- The agent goes digging for what could answer it. Your question is the filter: stars look impressive, but say nothing about reply speed, so they never reach the slide.
- So the claim comes before the chart?
- Exactly. The claim is written first, and the drawing's job is to prove it. Same agent, same skill; the question made the difference.

#### Reading

[
  {"type": "text", "text": "Illustrative example with synthetic numbers. Two prompts about the same repository race through the storytelling.md stations: mine evidence (stage 2), write the thesis (stage 3) and draw (stage 6). \"Use /cracktro to add a bar chart of our run times\" goes straight to drawing: no evidence is mined and no thesis is written, so the bar chart can only be titled with its topic, \"Run times\". \"Use /cracktro to tell the story of our triage workflow: did it reply faster?\" stops at every station. The question selects candidates: time to first reply answers it and replies posted explains it, so both are kept; repo stars answer nothing and are struck out. From the two kept facts the agent writes the thesis \"New issues hear back sooner\" before drawing, then picks a slope chart of median first reply, 9 hours before and 3 hours after, titled with that thesis. Name the workflow and the question, not the chart type."},
  {"type": "table", "caption": "What each prompt gives the pipeline (illustrative)", "columns": ["Prompt", "Evidence mined", "Thesis", "Drawing"], "rows": [["Add a bar chart of our run times", "none", "none", "bar chart titled Run times (topic)"], ["Tell the story of our triage workflow: did it reply faster?", "time to first reply, replies posted kept; repo stars dropped", "New issues hear back sooner", "slope chart, 9 h to 3 h, titled with the thesis"]]}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast, journey
analytical-intent: comparison
techniques: custom:prompt-race, slope-chart, bar-chart
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 544cb2d1225a
rubric: 1
ranked: 2026-12-08
why: The two lanes chart different data (run times vs reply time), so the topic-vs-thesis contrast is confounded, and the 'race' never moves: the chart lane sits complete from step 0 while ~159 mostly mono annotation words crowd the final frame.
fix: slide-patterns.md Side-by-side race / strike-out with visual-language.md highlight: make both prompts ask about reply time ("add a bar chart of our reply times") so only the question differs, let the chart lane land first as the race's opening beat, and mute the per-row mono glosses; title "Same data, two prompts: only the question earns a thesis"

### Every slide is two halves, changed together {#anatomy-of-a-slide}

#### Summary

Every slide is one deck/<id>.js file that draws it and one section in slides.md that search, captions and voice read; reword both in one commit and keep the id so links still land.

#### Keywords

slide object, slide file, stable id, share link, rename, heading, group, notes, keywords, captions, slide list

#### Captions

- So when the agent edits a slide, what does it actually touch?
- Two halves: code that draws what you see, and words that search, captions and the voice read back.
- And when the title changes?
- Both halves move in one commit and the id stays put, so old links still land. That's how this slide lost its old name.

#### Reading

[
  {"type": "text", "text": "Every slide has two halves that share one id. The deck/anatomy-of-a-slide.js file draws it: its build returns the slide object, where group picks its band, el renders the stage, notes feed the speaker notes (N) and onNext walks its steps. The slides.md section describes it: its Heading matches the rendered heading, Summary and Keywords feed search (/), and Captions feed closed captions (C) and the voice (V). This slide was renamed from \"Anatomy of a slide\": both halves changed in one commit and the id stayed, so #anatomy-of-a-slide still opens it."},
  {"type": "code", "text": "return {\n  id: \"anatomy-of-a-slide\",\n  group: \"build\",\n  notes: \"What: … Why: … When: …\",\n  el: h(\"section\", …, h(\"h2\", {},\n    \"Every slide is two halves, changed together\")),\n  onNext() {…}, onPrev() {…},\n};"},
  {"type": "code", "text": "### Every slide is two halves, changed together {#anatomy-of-a-slide}\n\n#### Summary\n\nOne sentence: the takeaway.\n\n#### Keywords\n\nslide object, stable id, rename\n\n#### Captions\n\n- What does it touch?"}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: code-listing, illustration
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 87.7
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 3
fingerprint: 4c5f65ac458f
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md before/after archetype with visual-language.md linking lines: trim both code panes to the lines that change and draw one connector per pair; title "Rename a slide in one commit and its links still land"

### The markup names the step; the runtime lights it {#runtime-slide-parts}

#### Summary

The runtime draws a slide's heading, cards and key caps (head, card, keys), and reveal lights every element whose data-lit lists the current step, then calls onStep, so steps need no paint code.

#### Keywords

head, card, keys, kbd, data-lit, cr-reveal-lit, reveal, onStep, step counter, highlight, runtime parts

#### Captions

- How does a line know when to light up?
- It says so: data-lit lists its steps, and the part it builds lists the same ones.
- And the heading, the card, the keys?
- Runtime parts. Every deck gets them, and onStep has been counting the steps the whole time.

#### Reading

[
  {"type": "text", "text": "A code listing sits beside the preview it builds. head draws a kicker, title and lede; card draws a label, title and body; keys draws key caps. All three come from the runtime. Each code line and the preview part it builds share a data-lit list, so each step lights one line and its part together: step 1 the heading, step 2 the card, step 3 the keys. Step 4 lights reveal's onStep, which has updated the step counter on every step."},
  {"type": "code", "text": "part(\"1\", head(\"Kicker\", \"A title\", \"A lede\")),\npart(\"2\", card(\"Label\", \"A card\", body)),\npart(\"3\", keys(\"Shift\", \"→\")),\n// part(s, …) = a div with data-lit = s\nreveal(el, 4, {\n  onStep: s => (count.textContent = `step ${s} of 4`),\n});"}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: code-listing, illustration
composition: juxtaposed
animation: progressive-reveal
devices: highlight, annotation

### Change the row, not the card {#data-driven-augmentation}

#### Notes

illustrative

#### Summary

Keep repeated content in a few checked rows and let one template draw every card: edit a row and only its card redraws; a measured figure is held until it carries a source, window, snapshot and refresh guide.

#### Keywords

data-driven, augmentation, rows, arrays, map, template, generated cards, check, measured figures, provenance, source, snapshot, refresh, illustrative

#### Captions

- Three cards, three keys. When the kiosk text changes, do you edit the card?
- No: fix its row and the card redraws; the other two never move.
- What if a measured number tries to slip in without a source?
- The check holds it back. Give it a source, a window, a snapshot and a refresh guide, and it draws like the rest.
- Does Cracktro use this trick itself?
- It does. Press G: its own key list is drawn from rows the same way.

#### Reading

[
  {"type": "text", "text": "Illustrative example. A rows array in deck.js holds three key rows: G, Slide map, find any slide; K, Kiosk; Ctrl+3, Break timer, count down a break. One line, rows.map(row => card(check(row))), draws a card for each row that passes the check. The Kiosk row's text changes from \"run a loop\" to \"auto-advance; Esc stops\": only card 2 redraws, cards 1 and 3 are untouched. A fourth row adds a measured figure, a median run of 5.5 minutes, with no source; the check holds it and card 4 stays empty, listing what it needs: source, window, snapshot and refresh guide. Once the row gains source gh run list, window 30 days, snapshot Dec 1 and refresh guide refresh/runs.md, card 4 draws with that provenance underneath. The keys are real; the measured row and its provenance are synthetic."},
  {"type": "code", "text": "const rows = [\n  { key: \"G\", title: \"Slide map\", does: \"find any slide\" },\n  { key: \"K\", title: \"Kiosk\", does: \"auto-advance; Esc stops\" },\n  { key: \"Ctrl+3\", title: \"Break timer\", does: \"count down a break\" },\n  { title: \"Median run\", value: \"5.5 min\", measured: true,\n    source: \"gh run list\", window: \"30 days\", snapshot: \"Dec 1\", refresh: \"refresh/runs.md\" },\n];\nrows.map(row => card(check(row)));"}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation, anomaly
techniques: code-listing, illustration
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 79cab326e5cc
rubric: 1
ranked: 2026-12-08
fix: data-stories.md §8 anomaly recipe: make the held-back measured row the single Peak, with the row-edit beat as setup and the redraw dimmed; title "A number without a source never reaches the card"

### Each node carries the lines that prove it {#show-evidence}

#### Summary

Evidence belongs on the flow node it backs: an `aw.agent`, person or `aw.box` takes an `evidence` config that bundles verbatim source lines pinned to a commit, so each claim carries its own proof instead of one corner button for the slide. A click opens the Show evidence panel over a slide that holds still, and Esc returns focus to the same node and step.

#### Keywords

show evidence, evidence, node evidence, flow node, aw.agent, aw.box, source excerpt, pinned permalink, bundle, highlight, hold, Esc, focus, deprecated slide evidence, demo

#### Captions

- Cards can render from data, but how does someone reading alone check the claim behind one?
- Not with a button in the corner; it can't say which of three claims it backs. So the proof rides on the node itself.
- So what happens when I click the agent?
- Four lines from its workflow open over the slide, and the slide waits for you.
- And when I close that panel, where do I end up?
- You're right where you left off, and the link still lands on the same lines next year.

#### Reading

[
  {"type":"text","text":"A vertical flow shows gh-aw's daily-doc-updater workflow: a schedule node claims it runs daily, an agent node claims it can only read, and a pull request node claims it asks for review. First, a single evidence button in the slide corner cannot say which of the three claims it proves. Next, the evidence config moves onto the agent node itself: bundled lines that open with no network, pinned to a full commit SHA and line range. At the peak, the agent's panel shows lines 8 to 11 of the workflow, its read-only permissions, with lines 9 to 11 highlighted, while the flow behind it holds still. Finally, Esc closes the panel and focus returns to the agent at the same step. All three nodes open their own real, pinned excerpt when clicked."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: contrast, journey
techniques: flow-diagram, code-listing, custom:panel-replica
composition: juxtaposed
animation: staged-transition, progressive-reveal, ambient
devices: evidence-drill, highlight, annotation

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 223054a9be71
rubric: 1
ranked: 2026-12-08
fix: Keep the contrast/journey pattern; drop the meta 'The peak:' from captions and let the narration say what the four lines prove; title "Each claim carries the lines that prove it"

### A changed caption mutes its old recording {#how-the-voice-works}

#### Summary

The voice is built from the captions: each recording is stamped with a hash of its caption lines and plays only while that hash still matches, so a changed caption mutes the old take and a local browser voice reads the new words until voice.mjs rebuilds it.

#### Keywords

voice track, voice pipeline, text to speech, caption hash, FNV-1a, stale clip, voice/index.js, voice.mjs check, voice.mjs build, speechSynthesis, browser voice, V key, voice.md

#### Captions

- Last week you recorded the voice. Today you change one caption. Does the recording still say the old words?
- Never. Each clip carries a fingerprint of its words; change one and a browser voice takes over.
- So how do I get the recorded voice back?
- Run voice check. It names the clip to rebuild.

#### Reading

deck

#### Visualization

slide-type: diagram
narrative-pattern: journey, anomaly
techniques: flow-diagram, code-listing
composition: panels
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 1, memorability 3
fingerprint: 63f43c18415f
rubric: 1
ranked: 2026-12-08
why: Captions are printed verbatim on the slide (95% overlap), so the voice recites rather than adds perspective.
fix: visual-language.md highlight + annotation: show only the one changed caption line and its hash diff, and let the captions carry the why; title "Change one word and the old recording falls silent"

### One data entry restyles the whole deck {#design-a-theme}

#### Summary

A skin is one data entry in SKINS; its background, chrome, type and sound keys restyle every band at once with no slide code changed, and T switches skins live.

#### Keywords

skin, theme, T key, palette, contrast, tokens, theme.md, SKINS, projector, dark, type, sound, every band, toast

#### Captions

- A bright conference projector washes out a dark deck. Do I restyle every slide?
- No. You add one entry to SKINS: background, chrome, type and sound, one key each.
- And the big moment?
- Every band flips at once while no slide's code changes. Press T and this deck does it for real.

#### Reading

deck

#### Visualization

slide-type: diagram
narrative-pattern: transformation, accumulation
techniques: illustration, code-listing
composition: juxtaposed
animation: staged-transition, progressive-reveal
devices: highlight, annotation

#### Rank

total: 87.7
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 2, memorability 2
fingerprint: 29a75bbee64e
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md before/after archetype with visual-language.md small multiples: show the band strip flipping as the Peak and collapse the SKINS listing to the four keys; title "One SKINS entry restyles every band, zero slide lines changed"

### Sounds are notes, not audio code {#sound-is-data}

#### Summary

A named sound is a short list of voice events in CracktroDeck.synth's sounds; each step draws one real entry on a pitch-over-time score and plays it, then the runtime's overtones, filter and echo appear in grey.

#### Keywords

sound, synth, CracktroDeck.synth, sounds, voice events, bell, pad, osc, overtones, filter, echo, music, mute, M key, cue window, techno, techno bed, beat

#### Captions

- Do I have to write audio code to give a slide a sound?
- No. A sound is a line of data: a bell on note eighty-four, a pad chord, a sliding oscillator.
- So who makes it sound good?
- The runtime. Everything in grey, the overtones, the filter sweep, the echo, is work you never wrote.

#### Reading

deck

#### Visualization

slide-type: diagram
narrative-pattern: accumulation, reveal
techniques: illustration, code-listing
composition: superposed
animation: progressive-reveal
devices: annotation, highlight, direct-labels

#### Rank

total: 86
scores: thesis 3, arc 3, focus 1, encoding 3, evidence -, voice 2, memorability 3
fingerprint: 973e18ff31b0
rubric: 1
ranked: 2026-12-08
why: Twenty-six numbers (axis ticks, Hz notes, code literals) compete with the pitch-over-time score.
fix: visual-language.md direct-labels with muted context: drop axis ticks and per-entry Hz annotations, keep notes on the score and the grey runtime layer as the only contrast; title "You write three notes; the runtime writes the rest"

### You preview the folder that goes live {#preview-and-publish}

#### Summary

The deck is static files in a folder the layout file names: the scaffold writes it, the deck server previews it at its path under serve with no build, and publishing changes only the origin in front of that same path; rerunning the scaffold recopies the engine and never overwrites the talk.

#### Keywords

.github/cracktro.md, setup.md, scaffold.mjs, serve.mjs, deck, slides, serve, url, static files, no build step, local preview, publishing, docs deploy, Before publishing, canonical URL, Open Graph, engine update, talk files

#### Captions

- Where should a deck live, so the thing you rehearse is the thing people open?
- In a plain folder your docs site already publishes. The skill writes down where, once, so nothing has to guess.
- And the jump from my laptop to the real site?
- Only the address changes. The folder ships as it is, and a later engine update never touches your talk.

#### Reading

[{"type": "text", "text": "One layout file, .github/cracktro.md, names the deck folder (deck) and the folder the deck server serves (serve). scaffold.mjs writes the deck there; serve.mjs previews it with no build step at the deck's path under serve, here /cracktro/. Publishing changes only the origin in front of that path: your docs site's deploy publishes the same folder, and the url key (the published address) fills the canonical and Open Graph links of a new index.html. Follow the layout's Before publishing steps for each change. For an engine update, rerun the scaffold: it recopies runtime.js, pdf.js and fonts/ and never overwrites talk files (index.html, deck.js, deck/, slides.md)."}, {"type": "code", "text": "---\ndeck: docs/public/cracktro\nserve: docs/public\nurl: https://OWNER.github.io/REPO/cracktro/\n---\n\nnode <skill-dir>/serve.mjs\n# preview: http://127.0.0.1:4329/cracktro/\n# live:    https://OWNER.github.io/REPO/cracktro/"}]

#### Visualization

slide-type: diagram
narrative-pattern: journey, transformation
techniques: custom:address-bar, tree-diagram, code-listing
composition: juxtaposed
animation: progressive-reveal, morph
devices: highlight, annotation

#### Rank

total: 86
scores: thesis 3, arc 3, focus 1, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 430f972ed961
rubric: 1
ranked: 2026-12-08
why: By the last step the slide prints its narration as prose (docs deploy, Before publishing checks, engine-update rerun), about 126 words, and adds a second message (engine recopy vs kept talk files) beside the preview-equals-live thesis.
fix: visual-language.md direct-labels on the address-bar morph: replace the right panel's sentences with short labels under the bar (serve root → published base, same folder), and leave Before publishing and the engine update to the captions and Reading; title "Only the origin changes; the folder you previewed ships"

### Every release is tested before it is tagged {#release-workflow}

#### Summary

This repository's release workflow starts from a manual dispatch with a version bump; a read-only test job gates a separate release job, the only one allowed to write, which tags the next version, builds a reproducible runtime bundle, attests its provenance and publishes a GitHub release that installs pin to.

#### Keywords

.github/workflows/release.yml, GitHub Actions, CI/CD, release workflow, workflow_dispatch, bump, patch, minor, major, concurrency, permissions, contents: read, contents: write, id-token, attestations, needs, tests job, release job, test.sh fast, bump-version.mjs, runtime-bundle.mjs, SOURCE_DATE_EPOCH, reproducible build, actions/attest, build provenance, gh release create, generate-notes, SHA256SUMS, cracktro-runtime, pinned actions, commit SHA, release tag

#### Captions

- So how does a new Cracktro version actually ship? Is somebody tagging by hand?
- One button. A maintainer picks patch, minor or major, and the release workflow takes it from there.
- And if the tests are red?
- Then nothing is tagged. The test job runs with a read-only token, and only after it passes does the release job get write rights.
- What does that second job produce?
- The next version tag, a reproducible runtime bundle with its checksums and a signed provenance record, all on a GitHub release you can pin.

#### Reading

[{"type": "text", "text": ".github/workflows/release.yml runs only from workflow_dispatch: a maintainer chooses a bump of patch, minor or major. Its concurrency group, release, queues releases instead of cancelling one in progress. The tests job runs the fast test suite with a read-only token (contents: read). The release job needs tests, so a failing suite stops the run before anything is tagged. Only this job is granted contents, id-token, attestations and artifact-metadata write. It computes the next vMAJOR.MINOR.PATCH tag with bump-version.mjs, builds cracktro-runtime-<tag>.tar.gz and SHA256SUMS reproducibly with SOURCE_DATE_EPOCH set from the last commit, attests the bundle's build provenance with actions/attest, and publishes a GitHub release with generated notes. Every action is pinned to a commit SHA. Consumers pin installs to the tag and verify the asset before using it."}, {"type": "code", "text": "gh workflow run release.yml -f bump=minor\n\ngh release download \"$TAG\" --repo githubnext/cracktro --pattern 'cracktro-runtime-*' --pattern SHA256SUMS\nsha256sum -c SHA256SUMS\ngh attestation verify \"cracktro-runtime-$TAG.tar.gz\" --repo githubnext/cracktro"}]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: flow-diagram, code-listing, custom:linked-highlight
composition: juxtaposed
animation: progressive-reveal
devices: highlight, annotation

### Read, skip or jump {#navigate}

#### Summary

Band header (Navigate): start with Right to follow the talk, then reveal Down for an example detour and G for the map that jumps to a named slide.

#### Keywords

navigation, keys, arrows, shortcuts, movement

#### Captions

- Up next, the Navigate section. Should I keep pressing Right until I find the slide I want?
- Right is for reading in order. Down can take you into an example from its parent slide, without mixing the example into the main talk.
- What if I already know which slide I want?
- Press G. The map lets you jump by name instead of counting slides or retracing steps.

#### Reading

[{"type":"text","text":"The highlighted band explains three ways to get around: read through bands and steps, detour down a column into examples, or use search, the map and links to jump to a named slide."}]

#### Visualization

slide-type: guide
techniques: custom:band-map, custom:action-tiles
composition: custom:agenda-divider
animation: custom:chapter-reveal

### → reads a band, ↓ skips to the next {#bands-lines-and-columns}

#### Summary

The deck is a grid of bands: → reads every slide and wraps into the next band, ↓ skips to the next band's header and ↑ comes back to the same spot, so a few ↓ presses visit every band.

#### Keywords

grid, band, band header, main line, right arrow, down arrow, up arrow, page down, skip a band, skim, column, slide map, structure

#### Captions

- This map looks busy. What am I looking at?
- Every row is a band and every square a slide; the bright one is where we are now.
- So the right arrow just goes to the next square?
- Square by square, wrapping into the next band. The down arrow skips the rest of this band in one press, and up brings you straight back.
- So a few down presses tour the whole talk?
- Exactly: from the top, a handful of down presses visit every band, while the right arrow walks every single slide.

#### Reading

[
  {"type":"text","text":"The stage shows a live map of this deck: one row per band, its themed header first, one square per slide, and small squares for examples hanging below their pattern. The steps trace each arrow from this slide."},
  {"type":"table","caption":"Moving through the grid","columns":["Key","Goes to"],"rows":[["→","The next slide on this band's main line; after the last one, the first press wiggles the dock's next arrow as a warning and the next → goes to the next band's header (← at a band's start works the same way)"],["↓ or PgDn","The next band's header, skipping the rest of this band (inside a column, ↓ walks its examples first; PgDn always jumps)"],["↑ or PgUp","Back up to the same position in the band above"]]},
  {"type":"text","text":"From the first slide, one ↓ per band visits every band, while → walks every slide on the way. Read across, skim down."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:live-slide-map, illustration
composition: single
animation: progressive-reveal
devices: highlight, annotation, perspective

#### Rank

total: 95.5
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: cb31c8b521f5
rubric: 1
ranked: 2026-12-08
why: Focus: map legend plus four key cards (≈100 words) all visible from the first step compete with the live map.
fix: visual-language.md progressive-reveal: hold the key cards back so each arrives with its press, and land the ↓×5 vs →×28 contrast as the Peak (Side-by-side race / strike-out); "Five ↓ presses see every band; → takes 28"

### → asks the slide first; ⌘/Alt never asks {#steps-before-slides}

#### Summary

Every → asks the slide first: it keeps the press while it has a step to show (onNext returns true) and lets the page turn only when it answers false, while Command or Alt with an arrow never asks, so the steps left are skipped.

#### Keywords

in-slide steps, reveal, build, step pips, onNext, onPrev, return true, return false, right arrow, space, enter, backspace, left arrow, command arrow, alt arrow, skip steps

#### Captions

- When I press the right arrow, how does the deck know whether to build the next piece or turn the page?
- It asks the slide first. True means a step just ran and the press is spent; only false lets the page turn.
- And the pips at the bottom?
- They count this slide's own steps the same way, so each press lands one idea.
- What if a demo hangs halfway through a build?
- Hold Command or Alt and the deck never asks. You're on the next slide, and the step you skipped simply never runs.

#### Reading

[
  {"type":"text","text":"The stage films a slide with two steps, press by press, beside the onNext() handler that answers each press: true, true, then false, and only the third press turns the page. Then Command or Alt with the right arrow jumps from step 1 straight to the next slide, and step 2 never runs. This slide has four steps of its own, counted by the pips at the bottom of the screen."},
  {"type":"table","caption":"What each press does","columns":["Keys","What happens"],"rows":[["→, Space or Enter","Runs the slide's next step (onNext returns true); with none left, turns to the next slide (onNext returns false)"],["← or Backspace","Steps back (onPrev); at the first step, turns to the previous slide"],["Tap the slide (touch)","Runs the next step without leaving the slide; with no step left, a tap does nothing, and a swipe turns the page"],["⌘+→ or ⌘+← (macOS), Alt+→ or Alt+← (Windows, Linux)","Changes slide at once, skipping any remaining steps"]]},
  {"type":"text","text":"Use steps for reveals and demos, one new idea per press; the skip keys mean a presenter is never stuck inside one."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:press-filmstrip, code-listing
composition: juxtaposed, superposed
animation: progressive-reveal
devices: highlight, direct-labels, annotation

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 587ff346de41
rubric: 1
ranked: 2026-12-08
why: Focus: the heading carries two claims and the onNext() panel duplicates the filmstrip's true/false labels, so at the last step the room reads both; memorability: the skip arc is clear but expected, with no surprise beyond the 'never called' stamp.
fix: slide-patterns.md Side-by-side race / strike-out: at the Peak, set the three-press → route against the one-press ⌘/Alt jump with the skipped step struck out, and dim the code to one highlighted line per press; "Three presses by the slide's rules, one press around them"

### Hang examples below: the main line stays short {#columns-hold-examples}

#### Summary

Give a pattern slide a key and its worked examples the same under value: they drop into a column below it, so → and kiosk mode step past them and the main line stays short.

#### Keywords

key, under, column, examples, pattern slide, worked example, main line, down arrow, same group, authoring, depth

#### Captions

- Every slide on the main line is a stop the whole room has to make. What about an example only some people need?
- Give the pattern a key and the example the same under value, and it drops into a column below.
- And then the right arrow goes straight past it?
- Exactly. The main line closes up, and the down arrow waits for anyone who wants the detail.

#### Reading

[
  {"type":"text","text":"The stage shows this band's main line, live: the slide before, this pattern slide, its real worked example and the slide after. The steps hang the example below and close the line up."},
  {"type":"table","caption":"Hanging an example below its pattern","columns":["Step","What changes"],"rows":[["Before","The worked example sits on the main line, so → stops on it for everyone"],["key: \"examples\"","The pattern slide names a column"],["under: \"examples\"","The example, in the same group, drops into the column below the pattern"],["The line closes up","→ from the pattern goes straight to the next main-line slide; ↓ opens the column, and the dock's ↓ button shows how many examples wait below"]]},
  {"type":"text","text":"Hang worked cases, variants and deep dives below; keep on the line anything the next slide builds on. An under value with no matching key stops the deck with an error."}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: custom:live-band-strip, illustration
composition: single
animation: morph, progressive-reveal
devices: highlight, direct-labels, annotation

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: b04662f272ed
rubric: 1
ranked: 2026-12-08
why: Memorability: the live strip echoes the grid map and strips of neighbouring slides, so the drop-below moment is less distinct.
fix: slide-patterns.md Transform pipeline with visual-language.md morph: animate the main line visibly shrinking by one stop as the example drops, and trim the hang/keep lists into captions; "One key moves the example off everyone's path"

### Examples are a detour: every arrow rejoins the main line {#column-example}

#### Summary

An example slide is a detour one level below its pattern: ↑ or U climbs back, ← and → rejoin the main line beside the pattern, and kiosk mode never lands here.

#### Keywords

example slide, under, U key, up arrow, main line, detour, kiosk skips examples, column, one level down, optional depth

#### Captions

- We came down here on purpose. Where are we now, and how do we get back to the main line?
- One level below the pattern, in its worked example. Up or U climbs back to the pattern; left or right rejoin the main line on either side of it.
- Will kiosk mode ever land here?
- Never: it rides only the main line. That's why worked cases belong down here.

#### Reading

[
  {"type":"text","text":"The stage shows a live crop of the deck grid: this slide's pattern above it, the main-line slides on either side of the pattern, and this example one level down. The steps draw each way out, then kiosk mode's route."},
  {"type":"table","caption":"Ways out of an example slide","columns":["Key","Goes to"],"rows":[["↑ or U","The pattern this example hangs under"],["→ (after any in-slide steps)","The next main-line slide after the pattern"],["←","The main-line slide before the pattern"],["↓ past the last example","The first press wiggles the dock's column button as a warning; the next ↓ goes to the first slide of the next band"],["Kiosk mode","Never lands here: it rides only the main line"]]},
  {"type":"text","text":"Put worked cases down here. The main line has to make sense without them."}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:live-grid-crop, illustration
composition: single
animation: progressive-reveal
devices: highlight, direct-labels, annotation

#### Rank

total: 80.7
scores: thesis 3, arc 2, focus 2, encoding 3, evidence -, voice 2, memorability 2
fingerprint: beaabaf95378
rubric: 1
ranked: 2026-12-08
why: Arc: the steps list the exits in turn (↑, ←, →, kiosk) without a clear build to a single Peak.
fix: slide-patterns.md Router / hub fan-out: light all exits as one fan-out, then make kiosk skipping the column the Peak and give captions the 'why' instead of reciting arrows; "Kiosk never comes down here, so the main line must stand alone"

### Find any slide by name, never by number {#search-map-and-links}

#### Summary

Search finds a slide by its words and an #id link keeps pointing at it when slides are added, while its number shifts.

#### Keywords

search, slash, Ctrl K, fuzzy search, stable id, share link, S key, anchor, slide number, renumbering

#### Captions

- Someone shares a link to this slide by number, then a slide gets added above it. Where does the link go now?
- To the wrong slide: the number shifts every time the deck grows.
- So how should I find and share a slide?
- By name: press slash to search, and S to share its id. That link still lands here, wherever the slide moves.

#### Reading

[
  {"type":"text","text":"The stage shows this slide in a strip of its real neighbours, each with its current number and stable id, then walks three steps."},
  {"type":"table","caption":"Find, share, then add a slide in front","columns":["Step","What you do","What happens"],"rows":[["Search","Press / or Ctrl+K (⌘+K) and type a few words","Matches headings, slide text and notes; Enter opens this slide"],["Share","Press S","The link carries ?slide=search-map-and-links; the address bar already reads #search-map-and-links"],["Add a slide in front","Insert a new slide before this one","Every later number shifts by one, so an old #N link opens the new slide, while #search-map-and-links still lands here"]]},
  {"type":"text","text":"Search by name, share by id. Without an id, the heading's slug is used, so set an id to keep old links working after a rename."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:live-deck-strip, illustration
composition: panels
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 1, memorability 3
fingerprint: e4aff03b8ef3
rubric: 1
ranked: 2026-12-08
why: Voice: captions mostly recite the slide's printed steps (search with slash, share with S, #24 opens the wrong slide) instead of adding perspective; the simulated insertion also lacks a visible illustrative label.
fix: data-stories.md Predict, then reveal: ask 'where does #24 go after an insert?', reveal the renumbering with a visible SIMULATED INSERT label, and let captions say why ids matter for shared links; "A number link breaks on the next insert; an id link never does"

### Present with or without a host {#present}

#### Summary

Band header (Present): compare three ways to share one deck: let it run at a booth, jump and point live, or give readers a still view to explore at their own pace.

#### Keywords

presenting, booth, live talk, speaker tools

#### Captions

- Up next, the Present section. Does this deck still work if I'm not there?
- At a booth it can advance with captions or voice. In a live room, you can draw or jump and still return to your place.
- And if they're reading on their own later?
- They can switch to still text. The same deck works for a booth, a live room, and someone reading at their own pace.

#### Reading

[{"type":"text","text":"The highlighted band covers unattended kiosk playback, live ink and zoom, the slide map and break timer, and the reading and accessibility settings that let someone follow the deck at their own pace."}]

#### Visualization

slide-type: guide
techniques: custom:band-map, custom:action-tiles
composition: custom:agenda-divider
animation: custom:chapter-reveal

### The screen waits for the last word, not the clock {#kiosk-captions-and-voice}

#### Summary

K runs the deck unattended on a 15-second clock, but with captions on, as kiosk starts, a slide stays until its last caption has rolled, even past the 15-second clock; V waits for the last spoken word, at most 60 seconds more, and P holds the screen while a presenter drives.

#### Keywords

kiosk, K key, booth, lobby screen, auto-advance, kioskInterval, closed captions, CC, C key, caption dwell, voice, V key, text to speech, voice hold, presenter window, P key, share link

#### Captions

- A lobby screen has nobody next to it to press the arrow. So how does it move on?
- Press K and every slide gets a fifteen second clock.
- Wouldn't a clock cut these very captions off before they finish?
- It would, so with captions on, the screen waits for the last line: about thirty-eight seconds here, over twice the clock.
- And with the voice on?
- It waits for the last spoken word too, capped at one minute so a stalled voice never freezes the booth. Press P and the screen holds while you drive.

#### Reading

[{"type":"text","text":"A mock booth monitor sits beside a chart titled Seconds on this slide: one row per key, every bar starting at zero, and a dashed line at the 15-second clock. At first the deck waits in a browser window for the arrow key, forever."},{"type":"table","caption":"How long kiosk mode stays on this slide","columns":["Key","Stay","Why"],"rows":[["K, captions off","15 s","The kioskInterval clock, then the next main-line slide"],["K, captions on (the default)","About 38 s","Its 94 caption words roll at 3.2 words per second, with a pause between turns, then the last row stays 3 s"],["V","Up to 60 s more","Holds until the last spoken word, capped so a stalled voice never freezes the screen"],["P","Held","A linked presenter window drives; no clock runs"]]},{"type":"text","text":"The peak is the captions row overrunning the 15-second line: the screen never cuts a line off. The captions length is approximate because caption bursts vary slightly; the voice row shows the cap, not a measured length."}]

#### Visualization

slide-type: guide
narrative-pattern: contrast
techniques: timeline, illustration
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: reference-line, direct-labels, highlight, annotation

#### Rank

total: 84.8
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 2, voice 3, memorability 3
fingerprint: ca4a83c6f309
rubric: 1
ranked: 2026-12-08
why: Evidence: every number carries a unit, the 15 s reference line and a visible derivation line, so the unlabelled-numbers flag is mostly a false positive, but that line (88 words at 3.2 words/s + 3 s) sums to about 30 s, not the ≈35 s shown, because it omits the 1.2 s start and 0.9 s per turn. Arc/focus: after the captions peak at step 2, the voice and presenter rows keep growing, and the full-width accent 'held' bar at the last step outshines the captions bar that carries the message.
fix: visual-language.md `reference-line` + `annotation` with slide-patterns.md 'Stepped timeline and crew clusters': complete the source line (1.2 s + 88 words ÷ 3.2 + 4 turns × 0.9 s + 3 s ≈ 35 s), keep the accent only on the captions overrun and mute the V/P rows to grey as the Release; title "Captions hold the screen 20 s past the 15 s clock"

### Ink and zoom only borrow the slide {#draw-and-zoom}

#### Summary

Ctrl+2 draws an arrow from the point you press, Ctrl+1 magnifies the slide twice around the pointer with the ink growing too, and Esc leaves the zoom and erases the ink with it, handing the slide back as it was. Ink drawn without zoom stays on its slide until Esc clears it.

#### Keywords

pointing, annotate, ink, draw mode, arrow, box, ink colour, Ctrl 2, zoom, magnify, Ctrl 1, zoom level, Esc, erase, ZoomIt

#### Captions

- Twenty people, one chart, and the question you always get: which bar?
- Ctrl+2, press on the bar, pull out the tail: an arrow does what your hand would from the stage.
- Can the people in the back row actually see that arrow?
- Ctrl+1 brings the room right up to it, and the arrow comes along, twice the size.
- And when I'm done pointing?
- Esc, and like ZoomIt the zoom takes its ink with it. Draw without zooming, though, and the arrow waits on that slide until you clear it.

#### Reading

[{"type":"text","text":"Beside three key rows sits a sample slide with no data: two grey title lines and six grey bars, under the question Which bar? Ctrl+2 enters draw mode: pressing on the tallest bar and dragging out the tail draws a yellow arrow with a white outline, and the draw button in the corner dock lights. Ctrl+drag draws a box instead, and R, G, B, O, Y or P change the ink colour."},{"type":"text","text":"At the peak, Ctrl+1 magnifies the whole slide twice around the pointer, which rests on the bar, and the arrow grows with it; a click holds the view, and + and - or the wheel set the level from 1.25 to 6 times. Then Esc leaves the zoom and, as in ZoomIt, erases the slide's ink with it: the bars are back exactly as they were, and a second Esc leaves draw mode. Ink drawn without zooming stays on its slide as you move away and back, until Esc clears it."}]

#### Visualization

slide-type: guide
narrative-pattern: overview-to-detail
techniques: illustration
composition: juxtaposed
animation: staged-transition, progressive-reveal
devices: direct-labels, highlight, annotation

#### Rank

total: 84.2
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 2
fingerprint: 142574cd6165
rubric: 1
ranked: 2026-12-08
why: Encoding: the thesis ('only borrow the slide') is proven at the Release, but the last frame looks the same as the first, with only an 'Esc the slide as it was' tag, so the unchanged slide depends on memory, not on the picture. The subtitle already spells out the full draw→zoom→Esc sequence, and the rail repeats the stage tags with extra detail (Ctrl+drag, RGB, +/-, second Esc).
fix: slide-patterns.md 'Side-by-side race / strike-out' with visual-language.md `contrast` (before/after): at Esc, slide a faint ghost of the inked, zoomed frame off beside the restored slide so the audience sees nothing remained, cut the rail to key + one verb and drop the spoiler subtitle; title "Ink and zoom vanish on Esc; the slide never changed"

### Jump anywhere; B brings you back {#slide-map-and-timer}

#### Summary

This deck's own slide map plays its Five-minute tour: Enter on any tile jumps off the tour, B returns to the same stop and step, and Ctrl+3 lays a break timer over the deck.

#### Keywords

slide map, G, tours, T, detour, return point, B, X, design a view, D, keyboard manual, break timer, Ctrl 3, countdown, orientation

#### Captions

- Someone asks about a slide twenty minutes back. Do you lose your route to answer?
- Not here: jump straight to it from the map, and the tour quietly keeps your place.
- And getting back?
- One key, B, and you're on the same stop, at the very step you left. When the room needs a break, Ctrl+3 puts a countdown over the deck.

#### Reading

[{"type":"text","text":"A miniature of this deck's slide map shows one row per band, one tile per slide, and outlines this slide. G opens the real map; T picks a tour, and the Five-minute tour lights its five stops in deck order with a route between them, while the tour pill reads 3 of 5."},{"type":"text","text":"Enter on a tile outside the tour jumps to it: the pill turns dashed and reads Back to the tour at 3 of 5. At the peak, B returns to stop 3 at the same step; X instead forgets the way back. Ctrl+3 then lays a ten-minute break timer over the deck, with the arrow keys changing its length. In the map, D designs a custom view with a share link, and the keyboard manual lists every key."}]

#### Visualization

slide-type: diagram
narrative-pattern: journey
techniques: custom:live-slide-map, illustration
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 94.7
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 3
fingerprint: e65eae838cb6
rubric: 1
ranked: 2026-12-08
fix: visual-language.md `journey` on the live map: add a visible 'slide numbers' label to clear the unlabelled-numbers flag and drop the D/manual footer line to tighten focus; title "Detour anywhere; B returns you to the same step"

### Three keys turn any slide into large, still text {#accessibility-reading-and-voice}

#### Summary

The low vision reading view is the deck's low vision friendly mode. Tab, Enter, Enter carries each part of a slide off the stage onto a plain page: the faint title becomes a large heading, the moving figures become a drawing in words, and the thin caption strip becomes a transcript, in high-contrast text that holds still. The reader then picks a Light or Dark palette.

#### Keywords

accessibility, low vision, low vision friendly, reading view, Tab, large text, high contrast, color palette, dark mode, plain text, drawing in words, captions, transcript, kiosk voice, reduced motion

#### Captions

- A projector shows one picture for the whole room. What about someone with low vision?
- The faint title, moving figures and thin caption strip slip away. So press Tab, then Enter: Accessibility settings open with Low vision reading view chosen.
- And one more Enter?
- Every piece moves onto a plain page: the title becomes a heading, figures become words, captions a transcript, and nothing moves.
- Can readers pick colours, or just listen?
- Both: pick Light or Dark and the deck remembers. Kiosk voice reads these captions aloud, and Q stills the stage.

#### Reading

[
  {"type":"text","text":"This is the deck's low vision friendly mode. On the left, a mock-up of a slide on the stage: a faint title, two softly moving figures and a thin caption strip. On the right, the same slide's low vision reading page, its text drawn as placeholder lines. Tab reveals a hidden Accessibility settings button, and Enter opens it with Low vision reading view already focused. On the next Enter, three highlighted boxes lift off the stage and fly across, growing as they go: the title lands on the page's heading, the figure pair on the drawing in words, and the caption strip on the closed captions. The summary fills in between them, under Back to stage and Color palette controls, in large near-black text on white with nothing moving."},
  {"type":"text","text":"In the last step the palette switches from Light to Dark, near-white text on near-black; the deck remembers the choice. Accessibility is also in the slide map header, and a link with ?view=reading opens the page directly. The page's text follows the browser's text size, and Previous slide, Next slide and Jump to slide move through the talk one page at a time. Back on stage, Q, or Disable animations in Accessibility settings, stills every animation. To listen instead, kiosk voice reads the same captions aloud."}
]

#### Visualization

slide-type: guide
narrative-pattern: transformation
techniques: illustration, custom:greeked-text
composition: juxtaposed
animation: morph, progressive-reveal
devices: highlight, annotation, direct-labels

#### Rank

total: 84.2
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 2
fingerprint: a2870ab5d105
rubric: 1
ranked: 2026-12-08
why: Encoding: the stage-to-page mapping lives only in the transient flyers (they fade at the Dark release, so the held frame shows two unlinked greeked panels), and 'large, still text' is never legible: both frames are the same size and the page is placeholder bars, so the low-vision payoff rests on bar thickness and labels. Focus: the peak lands about eight things at once (frame border, arrow, toolbar, four blocks including an unflown summary, three flyers), and Dark appears twice (page dropdown and the key-rail chip). Memorability: the greeked mock-slide-in-a-frame plus key rail is the same vocabulary as #draw-and-zoom and #kiosk-captions-and-voice.
fix: visual-language.md `transformation` with object continuity on slide-patterns.md 'Transform pipeline' (two states side by side, chips naming each part): render the page heading as this slide's real title in large system text (greek only the body) so the payoff is readable, tag the stage's title, figure pair and caption strip with the same chips the page blocks carry and keep those chips lit after the flyers land, let the summary arrive one beat after the three flown blocks, and move the Dark choice onto the page's own dropdown instead of a second rail chip; title "Tab, Enter, Enter lifts any slide into large, still text"

### Your talk replaces this tutorial; the engine stays {#make-it-yours}

#### Summary

This tutorial is scaffolding: delete its slides with their slide list sections and ask the skill for your talk. runtime.js, the skins and themes, and the skill stay, and rerunning the scaffold updates the engine without overwriting deck.js or slides.md.

#### Keywords

next steps, replace, your talk, customize, scaffold, engine update, prompt, finale

#### Captions

- Every band we just walked through lives in two files. What happens to them now?
- You empty them. You keep everything that made them move: the runtime, the skins, and the skill that wrote them.
- So how does my own talk get started?
- One sentence to the skill, and that blank slide has your topic on it. When the engine improves, rerun the scaffold; it never touches your talk.
- Thanks for joining us, and happy building!

#### Reading

[{"type":"text","text":"A miniature of this tutorial, read live from the deck, shows one row per band and one tile per slide, with this closing slide outlined. Beside it, under Stays: runtime.js for the keys, map, kiosk and voice; the SKINS and THEME data in deck.js, beside the slides; and the cracktro skill, which writes your next slide."},{"type":"text","text":"The tiles collapse into one blank slide while the Stays side is unchanged: delete each slide with its slides.md section, keeping one as a reference if you like. At the peak the prompt types in, Use the cracktro skill to replace the tutorial with a talk about your topic, and the blank slide takes your topic as its title. Finally, rerunning the scaffold refreshes runtime.js and never overwrites deck.js or slides.md."}]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: custom:live-slide-map, illustration
composition: juxtaposed
animation: morph, progressive-reveal
devices: highlight, annotation, direct-labels
continuity: reuses the live slide-map tiles from the slide map slide as a callback to the whole tutorial

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 51bcc5470ecc
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Transform pipeline' with visual-language.md `transformation` object continuity: empty the tutorial tiles into one '<your topic>' tile while the STAYS column stays lit, so the callback reads as a distinct turn rather than a second slide map; title "Empty two files; the engine and the skill stay running"
