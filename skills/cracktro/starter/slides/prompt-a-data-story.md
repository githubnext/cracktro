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
  {"type": "text", "text": "Illustrative example with synthetic numbers. Two prompts about the same repository race through the storytelling.md stations: mine evidence (stage 2), write the thesis (stage 3) and draw (stage 7). \"Use /cracktro to add a bar chart of our run times\" goes straight to drawing: no evidence is mined and no thesis is written, so the bar chart can only be titled with its topic, \"Run times\". \"Use /cracktro to tell the story of our triage workflow: did it reply faster?\" stops at every station. The question selects candidates: time to first reply answers it and replies posted explains it, so both are kept; repo stars answer nothing and are struck out. From the two kept facts the agent writes the thesis \"New issues hear back sooner\" before drawing, then picks a slope chart of median first reply, 9 hours before and 3 hours after, titled with that thesis. Name the workflow and the question, not the chart type."},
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
