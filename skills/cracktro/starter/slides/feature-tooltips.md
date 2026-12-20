### A person writes the agent's limits first {#feature-tooltips}

#### Notes

illustrative

#### Summary

Before an agent runs, a person has already written its limits: an illustrative flow fills one real gh-aw workflow file with the lines that name its engine, keep it read-only and send every write through safe outputs, so its work leaves only as a pull request a maintainer outside the file receives. Every node is a tooltip or evidence button that opens the explanation or verbatim lines behind it.

#### Keywords

tooltip, explain, click, node, halo, show evidence, aw.agent, aw.box, developer, coding agent, pull request, maintainer, workflow file, permissions, read only, safe outputs, engine, limits

#### Captions

- Who sets an agent's limits: the agent itself, or the person who writes its workflow?
- The person. Before it runs, one file already names the agent and lets it read the repository, but not change it.
- So how does its work get out?
- Through a single door: the agent holds no write token, and only the outputs the file lists, here a pull request, get out.
- And I have to take that on trust?
- You don't. Click any node and read the line that bounds it.

#### Reading

[
  {"type":"text","text":"An illustrative flow built around a real gh-aw workflow file, daily-doc-updater.md. A developer writes the file. Lines 41 and 42 name the agent's engine, Codex. Lines 8 and 9 give it read-only permissions on the repository's contents. Lines 23 and 24 list its safe output, create-pull-request: the agent holds no write token, so every write goes through safe outputs, and its work leaves the file as a pull request. That pull request reaches a maintainer, outside the file, who owns the repository. The developer and maintainer open a short explanation of their role; the agent, the lock and the pull request open the verbatim workflow lines behind them."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow, hierarchy
narrative-pattern: accumulation, journey
techniques: flow-diagram, code-listing, custom:file-boundary
composition: single
animation: progressive-reveal
devices: evidence-drill, annotation, highlight, direct-labels
continuity: the person who decides in #feature-sound-and-skins now writes the agent's limits before it runs

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 11bac01781d3
rubric: 1
ranked: 2026-12-08
why: Clear 4-step arc (empty file → engine → read-only → safe-outputs PR as Peak → maintainer), backed by real pinned workflow lines. But the boundary never visibly stops anything, so the limit is asserted, not shown. At the last step nothing is dimmed and green covers the labels, wires, file edge and note. Its 'a person decides' theme and boundary look echo #feature-sound-and-skins and #feature-stage.
fix: slide-patterns.md 'Boundary map with travelling packets' + 'Code ↔ consequence split' (visual-language.md highlight): at the Peak, bounce a direct-push packet off the file edge while the PR passes the single door, and dim the earlier line chips; title "The agent can't push; its only way out is a pull request"
