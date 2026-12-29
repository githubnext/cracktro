### Headless Pi in GitHub Agentic Workflows {#how-pi-works}

#### Summary

In a hypothetical GitHub issue, two forms have a Submit button. A GitHub Agentic Workflows (gh-aw) prompt asks headless Pi to explain why an edit that targets “Submit” is ambiguous. Pi can propose an issue comment without opening a terminal UI; posting it is a separate safe output.

#### Keywords

Pi, headless, GitHub Agentic Workflows, GitHub Actions, gh-aw, prompt, issue comment, safe outputs

#### Captions

- Imagine a reporter asks why an edit couldn’t pick the right Submit button. Who can investigate when nobody is at the keyboard?
- The workflow gives Pi, a coding agent, a prompt instead of opening an interactive terminal. We want an explanation for the reporter, not a patch.
- Does that mean the agent needs permission to post on GitHub?
- No. With GitHub Agentic Workflows, or gh-aw, we can keep the agent job read-only. Posting would go through a separate safe output.

#### Steps

- Reveal a proposed comment explaining that the label matches both buttons. Neither button changes and nothing is posted.

#### Reading

[
  {"type":"text","text":"How can Pi, a coding agent, draft an issue comment without a terminal? In this hypothetical example, a GitHub issue asks “Which Submit button?” The login form and sign-up form each have a button labeled Submit."},
  {"type":"text","text":"GitHub Agentic Workflows (gh-aw) gives headless Pi the prompt “Explain why the edit was ambiguous.” What would you tell the issue author? Proposed comment: “Submit” matches both forms, so the edit had two targets. This is not a recorded run. No comment is posted. A workflow could use the add-comment safe output for that separate write."}
]

#### Visualization

slide-type: title
techniques: custom:matching-buttons
composition: single
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi can accept a prompt without opening its interactive terminal UI.
  locator: lines 23-53
  note: packages/coding-agent/docs/cli.md describes several interfaces. The example does not specify which one gh-aw uses.
- ref: gh-aw-source
  role: implementation
  claim: GitHub Agentic Workflows supports Pi as an engine with access to safe outputs.
  locator: lines 18-57
  note: .github/aw/syntax-engine.md, specifically lines 18 and 57 in the pinned source snapshot.
- ref: gh-aw-source
  role: implementation
  claim: Safe outputs are the write path for workflows that keep the main agent job read-only.
  locator: lines 5-7
  note: .github/aw/safe-outputs.md in the pinned source snapshot.
- ref: gh-aw-source
  role: implementation
  claim: The add-comment safe output can create a comment on an issue.
  locator: line 189
  note: .github/aw/safe-outputs-content.md in the pinned source snapshot.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 7dbe737531c1
docs: demos/pi/references/gh-aw.json
docs: demos/pi/references/pi.json
