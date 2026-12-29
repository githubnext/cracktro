### Pi can request a reply, not post it {#whose-permissions}

#### Summary

In this gh-aw example, Pi reads labels.yml without native edit, write or Bash tools and has no direct GitHub write access. Its add_comment request travels through the managed Model Context Protocol (MCP) gateway. A separate authorized job can post at most one comment on the issue that triggered the run. Restricting tools is different from isolating a process: standalone Pi inherits its launcher’s permissions.

#### Keywords

headless Pi, gh-aw, GitHub permissions, tools.edit, sandbox, extension hooks, Model Context Protocol (MCP), safe outputs, add_comment, triggering issue

#### Captions

- Pi read the labels. Can it tell the reporter why the edit failed?
- It can draft a reply. This job can read labels.yml, but native edit, write and Bash are off. It has no GitHub write access.
- So who can post “Both labels say Submit”?
- Pi calls add_comment through the managed MCP gateway. That records a request. A separate job can post at most one comment on the issue that started this run.
- If I disable edits on my laptop, have I sandboxed Pi?
- No. Standalone Pi inherits your process permissions. Hooks can block calls and skills give instructions. Neither isolates the process. Use a sandbox for that.

#### Steps

- Move the proposed add_comment from Pi’s job to the managed MCP gateway. Recording the request does not publish a comment.
- Pass the request to the separate safe-output job. Only that job may post, at most once on the triggering issue. Back moves the proposal, not the permissions.

#### Reading

[
  {"type":"text","text":"Follow the proposal, not the permissions. In this illustrative gh-aw workflow, the job on the left runs Pi. It can call read(\"labels.yml\"). Both the login and signup labels say Submit. The workflow sets tools.edit: false to disable native edit and write. It also sets tools.bash: false and tools.cli-proxy: false. Pi’s job has no direct GitHub write access."},
  {"type":"text","text":"The proposed add_comment says “Both labels say Submit.” It moves through the managed Model Context Protocol (MCP) gateway in the middle. The safe-output tool records the request. An output_id acknowledges that recording, not publication."},
  {"type":"text","text":"On the right, a separate job has permission to post if the request passes its checks. The workflow’s safe-outputs.add-comment sets target: triggering and max: 1. The job can post at most one comment in this run and only on the issue that triggered it. No post is shown."},
  {"type":"text","text":"Standalone Pi runs with the permissions of its launching user and process. An extension hook can block a tool call but runs inside Pi. A skill supplies instructions. Neither those customizations nor a disabled edit tool isolate the process. Use a sandbox or container for isolation."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:request-handoff
composition: juxtaposed
animation: staged-transition
devices: direct-labels, predict-reveal

#### Bibliography

- ref: gh-aw-source
  role: implementation
  claim: Pi uses the compiler-managed MCP gateway. Safe outputs use native MCP by default. Disabling Bash requires disabling the CLI proxy, and tools.edit false disables native edit and write.
  locator: lines 23-43
  note: docs/src/content/docs/reference/engines/pi.md
- ref: gh-aw-source
  role: implementation
  claim: Safe outputs let an agent without GitHub write permission request actions. Separate permission-controlled jobs execute permitted requests.
  locator: lines 8-14
  note: docs/src/content/docs/reference/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: The workflow enforces the triggering target, can limit add-comment with max and returns an output_id for recording rather than execution.
  locator: lines 32-35
  note: .github/aw/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: The add-comment configuration sets a comment count and target. The structured request uses add_comment.
  locator: lines 189-216
  note: .github/aw/safe-outputs-content.md
- ref: pi-source
  role: implementation
  claim: Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default it runs with the permissions of the user and process that launched it.
  locator: lines 88-96
  note: README.md in the pinned source snapshot. Lines 92-96 point to containerizing or sandboxing Pi as the way to get stronger boundaries.
- ref: pi-source
  role: implementation
  claim: Extensions can intercept tool calls but run with the same operating-system permissions as Pi.
  locator: lines 5-13
  note: packages/coding-agent/docs/extensions.md
- ref: pi-source
  role: implementation
  claim: At startup Pi adds each skill's name, description, and path to the system prompt, not its full instructions. When a task matches, the model reads SKILL.md and follows it.
  locator: lines 43-45
  note: packages/coding-agent/docs/skills.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
docs: references/gh-aw.json

#### Rank

total: 74.2
scores: thesis 3, arc 3, focus 2, encoding 1, evidence 3, voice 2, memorability 1
fingerprint: b443d0da8ba5
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Three closed matching cards undermine the no-boundary claim and make MCP appear as in-process as an extension.
fix: Boundary map: show the extension inside Pi and a connection to a separate MCP server. Title: The host sets Pi's access limits.
