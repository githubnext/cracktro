### Extend the harness {#extensibility}

#### Summary

Band header (Extend the harness): Lifecycle hooks and custom tools add behavior in process, while skills and packages package instructions or resources; providers and MCP connect model and external services, and SDK or RPC embeds Pi without changing the launcher trust boundary.

#### Keywords

extensions, lifecycle hooks, custom tools, skills, packages, providers, MCP, SDK, RPC

#### Captions

- How do extensions extend the run without becoming a separate trust boundary?
- They hook lifecycle stages and can register tools, but execute in the Pi process with the launcher’s permissions. Packages can distribute extensions and skills; trust and external isolation still belong outside Pi.
- Where does provider or MCP access end, and where does embedding begin?
- Providers authenticate model access; MCP exposes stdio or HTTP server tools. The SDK calls Pi in process, while RPC controls a child through JSONL. Neither instructions nor MCP servers inherently provide isolation.

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Extensions are TypeScript modules that subscribe to lifecycle events and register tools; they run in the Pi process with the launching process’s operating-system permissions.
  locator: lines 5-19
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Extension lifecycle hooks cover input, agent and turn boundaries, provider requests, and tool-call interception or result modification.
  locator: lines 311-369
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Custom tools register with pi.registerTool() and appear in the model’s tool declarations.
  locator: lines 2211-2213
  note: packages/coding-agent/docs/extensions.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Skills advertise name, description, and path at startup and load full instructions only when the task matches.
  locator: lines 41-45
  note: packages/coding-agent/docs/skills.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Pi packages distribute extensions, skills, prompt templates, and themes together through npm or git.
  locator: lines 1-5
  note: packages/coding-agent/docs/packages.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Providers use browser or device OAuth, API keys, or ambient credentials.
  locator: lines 3-8
  note: packages/coding-agent/docs/providers.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: MCP connects stdio or streamable-HTTP servers and exposes their tools to the model.
  locator: lines 3-3
  note: packages/coding-agent/docs/mcp.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: The SDK embeds Pi directly in a Node.js or Bun process.
  locator: lines 3-5
  note: packages/coding-agent/docs/sdk.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: RPC runs a long-lived child and exchanges JSONL commands, responses, events, and extension UI records.
  locator: lines 3-31
  note: packages/coding-agent/docs/rpc.md in the pinned source snapshot.
  display: footer

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 9b4fd6febf9b
docs: demos/pi/references/pi.json

#### Rank

total: 48.5
scores: thesis 1, arc 2, focus 2, encoding 1, evidence 2, voice 2, memorability 0
fingerprint: 8d2e5dd89e65
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The oversized heading and five interchangeable agenda cards locate the section, but only the narration explains why the host still owns isolation.
fix: Boundary diagram: plug a new tool into the Pi process inside an unchanged gh-aw sandbox outline. Title: Extensions change the run, not its permissions.
