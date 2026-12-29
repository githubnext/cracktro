### Extensions intercept the run {#extension-lifecycle}

#### Summary

A TypeScript default factory registers extension handlers. Extension commands run before input handling and do not fire input; otherwise input handlers precede skill-command and prompt-template expansion and before_agent_start. For valid tool calls, tool_call can block or mutate input before execution, and tool_result can patch the result before its message is emitted. Handlers run in extension load order, then registration order; the first blocking tool_call stops subsequent handlers, and mutations are not revalidated. Start session resources at session_start or when needed, and close them idempotently at session_shutdown.

#### Keywords

extensions, lifecycle, TypeScript factory, input, skill expansion, before_agent_start, tool_call, tool_result, handler order, session resources

#### Captions

- Where does an extension enter the run?
- A TypeScript default factory receives the API and registers handlers. An async factory finishes before session_start.
- What happens to a prompt first?
- Extension commands run separately without an input event. Otherwise input handlers run before skill-command and prompt-template expansion, then before_agent_start.
- Where can the extension affect a tool call?
- tool_call can block or mutate its input before execution; tool_result can patch the result before the result message and a subsequent model turn.
- Can handlers safely assume their input was checked after another handler changed it?
- No. Handlers run in extension load order, then registration order. The first blocking tool_call stops later handlers; mutated input is not revalidated.
- When should a session resource live?
- Start it at session_start or when needed, not in the factory. Close it idempotently at session_shutdown; some factory invocations never start a session.

#### Reading

[
  {"type":"text","text":"A chronological process diagram starts with a TypeScript default factory that receives pi and registers handlers. The prompt path runs extension commands first; a handled extension command runs its handler and does not fire input. Otherwise input handlers precede skill-command and prompt-template expansion, then before_agent_start and the agent loop."},
  {"type":"text","text":"For a valid model-requested tool call, tool_call can block or mutate input before execution. If execution proceeds, tool_result can patch the result before the result message is emitted and a next model turn can use it. A blocked or aborted call skips execution and tool_result; unknown tools or invalid arguments skip tool_call."},
  {"type":"text","text":"Handlers run in extension load order then registration order. The first blocking tool_call stops later handlers; changed input is not revalidated. Session resources should start at session_start or when needed and be closed idempotently at session_shutdown."}
]

#### Visualization

slide-type: diagram
techniques: custom:lifecycle-tracks
composition: sequential
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: A default factory receives ExtensionAPI and registers handlers; Pi awaits asynchronous initialization.
  locator: lines 186-213
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Resources should start at session_start or when needed, not in the factory, and be closed by an idempotent session_shutdown handler.
  locator: lines 252-256
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Extension commands precede input handling; skill commands and prompt templates expand before before_agent_start.
  locator: lines 311-318
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Turns send a model request and execute tool calls; blocked or aborted calls skip execution and tool_result, while unknown tools and invalid arguments skip tool_call.
  locator: lines 338-369
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Handlers run in extension load order then registration order.
  locator: lines 412-421
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: tool_call input mutations affect execution and are visible to later handlers without re-validation.
  locator: lines 973-987
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: tool_result handlers chain, each seeing the latest result and able to return partial patches.
  locator: lines 1040-1050
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The first blocking tool_call handler returns immediately, preventing later handlers from running.
  locator: lines 1262-1279
  note: packages/coding-agent/src/core/extensions/runner.ts in the pinned source snapshot.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 8ebe08a40e7b
docs: demos/pi/references/pi.json

#### Rank

total: 65.2
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 2, voice 2, memorability 1
fingerprint: 6c225ff16daf
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: Two rows of identical boxes establish order but obscure which hooks can stop the run. The first-block rule competes with factory setup and cleanup in a single frame.
fix: Progressive reveal: trace one tool call through successive handlers and drop a barrier at the first block, leaving execution out of reach. Title: The first blocking hook stops the call.
