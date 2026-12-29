### Three ways to step in {#steer-the-run}

#### Summary

In the TUI, Enter steers the current run, Alt+Enter queues a follow-up, and Escape interrupts the current task. Steering reaches the next response; a follow-up waits until pending work finishes.

#### Keywords

steer, queue follow-up, interrupt, Enter, Alt+Enter, Escape, TUI controls, run control

#### Captions

- Where can I step in while Pi is working?
- Enter steers the current run. The message is delivered after the current response and its tool calls finish, before the next response.
- Is Alt+Enter just a second steering key?
- No. Alt+Enter queues a follow-up. Pi reads it only when the current work would otherwise stop, so pending work completes first.
- What does Escape do?
- Escape stops the current task. Queued messages return to the editor.

#### Reading

[
  {"type":"text","text":"Guide board with three equal cards in a row, each with a key label, an action and a short timing line. Card 1, solid border, label Active steer: Enter, Steer the current run. Delivered after the current response and its tool calls finish, before the next response."},
  {"type":"text","text":"Card 2, dashed border, label Queued follow-up: Alt+Enter, Queue a follow-up. Waits until the current task finishes; pending work completes first."},
  {"type":"text","text":"Card 3, solid border, label Stop: Escape, Interrupt the current task. Queued messages return to the editor."}
]

#### Visualization

slide-type: guide
techniques: custom:three-control-strip
composition: panels
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Enter sends a message that adjusts the current task, Alt+Enter adds work after the current task, and Escape stops the current task. Aborting returns queued messages to the editor.
  locator: lines 9-40
  note: packages/coding-agent/docs/usage.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: After each completed turn Pi polls for steering messages before the next model response; it polls for follow-up messages only when the agent would otherwise stop.
  locator: lines 303-315
  note: packages/agent/src/agent-loop.ts in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 59.1
scores: thesis 1, arc 3, focus 2, encoding 1, evidence 3, voice 1, memorability 1
fingerprint: b9852ba8f5cf
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: The intervention choices answer the control question, but equal shortcut cards bury timing in prose. A dashed Alt+Enter border barely signals waiting; captions repeat the cards.
fix: Timeline: deliver Enter after tools, hold Alt+Enter to task end, return queued text on Escape. Title: Choose when your intervention takes effect.
