// Agent execution with runtime events: each prompt line lights the stage it reaches and appends a timed event.
(() => {
  const K = window.CracktroKinetic;
  const c = (n, t) => `\x1b[${n}m${t}\x1b[0m`;
  K.slide({
    id: "kinetic-agent-execution",
    kicker: "Illustrative · runtime",
    title: "From prompt to runtime events",
    scene: K.codeToExecution({
      label: "Agent run with synchronized events",
      code: {
        title: "triage.md (prompt)",
        src: [
          c(1, "# Triage"),
          "Read the new issue.",
          "Search for duplicates.",
          "Pick one label.",
          "Draft a short reply.",
        ],
      },
      stages: [
        { id: "start", label: "Activation", sub: "checks" },
        { id: "read", label: "issue_read", sub: "MCP tool" },
        { id: "search", label: "search_issues", sub: "MCP tool" },
        { id: "emit", label: "safe output", sub: "add-comment" },
      ],
      edges: [["start", "read"], ["read", "search"], ["search", "emit"]],
      steps: [
        { lines: "1", stage: "start", event: { t: "0.0s", text: "agent started", kind: "info" }, say: "Activation hands the prompt to the agent." },
        { lines: "2", stage: "read", event: { t: "1.8s", text: "issue_read #42", kind: "tool" }, packet: "#42", say: "It reads the issue." },
        { lines: "3", stage: "search", event: { t: "4.1s", text: "search_issues → 0 dupes", kind: "tool" }, say: "It searches for duplicates." },
        { lines: "4-5", stage: "emit", event: { t: "9.6s", text: "add-comment requested", kind: "ok" }, packet: "comment", say: "It requests a comment; it never posts directly." },
      ],
    }),
  });
})();
