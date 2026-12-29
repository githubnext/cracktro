### The active branch carries history {#which-history}

#### Summary

Sessions are persistent JSON Lines (JSONL) trees of entries. The active branch supplies conversation history for the next model request. Compaction, automatic or explicit, summarizes older context for later requests and keeps the original tree entries saved. The saved tree is not the model's current context.

#### Keywords

session tree, JSONL, active branch, conversation history, compaction, model context

#### Captions

- Is the saved session the same as what the model sees?
- Not quite. The saved tree keeps every entry. The model sees only the active branch, and compaction can summarize older context while the original tree entries stay saved.

#### Reading

[
  {"type":"text","text":"Two white record cards side by side. Left card, label Saved session tree, JSON Lines (JSONL): a conceptual branch tree of entries, not a session log. Request 1 has Answer 1 beneath it, and Answer 1 forks. The active branch continues through Request 2, Answer 2, Request 3 and Answer 3, where Answer 3 is the current entry. Request 1, Answer 1, Request 2 and Answer 2 are marked older and summarized, and stay in the tree. A dashed Other follow-up branch hangs off Answer 1, marked inactive and not sent."},
  {"type":"text","text":"Right card, label Model context, next request: a paper-tinted Summary block stands in for older active-branch messages. Below it, Request 3 and Answer 3 appear verbatim as recent messages, followed by a dashed Next request row. The inactive branch is not in this context, and the saved tree keeps every older entry."}
]

#### Visualization

slide-type: diagram
techniques: tree-diagram, custom:context-window-split
composition: juxtaposed
animation: none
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

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
