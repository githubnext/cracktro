### gh-aw sets Pi’s limits before launch {#before-the-call}

#### Summary

An issue asks why a login edit failed. The workflow’s Markdown body asks Pi to read both “Submit” labels, explain the ambiguity and propose a reply, not retry the edit. The author selects the Pi harness and Copilot inference separately, grants read access to the issue and repository, disables native edits and Bash, and limits the safe output to one comment on the triggering issue. A separate job handles permitted requests. Compile the configured workflow with `gh aw compile` and commit the Markdown and generated `.lock.yml` before an issue opens. This illustrative adaptation omits provider setup and job permissions. It is neither a runnable workflow nor a recorded run.

#### Keywords

gh-aw, workflow Markdown, issues opened, engine pi, copilot/auto, tool restrictions, safe outputs, add-comment, gh aw compile, Actions lock file

#### Captions

- The issue says the login edit failed. Are we asking Pi to try again?
- No. The Markdown asks why “Submit” was ambiguous. Give Pi read access to the issue and both labels.
- If we chose Pi, why does the workflow also name Copilot?
- Pi runs the tool loop. Copilot routes inference. The workflow disables native edits and Bash, so we also turn off the CLI proxy.
- How can Pi answer the issue without write access?
- It can request one comment on that issue. A separate job decides whether to post it.
- What turns this fragment into an Actions job?
- Supply permissions and provider access, compile with gh aw compile, then commit the Markdown and lock file. A new issue can trigger the job. This isn’t a recording.

#### Steps

- Separate `engine: pi`, the harness, from `model: copilot/auto`, the inference route.
- Show why the investigation keeps read access but disables native edit and write, Bash and the CLI proxy.
- Constrain `add-comment` to the triggering issue and at most one comment, not a guaranteed post.
- Trace the Markdown through `gh aw compile` to `.lock.yml` and the Actions job triggered when an issue opens.

#### Reading

[
  {"type":"text","text":"The Markdown body supplies the task: read the login and signup labels. Explain why matching only “Submit” was ambiguous. Propose a reply on this issue. Do not retry the edit."},
  {"type":"table","caption":"Illustrative gh-aw frontmatter and its consequences","columns":["Configuration","Meaning"],"rows":[["on: issues: types: [opened]","An issue opening can trigger the workflow. Give the job read access to issues and repository contents."],["engine: pi","Pi runs the headless tool loop."],["model: copilot/auto","Copilot routes inference and chooses the model."],["tools: edit: false","Disable Pi’s native edit and write tools."],["bash: false and cli-proxy: false","Disabling Bash requires disabling the CLI proxy too."],["safe-outputs: add-comment: target: triggering, max: 1","Request at most one comment on the issue that triggered this run. A separate job handles permitted requests. No post is guaranteed."]]},
  {"type":"text","text":"This example omits provider setup and job permissions. It is not runnable as shown or a recorded run. With setup complete, run gh aw compile and commit both the Markdown and the generated .lock.yml. GitHub Actions can then start the job when a new issue opens."}
]

#### Visualization

slide-type: code
techniques: code-listing, flow-diagram
composition: sequential
animation: progressive-reveal
devices: annotation, highlight, direct-labels

#### Bibliography

- ref: gh-aw-source
  role: implementation
  claim: The author configures read permissions, Pi as engine and copilot/auto as model, then compiles and commits both Markdown and the generated lock file.
  locator: lines 18-43
  note: docs/src/content/docs/engines/pi.md uses a daily report. The issue investigation here adapts its structure, omitting provider setup and job permissions.
- ref: gh-aw-source
  role: implementation
  claim: An issues trigger can select opened as its event type.
  locator: lines 96-101
  note: .github/aw/triggers.md lists several event types. This example selects only opened.
- ref: gh-aw-source
  role: implementation
  claim: The Markdown body supplies the prompt. Frontmatter changes require recompilation, whereas plain body text can change at runtime.
  locator: lines 11-41
  note: .github/aw/workflow-editing.md describes the source and .lock.yml relationship.
- ref: gh-aw-source
  role: implementation
  claim: With the gateway, copilot/auto delegates model selection. Disabling Bash requires disabling the CLI proxy, and edit false disables both native edit and write.
  locator: lines 17-41
  note: docs/src/content/docs/reference/engines/pi.md, particularly lines 17, 27 and 40-41.
- ref: gh-aw-source
  role: implementation
  claim: The add-comment safe output supports a triggering target and a maximum of one comment.
  locator: lines 189-203
  note: .github/aw/safe-outputs-content.md documents the defaults made explicit here.
- ref: gh-aw-source
  role: implementation
  claim: The agent requests a GitHub operation. A separate permission-controlled job executes permitted requests.
  locator: lines 8-14
  note: docs/src/content/docs/reference/safe-outputs.md distinguishes requests from execution.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 8881796cee9b
docs: demos/pi/references/gh-aw.json

#### Rank

total: 65.2
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 2, voice 2, memorability 1
fingerprint: d2a48086b18b
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The YAML makes the tool restrictions concrete, but four paragraphs beside a listing and a separate compile chain compete. The predictable code-and-gloss layout buries the split between proposing and posting.
fix: Use a flow diagram with a read-only Pi lane, a blocked patch path and one comment request crossing into a separate posting job. Pin the relevant YAML to each boundary. Title: gh-aw lets Pi propose a reply, not post it.
