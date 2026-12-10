// Safe-output request and execution: the agent's JSON travels to a separate job that holds write permission.
(() => {
  const K = window.CracktroKinetic;
  const c = (n, t) => `\x1b[${n}m${t}\x1b[0m`;
  const k = t => c(36, `"${t}"`), s = t => c(32, `"${t}"`);
  const out = [
    "{",
    `  ${k("type")}: ${s("add_comment")},`,
    `  ${k("item_number")}: 42,`,
    `  ${k("body")}: ${s("Thanks! Labelled bug.")}`,
    "}",
  ];
  K.slide({
    id: "kinetic-safe-outputs",
    kicker: "Illustrative · safe outputs",
    title: "The agent asks; a separate job acts",
    scene: {
      label: "Safe-output request carried from the agent job to the GitHub API",
      panels: {
        req: K.code({ title: "safe-outputs.jsonl", src: out, show: "none" }),
        flow: K.diagram({
          title: "Jobs",
          nodes: [
            { id: "agent", label: "agent", sub: "read-only" },
            { id: "detect", label: "threat detection", sub: "scan" },
            { id: "safe", label: "safe_outputs", sub: "issues: write" },
            { id: "api", label: "GitHub API", sub: "POST comment" },
          ],
          edges: [["agent", "detect"], ["detect", "safe"], ["safe", "api"]],
          direction: "column",
        }),
        log: K.trace({ title: "Run log", items: [], show: "all" }),
      },
      layout: { cols: ["req", "flow"], sizes: [3, 2] },
      beats: [
        { req: { show: "all", type: true }, flow: { show: ["agent"], lit: ["agent"] }, say: "The agent writes a request, not an API call." },
        { req: { focus: "2" }, flow: { show: ["agent", "detect"], lit: ["detect"] }, transfer: [{ from: "req:2", to: "flow:detect", text: "add_comment" }], say: "Threat detection scans it first." },
        { req: { focus: null }, flow: { show: ["agent", "detect", "safe"], lit: ["safe"] }, transfer: [{ from: "flow:detect", to: "flow:safe", text: "approved" }], note: { at: "flow:safe", text: "Only this job can write" }, say: "Only the safe-outputs job holds write permission." },
        { layout: { cols: ["req", ["flow", "log"]], sizes: [1, 1] }, note: null, flow: { show: "all", lit: ["api"] }, log: { items: [{ t: "12.4s", text: "POST /issues/42/comments", kind: "info" }, { t: "12.7s", text: "201 Created", kind: "ok" }], focus: "2" }, links: [{ from: "req:4", to: "log:2", label: "body" }], say: "It performs the request and logs the result." },
      ],
    },
  });
})();
