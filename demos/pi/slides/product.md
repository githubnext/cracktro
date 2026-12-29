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

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 5b0e6be4ebd7
docs: demos/pi/references/pi.json

#### Rank

total: 63.6
scores: thesis 2, arc 3, focus 2, encoding 1, evidence 2, voice 3, memorability 0
fingerprint: 1bc4eb63e82c
rubric: 3
ranked: 2026-12-29
why: Four agenda cards hide the contrast between unchanged file and new context. Pi rejects the edit, not the result. The hypothetical framing arrives late.
fix: Flow diagram: route two hypothetical matches to a blocked write and one result back to the model. Title: Pi returns the rejection without changing the file.
