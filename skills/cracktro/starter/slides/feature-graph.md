### Draw thousands of nodes, live {#feature-graph}

#### Summary

The real dependency graph of github/gh-aw's Go code, 1,937 files and 11,120 call dependencies extracted with gopls (lsp.md), laid out ahead of time by the vendored MSAGL engine and drawn by Cracktro's own WebGL viewer; each step follows one gh aw compile through the same graph along real call edges: from the CLI's main.go down the 711-file cli package to compileWorkflowFile, into pkg/parser to validate the frontmatter, through CompileWorkflowData in the 839-file workflow package to buildJobs, out to one builder per job, and finally to the .lock.yml that compiler.go writes and compile_validation.go checks.

The spatial overview uses an illustrative network icon before the live graph is entered; it is not a map of the actual dependencies.

#### Keywords

graph, network, msagl, layout, webgl, svg, worker, precomputed, dependencies, massive, graph.js

#### Captions

- This is gh-aw's Go code: nearly two thousand files and eleven thousand dependencies between them. Laid out ahead of time, and drawn live.
- Now run gh aw compile. Main hands off to the compile orchestrator, which walks every Markdown workflow.
- First it parses: the frontmatter is read and validated against the workflow schema.
- Then it compiles: the workflow package generates the Actions YAML and assembles its jobs.
- One builder per job: the role check, activation, the agent itself and the safe outputs.
- Finally the lock file is written, read back and checked, action pins and all.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: flow, hierarchy
narrative-pattern: overview-to-detail
techniques: network-graph
composition: single
animation: semantic-zoom, staged-transition
devices: highlight, annotation
continuity: the queue in #feature-simulation showed one system over time; this graph shows how the files of one real codebase, gh-aw, depend on each other
