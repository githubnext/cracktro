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
