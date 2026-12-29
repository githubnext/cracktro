---
title: "Pi: The edit that didn't happen"
description: "Follow a rejected edit through Pi's model, tools and feedback loop."
category: "How it works"
tags: Pi, coding agent, agent loop, LLM tools, terminal, context, extensions
page: demos/pi
audience: "Developers building coding-agent harnesses; examine Pi's loop, extension surfaces, embedding options and trust boundary."
imageGeneration: off
thumbnailGeneration: off
visualization: editorial
---

# Pi: The edit that didn't happen

## Audience

Developers building coding-agent harnesses who know models, tool calling, TypeScript and terminal workflows, but may be new to Pi. Explain both the request-to-tool loop and the concrete seams for extending or embedding it. Make lifecycle, data flow, ownership and trust boundaries explicit; distinguish source-backed behavior from hypothetical examples.

## Creative direction

- Brief: A technical product explainer of how Pi works for harness builders. Teach viewers to distinguish the model's tool request from Pi's execution, explain how results inform the next response, and show concrete extension and integration seams. Do not cover repository history, contributors, growth or organization dynamics.
- Story: "What changed if the file didn't?" Start with an ambiguous edit that leaves two identical labels untouched. Trace the request into model context, separate the model's suggestion from Pi's tool execution, then follow the rejection back into the next request. Show where the user can steer, what the session keeps, and whose permissions Pi uses. Finale: the conversation changed first; a possible more-specific retry changes only the intended label.
- Skin: "Two Records": a flat editorial proof sheet with warm paper `#F8F6F1`, white file/conversation cards, ink `#1F2328`, Pi-inspired violet `#6532A5` for the return arrow and burnt orange `#8D4400` only for the rejection. These are talk-specific adaptations of pinned TUI colors, not verified brand swatches. Use the shared Mona Sans and Monaspace fonts. No grid, glow, terminal chrome, product logo or generated imagery.
- Cracktro-ness: A stepped, animated trace should let the audience predict what changes next. Keep navigation keyboard-accessible and provide an equivalent static view with reduced motion.

Bands / storyboard:
- title: P1 meet Pi as a coding-agent harness, not a model -> P2 ask what happens after Enter; one precise terminal/workbench frame.
- product: P1 two matching labels leave the file untouched -> P2 rewind to the prepared request, separate model output from Pi's execution, and return the rejection to the next model request. Entry: what changed? Exit: the conversation has new evidence. Use a transform pipeline and return-arrow trace.
- control: P1 inspect steering and persistent session context -> P2 distinguish the process permission boundary from conversation control; quiet branch diagram, then a stark boundary map.
- extensibility: P1 show lifecycle interception and custom tools -> P2 distinguish packaged instructions, providers and MCP from embedding via SDK or RPC. Connect each seam to ownership, data flow and trust.
- finale: P1 return to the two labels -> P2 show one possible uniquely scoped retry, changing only the login label; callback to "the conversation changed first."

- References: upstream Pi source snapshot `d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb`; README, `how-pi-works.md`, `agent-loop.ts`, `edit.ts`, `compaction.md`, `usage.md`, `skills.md`, `extensions.md`, `mcp.md`, `configuration.md` and the light/dark TUI theme files. Cite relevant source paths and commit-pinned URLs on slides.
- Confirmed: The user requested a Pi product explainer and explicitly excluded repository dynamics. Do not publish, deploy, or enable Pages. Image and thumbnail generation are off.
- Inferred: The hypothetical "two Submit labels" example. The example is not a recorded run; no success, retry, timing, cost or performance result is guaranteed.
- Acceptance: Viewers can explain the request/context -> model tool request -> Pi execution -> result-in-context loop; identify the model/Pi boundary; compare extension hooks, tools, skills, providers, MCP, SDK and RPC; describe a user control and permission caveat; and recall that a rejected edit can change the conversation without changing the file. The final image must make the callback stick.
- Production: Validate the source-backed story, create the visual direction and shell, then author one slide per child task in strict sequence. Refresh slide metadata after each merged slide, run source/story checks, and attempt rendered/browser verification. Report any missing evidence or blocked browser gates; never invent Rank scores or measurements.

## Deployment

Unpublished local workspace member. No public URL or deployment target is authorized.
