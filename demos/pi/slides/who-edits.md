### One Pi process can run many turns {#who-edits}

#### Summary

On the default ephemeral CLI path, gh-aw starts Pi without a terminal or custom driver. It pipes in the task, appends system instructions separately and drains the output. One invocation can span several model turns. In this illustrative trace the model asks to read labels.yml. Pi runs the permitted read and returns both “Submit” labels to the next turn in memory. No file changes. Pi reserves JSON-mode stdout for records, but gh-aw merges stderr into its log.

#### Keywords

gh-aw, headless Pi, --print, --mode json, --no-session, --no-approve, read, toolResult, stderr, pi-streaming.jsonl

#### Captions

- Who types the question when the Actions job starts?
- Nobody. The job pipes the task into Pi and appends system instructions separately. Print runs once. JSON mode lets the job follow events.
- Does no-approve let the model open any file?
- No. It ignores project resources that require trust. The model asks for a read. Pi runs the permitted tool on our example file.
- But with no session, how can the model see what came back?
- Pi keeps the conversation in memory. The next turn sees both Submit labels. To pick one, name the login field. No edit needed.
- Can I parse every line of the saved log as an event?
- Not safely. Keep reading as Pi runs or the pipe can stall. Pi sends diagnostics to standard error, but the workflow mixes them into the log.

#### Steps

- Pi executes the requested read of labels.yml. Both login and signup say “Submit”.
- The result returns to the model in the same invocation. Matching the value alone cannot select login.
- Follow `2>&1` into `tee`: diagnostics can appear alongside the JSON events in the saved log.

#### Reading

[
  {"type":"text","text":"Default ephemeral gh-aw launch, no custom driver or terminal (TTY). This command is abridged, not runnable: the ellipses shorten paths and omit arguments including managed tool policy and MCP extensions."},
  {"type":"text","text":"cat …/user.txt | pi --print --mode json --no-session --no-approve … --append-system-prompt …/system.txt … 2>&1 | tee …/pi-streaming.jsonl"},
  {"type":"table","caption":"What the host asks Pi to do","columns":["Input or option","Effect"],"rows":[["user.txt on stdin","Supply the task in the first prompt."],["--append-system-prompt …/system.txt","Append system instructions separately."],["--print --mode json","Run the supplied prompts and exit. Emit JSON events, not just final text."],["--no-session","Keep the session in memory. Do not save a resumable session file."],["--no-approve","Ignore trust-gated project-local configuration and resources. This does not automatically approve tools."]]},
  {"type":"text","text":"Illustration, not a recorded run. The model requests read with path labels.yml. Pi executes the allowed read. The file contains login: \"Submit\" and signup: \"Submit\". Pi adds the toolResult to context. The next model turn can explain why matching only the value was ambiguous. No second process or file edit is needed."},
  {"type":"text","text":"Drain stdout continuously: a full pipe can stall Pi. Native JSON mode writes one JSON object per line to stdout and diagnostics to stderr. gh-aw redirects stderr into stdout with 2>&1 before tee copies the stream to pi-streaming.jsonl. Don’t assume every log line is JSON."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, code-listing
composition: sequential
animation: progressive-reveal
devices: direct-labels, highlight, annotation

#### Bibliography

- ref: gh-aw-source
  role: implementation
  claim: The default command is pi with --print --mode json. Without durable or enabled session storage it adds --no-session, then --no-approve. The workflow can exclude Bash, edit and write.
  locator: lines 390-440
  note: pkg/workflow/pi_engine.go builds the CLI arguments.
- ref: gh-aw-source
  role: implementation
  claim: A configured driver replaces the ordinary Pi CLI path.
  locator: lines 577-588
  note: pkg/workflow/pi_engine.go selects the driver branch.
- ref: gh-aw-source
  role: implementation
  claim: The CLI path pipes user.txt to Pi, appends system instructions, loads managed extensions and merges stderr into stdout before tee.
  locator: lines 613-630
  note: pkg/workflow/pi_engine.go uses system.txt by default. The slide abridges paths, options and extensions.
- ref: gh-aw-source
  role: implementation
  claim: The firewall wrapper runs the Pi command without a TTY.
  locator: lines 667-675
  note: pkg/workflow/pi_engine.go sets UsesTTY to false.
- ref: gh-aw-source
  role: implementation
  claim: The streaming log is named pi-streaming.jsonl.
  locator: line 766
  note: pkg/workflow/pi_engine.go defines PiStreamingLogFile.
- ref: pi-source
  role: implementation
  claim: Piped input goes into the first prompt. Print controls one-shot execution and JSON mode selects the event stream on stdout.
  locator: lines 23-53
  note: packages/coding-agent/docs/cli.md distinguishes invocation from output.
- ref: pi-source
  role: implementation
  claim: The --no-session flag keeps the session in memory without persisting it.
  locator: lines 102-103
  note: packages/coding-agent/docs/cli.md describes session storage.
- ref: pi-source
  role: implementation
  claim: The --no-approve flag ignores trust-gated project-local configuration and resources for this process.
  locator: lines 241-244
  note: packages/coding-agent/docs/cli.md describes project trust, not blanket tool approval.
- ref: pi-source
  role: implementation
  claim: JSON records go to stdout and diagnostics to stderr. The host must keep draining stdout to avoid stalls.
  locator: lines 13-19
  note: packages/coding-agent/docs/json.md describes native framing before shell redirection.
- ref: pi-source
  role: implementation
  claim: The loop can continue into another model turn after tool calls.
  locator: lines 188-216
  note: packages/agent/src/agent-loop.ts starts each turn.
- ref: pi-source
  role: implementation
  claim: Pi collects tool calls from the model response and appends results to the current context.
  locator: lines 250-286
  note: packages/agent/src/agent-loop.ts shows the successful continuation path.
- ref: pi-source
  role: implementation
  claim: Pi calls the prepared tool implementation with the requested arguments.
  locator: lines 834-847
  note: packages/agent/src/agent-loop.ts invokes the tool rather than the model touching the file.
- ref: pi-source
  role: implementation
  claim: The read tool takes a path and reads the selected file.
  locator: lines 248-318
  note: packages/coding-agent/src/core/tools/read.ts implements the read. The file and labels are illustrative.
- ref: pi-source
  role: implementation
  claim: Pi emits a tool completion event and constructs a toolResult message containing the result.
  locator: lines 922-945
  note: packages/agent/src/agent-loop.ts distinguishes the event from the message.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: a84008aab95d
docs: demos/pi/references/gh-aw.json
docs: demos/pi/references/pi.json

#### Rank

total: 74.2
scores: thesis 3, arc 3, focus 1, encoding 2, evidence 2, voice 3, memorability 1
fingerprint: 0713b3f7fefa
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The return arrow connects the labels to the answer, but the familiar two-box exchange never outlines the single process. CLI flags, the in-memory loop and merged log compete for attention.
fix: Use a loop diagram inside one Pi process boundary, with successive model calls outside it and the two labels traveling back into turn two. Move the log caveat to the event handoff. Title: One Pi invocation carries the read into the next turn.
