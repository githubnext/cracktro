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
