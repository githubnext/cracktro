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
