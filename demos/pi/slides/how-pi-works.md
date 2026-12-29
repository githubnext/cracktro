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

#### Evidence

verified: d5c6ac060b2949b62a0ff274da7e27fb10ed0cbb 2026-12-29
docs: references/pi.json

#### Rank

total: 63.6
scores: thesis 2, arc 3, focus 2, encoding 1, evidence 2, voice 2, memorability 1
fingerprint: d5000565df9e
review: 51d9f381-4e83-4faf-b432-ed9e729274c0
rubric: 3
ranked: 2026-12-29
why: Proposes and Executes distinguish the owners, but two competing cards and a detached violet arrow never show the promised failed edit. Only narration calls it hypothetical.
fix: Direct labels: connect a hypothetical rejected edit to a closed result loop. Title: The model requests an edit; Pi runs the tool.
