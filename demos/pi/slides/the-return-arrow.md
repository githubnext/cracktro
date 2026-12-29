### Check the events, not just the exit code {#the-return-arrow}

#### Summary

Pi can exit zero in JSON mode even when a read failed or the assistant’s answer was aborted. Inspect the tool result and the final assistant message separately. In this example, reading labels.yml supplies the two “Submit” values a later turn could use to explain the ambiguity. A read error supplies no such evidence. Neither a complete log nor a finished answer proves that GitHub received a comment.

#### Keywords

headless Pi, gh-aw, toolResult, isError, stopReason, JSONL, exit code, agent_end, agent_settled, log integrity

#### Captions

- Pi exited zero. Did it actually see both labels?
- Look at the read result. Both fields say Submit. Pi adds that evidence to the conversation so a later turn can explain the ambiguity.
- What if the read fails but the assistant still finishes?
- The tool reports an error. A finished answer can’t establish what the file says. Now restore the read and abort the answer instead.
- Still zero? How would my harness catch that?
- Plain print gives final text. JSON mode streams events, not a promise of a JSON answer. Check the final assistant message for an error or an abort.
- Can I stop reading at agent_end?
- Keep draining standard output. Pi can retry after that event. Agent settled means no automatic work remains. Even a complete log doesn’t prove a comment was posted.

#### Steps

- What if the read fails? Check isError. A permission error gives Pi no labels, even if the assistant finishes normally.
- What if the answer is aborted? Check the assistant’s stopReason separately from the read result. Either read outcome is possible with the simulated JSON-mode exit of zero.

#### Reading

[
  {"type":"text","text":"Illustrative simulation, not a recorded run. Pi adds a toolResult to the conversation. If the loop continues, the next model turn can use it without a new prompt. A terminating tool batch need not trigger another turn, and a finishTurn decision can end the run. The example assumes one read, a later assistant response, no retries and no invocation exception."},
  {"type":"table","caption":"Two independent controls, same possible JSON-mode exit code: 0","columns":["Read of labels.yml","Evidence in context","Selected fields the host can inspect"],"rows":[["Successful read","login: \"Submit\" and signup: \"Submit\". A value-only match is ambiguous.","tool_execution_end: isError false. Assistant message_end: stopReason stop. Check the actual answer."],["Fail the read","Permission denied. This read cannot verify either value.","isError true. The assistant can still finish with stopReason stop."],["Restore the read and abort the answer","Both labels are available, but the answer did not finish.","isError false. The assistant’s stopReason is aborted."],["Select both controls","No labels and no completed answer.","isError true and assistant stopReason aborted."]]},
  {"type":"text","text":"With plain pi --print, stdout gives final assistant text, not the tool trace. With --mode json, the host gets a session header and events as JSON Lines (JSONL). The records are structured; the model’s answer need not be JSON. Drain stdout continuously to avoid blocking Pi. Split on line feeds. Pi sends diagnostics to stderr."},
  {"type":"text","text":"Inspect result and isError on tool_execution_end. Read the authoritative assistant message on message_end, not just streaming deltas. In JSON mode an assistant stopReason of error or aborted does not itself force a nonzero process exit. An invocation exception does. A tool error is distinct from an assistant error."},
  {"type":"text","text":"agent_end closes one low-level run. Automatic retries, recovery or queued work can follow. agent_settled means Pi has no automatic work left for this run, not that the answer succeeded. Continue draining the stream to its end."},
  {"type":"text","text":"gh-aw merges stderr diagnostics into the saved log. Its Pi parser checks exit zero, a trailing newline and absence of canonical context records for its completion flag. It filters out ordinary diagnostic lines but rejects malformed JSON candidates and records lacking a string type. Log integrity is not proof of publication. Check the separate comment handler’s result."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, custom:event-ledger
composition: juxtaposed
animation: custom:live-simulation
devices: predict-reveal, direct-labels, highlight

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi appends tool results to context. A terminating batch does not itself require more turns, and finishTurn can end the run. Error and aborted are distinct assistant stop reasons.
  locator: lines 250-315
  note: packages/agent/src/agent-loop.ts
- ref: pi-source
  role: implementation
  claim: The execution end event exposes result and isError. The toolResult message carries the result content and the same error flag.
  locator: lines 922-945
  note: packages/agent/src/agent-loop.ts
- ref: pi-source
  role: implementation
  claim: Plain print returns final assistant text. JSON mode writes events to stdout, then exits.
  locator: lines 23-53
  note: packages/coding-agent/docs/cli.md
- ref: pi-source
  role: implementation
  claim: Drain stdout continuously. JSON mode emits a session header and line-feed-delimited events. Diagnostics go to stderr.
  locator: lines 3-19
  note: packages/coding-agent/docs/json.md
- ref: pi-source
  role: implementation
  claim: message_end supplies the authoritative message. agent_end closes a low-level run; agent_settled ends automatic work.
  locator: lines 31-68
  note: packages/coding-agent/docs/json.md
- ref: pi-source
  role: implementation
  claim: JSON mode structures events, not the answer. Assistant failure or abort alone does not cause a nonzero exit; an invocation exception does.
  locator: lines 42-52
  note: packages/coding-agent/docs/cli-integration.md
- ref: pi-source
  role: implementation
  claim: Assistant stopReason includes stop, error and aborted.
  locator: line 134
  note: packages/coding-agent/docs/message-types.md
- ref: gh-aw-source
  role: implementation
  claim: The ordinary CLI launcher merges stderr into stdout before tee saves the Pi stream.
  locator: line 629
  note: pkg/workflow/pi_engine.go
- ref: gh-aw-source
  role: implementation
  claim: The parser identifies canonical context records and excludes them from native entries.
  locator: lines 33-35
  note: actions/setup/js/parse_pi_log.cjs
- ref: gh-aw-source
  role: implementation
  claim: The completion flag checks exit status, final newline, absence of canonical context and validity of candidate records in a log that can contain diagnostics.
  locator: lines 46-78
  note: actions/setup/js/parse_pi_log.cjs
- ref: gh-aw-source
  role: implementation
  claim: A safe output request and the handler’s execution result are separate evidence.
  locator: lines 1142-1143
  note: docs/src/content/docs/specs/unified-agent-session-specification.md

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 0da82081982f
docs: demos/pi/references/gh-aw.json
docs: demos/pi/references/pi.json

#### Rank

total: 78.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 1
fingerprint: 98f952aa1810
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The controls separate a successful read from an aborted answer, and the voice explains why to keep draining. The paired text panels leave the central paradox, an unchanged zero across different failures, to a footer.
fix: Use small multiples: trace successful, read-failed and answer-aborted runs through labeled event checkpoints, breaking each failed path at its event beside the same large exit zero. Title: Exit zero can hide a failed read or an aborted answer.
