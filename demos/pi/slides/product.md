### Two matches. Zero changes. {#product}

#### Summary

Band header (Two matches. Zero changes): A rejected tool result can shape the next model request.

#### Keywords

feedback loop, agent execution, ambiguous edit

#### Captions

- Two identical labels match the requested edit, so the file stays unchanged. What changed?
- The conversation can change: Pi returns the tool result to the model as new context.

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi returns tool results into the agent loop for another response.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.
  display: footer

#### Rank

total: 68.2
scores: thesis 2, arc 3, focus 3, encoding 1, evidence 2, voice 3, memorability 0
fingerprint: 58f419414206
rubric: 3
ranked: 2026-12-29
why: The hook and narration distinguish file from conversation, but generic agenda cards hide ownership and the feedback loop. The citation supports the loop, not the hypothetical edit outcome.
fix: Branching path: two matches stop the edit while Pi routes the error to the model. Title: A rejected edit can change the next request.
