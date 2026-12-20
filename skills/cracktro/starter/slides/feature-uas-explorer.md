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
