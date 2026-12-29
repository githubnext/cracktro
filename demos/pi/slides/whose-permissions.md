### Customizing Pi adds no boundary {#whose-permissions}

#### Summary

Pi has no built-in permission system for filesystem, process, or network access. It runs with the permissions of the user and process that launched it. Steering, skills, extensions and Model Context Protocol (MCP) servers are not that system: extensions execute inside the Pi process. Any isolation belongs outside Pi, in an OS account, container or sandbox.

#### Keywords

permissions, trust boundary, launching process, in-process extensions, skills, Model Context Protocol (MCP), steering, containerization, sandbox

#### Captions

- Does steering or customizing Pi isolate what it can access?
- No. Pi has no built-in permission system for filesystem, process, or network access. It runs with the launching process's permissions, and extensions run in that process. Isolation belongs outside Pi.

#### Reading

[
  {"type":"text","text":"Boundary map. A thick outer frame, labelled Outside Pi: launching process permissions, holds the launching user, operating system, container or sandbox, and says any isolation is set there. Inside it, a Pi box is labelled Pi: no built-in filesystem, process, or network boundary. Three equal cards sit in the Pi box. Skills: on-demand instructions, loaded when a task matches. Extensions: executable TypeScript, running in the Pi process. Model Context Protocol (MCP): connects stdio or HTTP servers."},
  {"type":"text","text":"A small note below the frame says context files load without a project-trust step."}
]

#### Visualization

slide-type: diagram
techniques: custom:nested-boundary-map
composition: nested
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default it runs with the permissions of the user and process that launched it.
  locator: lines 88-96
  note: README.md in the pinned source snapshot. Lines 92-96 point to containerizing or sandboxing Pi as the way to get stronger boundaries.
- ref: pi-source
  role: implementation
  claim: An extension runs inside the Pi process with the same operating-system permissions. It can inspect prompts, tool calls, files, credentials, and session history.
  locator: lines 5-7
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot. Extensions are TypeScript modules.
- ref: pi-source
  role: implementation
  claim: At startup Pi adds each skill's name, description, and path to the system prompt, not its full instructions. When a task matches, the model reads SKILL.md and follows it.
  locator: lines 43-45
  note: packages/coding-agent/docs/skills.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Pi connects to Model Context Protocol servers over stdio or streamable HTTP and makes their tools and resources available to the model.
  locator: lines 3-3
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Context-file discovery does not require project trust.
  locator: lines 47-47
  note: packages/coding-agent/docs/configuration.md in the pinned source snapshot.

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 74.2
scores: thesis 3, arc 3, focus 2, encoding 1, evidence 3, voice 2, memorability 1
fingerprint: b443d0da8ba5
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Three closed matching cards undermine the no-boundary claim and make MCP appear as in-process as an extension.
fix: Boundary map: show the extension inside Pi and a connection to a separate MCP server. Title: The host sets Pi's access limits.
