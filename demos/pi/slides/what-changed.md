### Check what GitHub returned {#what-changed}

#### Summary

Pi proposes a reply to the hypothetical “Which Submit button?” issue. No file changes and nothing is posted. An output_id confirms that gh-aw recorded a request. Even a successful preview creates no comment. To confirm a post, check the separate writer’s successful GitHub response for the new comment’s ID and link.

#### Keywords

headless Pi, gh-aw, add_comment, output_id, staged preview, Unified Agent Session, safe_output.execution, commentId, issues.createComment, GitHub issue

#### Captions

- What would we tell the reporter who asked, “Which Submit button?”
- Both labels say Submit. Match the login field as well as its value. That’s our proposed reply. We didn’t edit the file or post a comment.
- Suppose gh-aw gives us a receipt. Can the reporter see the reply?
- The receipt only means gh-aw recorded the request. Even the separate writer can return success for a staged preview. That posts nothing.
- So what would prove the reply reached GitHub?
- Check the writer’s result. If GitHub creates the comment on that issue, it returns the comment’s ID and a link to it.

#### Steps

- Trace the upper branch. A staged preview returns success: true and staged: true without creating a comment.
- Trace the alternative lower branch. If the authorized writer creates the issue comment, the result includes its ID and link. The example stops at the proposal.

#### Reading

[
  {"type":"text","text":"In the hypothetical issue “Which Submit button?”, labels.yml contains login: \"Submit\" and signup: \"Submit\". Pi’s edit tool would need unique oldText. Pi proposes: “Both labels say Submit. Match the login field as well as its value.” The example changes no files and posts nothing."},
  {"type":"text","text":"The gh-aw workflow sets safe-outputs.add-comment to target: triggering and max: 1. Only the separate, authorized safe-output job can post a reply here, at most one on the issue that triggered this run. The add_comment tool’s output_id acknowledges recording the request. It is not a GitHub comment ID."},
  {"type":"text","text":"The fork compares two possible handler results, not consecutive actions. Upper branch: a preview returns success: true and staged: true. It does not call GitHub to create a comment. Lower branch: if the writer successfully calls githubClient.rest.issues.createComment, GitHub returns id and html_url. The handler returns success: true with commentId and url. Check that these identify the reply on the intended issue."},
  {"type":"text","text":"In gh-aw’s Unified Agent Session (UAS), safe_output.request identifies a request, not a write. Inspect safe_output.execution for status and staged. A preview has status: staged, distinct from the handler’s success: true. The execution event can include a resource URL but need not include one. Check the writer’s actual result for the comment ID and link, not Pi’s agent_end or exit code."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:matching-buttons
composition: single
animation: staged-transition
devices: direct-labels, predict-reveal

#### Bibliography

- ref: pi-source
  role: implementation
  claim: The edit tool requires oldText to match uniquely in the original file. The two Submit labels are illustrative.
  locator: lines 22-25
  note: packages/coding-agent/src/core/tools/edit.ts
- ref: gh-aw-source
  role: implementation
  claim: Safe outputs provide a write path separate from the read-only agent job.
  locator: line 7
  note: .github/aw/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: A permission-controlled job handles permitted requests. Configured actions need not run.
  locator: lines 8-14
  note: docs/src/content/docs/reference/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: The workflow enforces target and can cap add-comment with max. The example chooses triggering and one. The output_id acknowledges recording, not execution.
  locator: lines 32-35
  note: .github/aw/safe-outputs.md
- ref: gh-aw-source
  role: implementation
  claim: The add_comment handler checks its target configuration and invocation context.
  locator: lines 2475-2492
  note: actions/setup/js/safe_outputs_handlers.cjs
- ref: gh-aw-source
  role: implementation
  claim: The tool records a request and returns a success response with a temporary reference, not a GitHub comment.
  locator: lines 2543-2565
  note: actions/setup/js/safe_outputs_handlers.cjs
- ref: gh-aw-source
  role: implementation
  claim: The submission wrapper adds the recorded output_id to the tool response.
  locator: lines 89-115
  note: actions/setup/js/safe_output_submission.cjs
- ref: gh-aw-source
  role: implementation
  claim: The writer resolves the configured target before attempting a comment.
  locator: lines 670-703
  note: actions/setup/js/add_comment.cjs
- ref: gh-aw-source
  role: implementation
  claim: The staged handler returns success and staged without posting. The result for a created comment instead includes commentId and url.
  locator: lines 841-860
  note: actions/setup/js/add_comment.cjs
- ref: gh-aw-source
  role: implementation
  claim: For a new comment on an issue, the writer passes the response from issues.createComment to recordComment.
  locator: lines 970-982
  note: actions/setup/js/add_comment.cjs
- ref: gh-aw-source
  role: implementation
  claim: Unified Agent Session distinguishes safe_output.request from safe_output.execution. The execution event includes status and staged, with an optional resource URL.
  locator: lines 1142-1143
  note: docs/src/content/docs/specs/unified-agent-session-specification.md

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json
docs: references/gh-aw.json

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: e94e5b271e1d
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Four equal cards bury the short violet return arrow. The hypothetical retry is qualified and the caption adds that uniqueness cannot prove intent.
fix: Return-arrow trace: loop the rejection beside frozen Submit lines, then branch to a dashed optional login-only diff. Title: A rejected edit changes the conversation, not the file.
