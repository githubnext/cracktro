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

total: 59.1
scores: thesis 2, arc 2, focus 3, encoding 1, evidence 2, voice 2, memorability 0
fingerprint: 8e37ce555f0d
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The contrast hooks, but the four agenda cards and progress key show navigation, not what changed. Pi rejects the edit, not the result it returns.
fix: Use a forked flow diagram: two Submit matches halt the write while one error travels back to the model. Title: Pi rejects the edit but keeps the error in context.
