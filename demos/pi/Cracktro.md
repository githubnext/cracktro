---
title: "Headless Pi in GitHub Actions"
description: "Trace a GitHub issue through gh-aw, Pi's headless tool loop and a checked comment proposal."
category: "How it works"
tags: Pi, headless, GitHub Actions, gh-aw, agent loop, MCP, safe outputs, SDK, RPC
page: demos/pi
audience: "Developers building headless agent harnesses and integrating Pi with GitHub Agentic Workflows."
imageGeneration: off
thumbnailGeneration: off
visualization: editorial
---

# Headless Pi in GitHub Actions

## Audience

Developers who know tool calling, TypeScript and GitHub Actions. Explain what a host must provide when there is no person at a terminal. Use GitHub Agentic Workflows (`github/gh-aw`) as the concrete integration, not a hypothetical wrapper. Distinguish Pi's native contracts from gh-aw's choices.

## Creative direction

- Brief: Follow one issue through a compiled workflow. The workflow chooses `engine: pi`, a model and tools. Pi runs the model/tool loop without a terminal. The host consumes events and enforces policy. A safe output requests a GitHub change; neither assistant text nor a process exit is proof of publication.
- Story: "Which Submit button?" A hypothetical issue asks why an edit was ambiguous. The agent investigates two matching labels and proposes a precise explanation, not a patch. Show the ambiguous edit as a local counterexample, not a write in a read-only job. End on the distinction between evidence in a log, a proposed comment and an actual GitHub effect.
- Skin: "Two Records": a flat editorial proof sheet with warm paper `#F8F6F1`, white file/conversation cards, ink `#1F2328`, Pi-inspired violet `#6532A5` for the return arrow and burnt orange `#8D4400` only for the rejection. These are talk-specific adaptations of pinned TUI colors, not verified brand swatches. Use the shared Mona Sans and Monaspace fonts. No grid, glow, terminal chrome, product logo or generated imagery.
- Cracktro-ness: A stepped, animated trace should let the audience predict what changes next. Keep navigation keyboard-accessible and provide an equivalent static view with reduced motion.

Bands / storyboard:
- title: Ask how an issue can get an informed reply with nobody at a terminal.
- product: Follow the workflow prompt into a headless Pi invocation. Separate the tool request from its execution and the returned evidence. Compare a final answer with a JSONL event stream.
- control: Interpret session events and completion, distinguish the active history from an optional durable checkpoint, and draw the boundary between local tool permissions and GitHub writes.
- extensibility: Connect hooks, custom tools and packaged skills to workflow policy. Trace inference and MCP separately. Compare the default command with the SDK and RPC drivers a harness builder can choose.
- finale: Follow a proposed `add-comment` back to the triggering issue. Show the permitted and withheld outcomes, not an automatic edit or guaranteed post.

- References: Pi `d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb` (`packages/coding-agent/docs/cli.md`, `json.md`, `sdk.md`, `rpc.md`, agent loop and tool sources). GitHub Agentic Workflows `1fddaf7d74d08f31f881b3ab8f2d012cc15badf8` (`docs/src/content/docs/engines/pi.md`, `docs/src/content/docs/reference/engines/pi.md`, `.github/aw/syntax-engine.md`, `.github/aw/safe-outputs-content.md`). These are separate source snapshots, not a claim that gh-aw installs Pi from that commit.
- Confirmed: The user requested a Pi product explainer and explicitly excluded repository dynamics. Do not publish, deploy, or enable Pages. Image and thumbnail generation are off.
- Inferred: The issue, file contents, traces and reply are illustrative, not a recorded run. Do not dispatch a workflow or imply an action succeeded.
- Acceptance: Viewers can choose print, JSON, SDK or RPC for a host; trace gh-aw's Pi launch and tool loop; interpret a stream without mistaking completion for publication; explain what durable history restores; and identify which component may post the comment.
- Production: Validate the source-backed story, create the visual direction and shell, then author one slide per child task in strict sequence. Refresh slide metadata after each merged slide, run source/story checks, and attempt rendered/browser verification. Report any missing evidence or blocked browser gates; never invent Rank scores or measurements.

## Deployment

Unpublished local workspace member. No public URL or deployment target is authorized.
