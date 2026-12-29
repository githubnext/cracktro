### The active branch carries history {#which-history}

#### Summary

Pi stores persistent sessions as trees in JSON Lines (JSONL) files. In this hypothetical example, only the login follow-up is on the active branch. Pi builds the next request's history from that path. Automatic or manual compaction appends a summary to the tree and uses it in place of older messages without deleting the originals.

#### Keywords

session tree, JSONL, active branch, conversation history, compaction, model context

#### Captions

- Suppose we follow up on login and signup separately. Does the model see both?
- No. Here the current entry is on the login branch, so Pi follows that path back to the root.
- What happens when that history gets too long?
- Pi can compact it automatically, or you can run /compact. The next request uses a summary plus recent messages. The original entries stay in the tree.

#### Steps

- Trace the active path from Login only back to the root. The next request omits Signup only.
- Compact the older messages into a summary, keep Login only, and append the summary to the saved tree without deleting the originals.

#### Reading

[
  {"type":"text","text":"Hypothetical saved JSON Lines session tree: Rename Submit leads to Edit rejected, then branches into Login only and Signup only. Login only is the current entry. Both branches stay saved."},
  {"type":"text","text":"The highlighted path runs from Login only back to the root. Before compaction the next request includes Rename Submit, Edit rejected and Login only. The dashed Signup only branch is not sent."},
  {"type":"text","text":"After compaction the tree gains a summary entry. In the next request, the summary “The rename was rejected” replaces the older messages, followed by Login only. The original entries remain in the tree."}
]

#### Visualization

slide-type: diagram
techniques: tree-diagram, custom:context-window-split
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Persistent sessions are JSONL files whose tree entries refer to a parent, and the current entry identifies the active branch. The active branch supplies history for the next model request. Compaction inserts a summary entry that replaces older messages in subsequent requests, and the original entries remain in the session tree.
  locator: lines 25-31
  note: packages/coding-agent/docs/how-pi-works.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Auto-compaction starts when context exceeds a threshold, and /compact starts it manually. Compaction summarizes older messages, appends a compaction entry with the summary and the first kept entry, and rebuilds the next request from that summary plus messages from the kept entry onward.
  locator: lines 25-49
  note: packages/coding-agent/docs/compaction.md in the pinned source snapshot.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 0930865a33ed
docs: demos/pi/references/pi.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 127db1f08f4e
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The dashed signup fork stays on disk while only login reaches the request. The summary below login in storage but above it in context rewards a closer look; the example does not locate the Pi contract.
fix: Use linked highlighting: bracket the two original entries and trace them into the request summary while the saved tree stays intact. Title: Pi compacts the active path without erasing the tree.
