### Package resources; select instructions {#skills-and-packages}

#### Summary

At startup Pi advertises configured skills by name, description and path, not their full instructions. The model may read SKILL.md when relevant, but may miss a skill; /skill:name explicitly expands its instructions. Prompt templates are reusable Markdown slash commands expanded into text before the agent processes it, with argument substitution. Pi packages distribute extensions, skills, prompts and themes through conventional directories or paths in the package.json pi manifest. Skills and templates supply instruction text; extensions are executable code. Project trust controls protected project resources, not tool permissions or sandboxing.

#### Keywords

skills, SKILL.md, skill commands, prompt templates, slash commands, packages, project trust, extensions, resource discovery

#### Captions

- How does Pi make a skill available without putting all its instructions in context?
- At startup it advertises the skill's name, description and path. The model may read SKILL.md when needed, but can miss it; /skill:name explicitly expands it.
- How is a prompt template different?
- Its Markdown becomes a reusable slash command. Pi substitutes arguments and expands the text before agent processing.
- How are these resources shared?
- A Pi package can distribute extensions, skills, prompts and themes using conventional directories or explicit package.json pi paths.
- Does trusting a project sandbox its resources?
- No. Skills and templates are instructions, while extensions are code. Review project resources; trust does not restrict tool access or the process's OS permissions.

#### Reading

[
  {"type":"text","text":"Comparison diagram with two rows and columns for selection and what enters the run. Skill: at startup the name, description and path are advertised to the model. The model may read SKILL.md on demand; /skill:name explicitly expands the instructions. A model can miss a relevant skill."},
  {"type":"text","text":"Prompt template: a slash command selects reusable Markdown, with optional argument substitution. Pi expands it into prompt text before agent processing."},
  {"type":"text","text":"A package distributes extensions, skills, prompts and themes using conventional directories or package.json pi paths. Skills and templates are instruction text; extensions are executable code. Project resource trust is not a sandbox: enabled tools retain the Pi process's operating-system permissions."}
]

#### Visualization

slide-type: diagram
techniques: custom:resource-comparison
composition: juxtaposed
animation: none
devices: direct-labels

#### Bibliography

- ref: pi-source
  role: implementation
  claim: At startup Pi advertises each configured skill's name, description and path; a model may fail to load a relevant skill, and /skill:name explicitly loads its instructions.
  locator: lines 41-53
  note: packages/coding-agent/docs/skills.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Project skills may instruct the model to run scripts or modify files; review unfamiliar skills and supporting files before granting project trust.
  locator: lines 57-65
  note: packages/coding-agent/docs/skills.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Prompt templates turn Markdown files into reusable slash commands.
  locator: lines 1-5
  note: packages/coding-agent/docs/prompt-templates.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: The template filename becomes the command name.
  locator: lines 19-23
  note: packages/coding-agent/docs/prompt-templates.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Pi expands templates before the resulting text enters the agent; templates support argument substitutions.
  locator: lines 36-47
  note: packages/coding-agent/docs/prompt-templates.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Packages distribute extensions, skills, prompts and themes using conventional directories or explicit paths under the pi key in package.json.
  locator: lines 1-5
  note: packages/coding-agent/docs/packages.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Pi discovers resources from conventional directories or an explicit pi manifest with paths and globs.
  locator: lines 46-76
  note: packages/coding-agent/docs/packages.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Project packages load after project trust is resolved; packages can execute extension code and contain skills that instruct the model to run programs.
  locator: lines 19-23
  note: packages/coding-agent/docs/packages.md in the pinned source snapshot.
- ref: pi-source
  role: implementation
  claim: Project trust controls most project settings and resources, not what tool calls can access; enabled tools use the Pi process's operating-system permissions.
  locator: lines 27-33
  note: packages/coding-agent/docs/security.md in the pinned source snapshot. Trust is not a complete startup boundary.

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 1645903e9d7f
docs: demos/pi/references/pi.json

#### Rank

total: 53
scores: thesis 2, arc 2, focus 1, encoding 2, evidence 2, voice 1, memorability 0
fingerprint: 8c38fe4fddb2
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: A prose table and package footnote make the audience read three mechanisms at once. The captions mostly repeat the cells, and the distinction between shipping and loading is hard to see.
fix: Cutaway and progressive reveal: unpack a skill and template, show only the skill tag in context at startup, then unfold the full instructions on /skill:name. Title: Shipping a skill does not put its instructions in context.
