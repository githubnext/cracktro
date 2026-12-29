### An ambiguous match would leave the file unchanged {#two-matches}

#### Summary

In a hypothetical example, an edit whose original text matches twice is rejected, so the file stays unchanged. The file lines are a schematic excerpt, not verbatim Pi output.

#### Keywords

edit tool, unique match, ambiguous edit, file unchanged, hypothetical example

#### Captions

- What changed if the file didn't? This is a hypothetical example, not a recorded Pi run.
- Both lines read Submit, so the edit tool rejects the ambiguous request and the file stays unchanged. The rule: one unique, non-overlapping match. Illustration only, not a captured run.

#### Visualization

slide-type: concept
techniques: custom:two-records
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: The edit tool requires its original text to match uniquely and its edits in one call not to overlap.
  locator: lines 22-25
  note: packages/coding-agent/src/core/tools/edit.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The agent loop sends a model request and executes the tool calls in the model's response.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
