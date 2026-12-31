---
title: "Headless Pi in GitHub Agentic Workflows"
description: "Trace a GitHub issue through gh-aw, Pi's headless tool loop and a checked comment proposal."
category: "How it works"
tags: Pi, headless, GitHub Actions, gh-aw, Unified Agent Session, UAS, MCP, safe outputs, SDK, RPC
page: demos/pi
pages: on
url: https://githubnext.github.io/cracktro/demos/pi/
social-image: https://githubnext.github.io/cracktro/demos/pi/og.png
social-image-alt: "Headless Pi in GitHub Agentic Workflows: trace an issue through a model, tools and a safe GitHub comment."
audience: "Developers building headless agent harnesses and integrating Pi with GitHub Agentic Workflows."
imageGeneration: off
thumbnailGeneration: on
visualization: editorial
---

# Headless Pi in GitHub Agentic Workflows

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
- control: Follow a Pi tool call into gh-aw's Unified Agent Session (UAS). Distinguish this audit trace from a durable conversation checkpoint and from evidence that a GitHub write succeeded.
- extensibility: Connect hooks, custom tools and packaged skills to workflow policy. Trace inference and MCP separately. Compare the default command with the SDK and RPC drivers a harness builder can choose.
- finale: Follow a proposed `add-comment` back to the triggering issue. Show the permitted and withheld outcomes, not an automatic edit or guaranteed post.

- References: Pi `d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb` (`packages/coding-agent/docs/cli.md`, `json.md`, `sdk.md`, `rpc.md`, agent loop and tool sources). GitHub Agentic Workflows `1fddaf7d74d08f31f881b3ab8f2d012cc15badf8` (`docs/src/content/docs/engines/pi.md`, `docs/src/content/docs/reference/engines/pi.md`, `.github/aw/syntax-engine.md`, `.github/aw/safe-outputs-content.md`). These are separate source snapshots, not a claim that gh-aw installs Pi from that commit.
- Confirmed: The user requested a Pi product explainer, explicitly excluded repository dynamics, and enabled this deck for the workspace's GitHub Pages gallery. Image and thumbnail generation are off.
- Inferred: The issue, file contents, traces and reply are illustrative, not a recorded run. Do not dispatch a workflow or imply an action succeeded.
- Acceptance: Viewers can choose print, JSON, SDK or RPC for a host; trace gh-aw's Pi launch and tool loop; interpret a stream without mistaking completion for publication; explain what durable history restores; and identify which component may post the comment.
- Production: Validate the source-backed story, create the visual direction and shell, then author one slide per child task in strict sequence. Refresh slide metadata after each merged slide, run source/story checks, and attempt rendered/browser verification. Report any missing evidence or blocked browser gates; never invent Rank scores or measurements.

## Worked example: why did the login edit fail?

For the short version, open `#how-pi-works&tour=gh-aw` or choose **Headless Pi:
from issue to reply** in the slide map. The full talk adds the local matching
example, branch history and an extended look at writing Pi extensions.

The issue reports two fields, `login: "Submit"` and `signup: "Submit"`. The task
is to **explain** the failed edit, not to try it again. This is an illustrative
fragment of the workflow's Markdown frontmatter, not a deployed workflow:

```yaml
on:
  issues:
    types: [opened]
engine: pi
model: copilot/auto
tools:
  edit: false
  bash: false
  cli-proxy: false
safe-outputs:
  add-comment:
    target: triggering
    max: 1
```

The Markdown body supplies the task: *Read the two labels. Explain why matching
just the text was ambiguous. Propose one reply on this issue; don't edit files.*
The [workflow author](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/docs/src/content/docs/engines/pi.md#L18-L43)
chooses triggers, inference access, read permissions and tools before compiling
the Markdown into an Actions lock file. `engine` selects the harness; `model`
selects inference. The example omits provider setup and job permissions.

1. **Start the process.** On the ordinary ephemeral CLI path, gh-aw pipes
   `user.txt` to `pi --print --mode json --no-session --no-approve` and appends
   system instructions separately. This is an abbreviated command: the
   [launcher](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/pkg/workflow/pi_engine.go#L613-L630)
   also loads managed extensions, including tool policy and MCP. One invocation
   can contain many model turns. `--no-session` does not erase in-run context.
2. **Read the evidence.** A model might ask Pi to read the labels. Match
   `tool_execution_start` to `tool_execution_end` by `toolCallId`, then inspect
   `isError` and the result. Both labels say “Submit”, so `Submit` alone cannot
   identify the login line. Here the agent needs only a read, not the edit tool.
   Pi's [JSON protocol](https://github.com/earendil-works/pi/blob/d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb/packages/coding-agent/docs/json.md#L13-L48)
   reserves stdout for records. The gh-aw launcher combines stderr with stdout
   for its log, so its [parser](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/actions/setup/js/parse_pi_log.cjs#L46-L65)
   also accounts for diagnostics, malformed records and process exit.
3. **Propose a reply.** “Both labels say Submit. Match the login field as well
   as its value.” A model response containing those words is not a GitHub
   comment. The `add_comment` tool records a request. Its
   [`output_id`](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/.github/aw/safe-outputs.md#L32-L35)
   identifies that request, not a published comment.
4. **Check the effect.** A [separate job](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/docs/src/content/docs/reference/safe-outputs.md#L8-L14)
   handles permitted requests. The workflow fixes the destination and caps it
   at one comment. Check the writer's result, not `agent_end`, to establish
   whether the reply appeared. A later run restoring conversation history
   must still check for prior effects before repeating work.

## Follow one read through the Unified Agent Session (UAS)

Use `#steer-the-run&tour=gh-aw` for this part of the example. Ask the audience:
**Did Pi read the two labels twice, or are we seeing the same call twice?**

Pi emits the [start of a tool call](https://github.com/earendil-works/pi/blob/d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb/packages/agent/src/agent-loop.ts#L551-L559)
and gives its [end event and result message](https://github.com/earendil-works/pi/blob/d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb/packages/agent/src/agent-loop.ts#L922-L945)
the same `toolCallId`. gh-aw's [Pi adapter](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/actions/setup/js/pi_session.cjs#L288-L331)
reconciles repeated observations within the same agent and conversation. For
one illustrative `read`, the [mapping](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/actions/setup/js/pi_session.cjs#L539-L562)
looks like this:

| Pi event | Unified event | What to inspect |
| --- | --- | --- |
| `tool_execution_start` | `tool.execution_start` | `args` becomes `data.input`; keep `toolCallId`. |
| `tool_execution_end` | `tool.execution_complete` | `result` becomes `data.output`; `isError: true` means `data.success: false`. |

The `toolResult` message feeds the next model turn. It is not another read.
The [agent artifact](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/docs/src/content/docs/reference/engines/pi.md#L59-L63)
keeps the native `pi-streaming.jsonl` and normalized `agent-session.jsonl`.
The conclusion job combines agent events with other workflow evidence, including
safe outputs. Find the [unified agentic session](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/docs/src/content/docs/reference/artifacts.md#L360-L364)
in `usage/aw_session.jsonl` or, where supported, as `uas.jsonl`. This lets
`gh aw audit` inspect a run even when Pi kept no resumable session file.

For the proposed reply, distinguish [`safe_output.request` from
`safe_output.execution`](https://github.com/github/gh-aw/blob/1fddaf7d74d08f31f881b3ab8f2d012cc15badf8/docs/src/content/docs/specs/unified-agent-session-specification.md#L1142-L1143).
Check the handler's `status` and `staged` fields. A staged comment is a preview,
not a published reply.

## Deployment

Unpublished local workspace member. No public URL or deployment target is authorized.
