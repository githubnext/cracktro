### “Submit” alone matches both buttons {#two-matches}

#### Summary

The user specified the login button, but the model supplied only `Submit` as `oldText`. In this hypothetical file that text matches twice, so Pi rejects the edit before writing. Including `login: "Submit"` would isolate one line. The comparison tests uniqueness only, not a recorded run, retry or write.

#### Keywords

edit tool, oldText, unique match, ambiguous edit, login button, file unchanged

#### Captions

- I asked for a login change. How did signup get involved?
- You told the model which button. In this example, it asked Pi to find just “Submit.” Pi rejects that request rather than guessing which line to change.
- What if the model included the word “login” in the text to find?
- Now only one line fits. That’s a different possible request, not a retry. Let’s rewind. What did the model see before it asked for the edit?

#### Steps

- Test `login: "Submit"` instead of `Submit`. The signup path drops out; only login matches. Neither line changes.

#### Reading

[
  {"type":"text","text":"The user wants to rename the login button to Sign in. In this hypothetical edit, the model supplies only Submit as oldText. Two paths connect it to the login and signup lines, so Pi rejects the edit."},
  {"type":"text","text":"With login: \"Submit\" as oldText, only the path to login remains. This alternative tests uniqueness, not a retry or a write. Both buttons still say Submit."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, code-listing, big-number
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: The edit tool requires its original text to match uniquely and its edits in one call not to overlap.
  locator: lines 22-25
  note: packages/coding-agent/src/core/tools/edit.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Pi counts occurrences after normalization and rejects duplicate matches. The two literal lines here need no normalization.
  locator: lines 359-374
  note: packages/coding-agent/src/core/tools/edit-diff.ts in the pinned source snapshot. See also countOccurrences on lines 290-294.
- ref: pi-source
  role: implementation
  claim: Pi checks the edits before calling writeFile.
  locator: lines 194-211
  note: packages/coding-agent/src/core/tools/edit.ts in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The agent loop sends a model request and executes the tool calls in the model's response.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 77.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 1, memorability 1
fingerprint: 8e5ef64db87f
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Two bold Submit lines establish ambiguity, but predictable cards leave the audience to connect the request to both hits. Captions repeat the rule and disclaimers.
fix: Direct labels: fork one edit toward both matches and stop it at a uniqueness gate. Title: Two matches make Pi reject the edit.
