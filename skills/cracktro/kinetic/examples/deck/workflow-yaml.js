// Progressive workflow YAML construction: typed line by line, focused, annotated, then explained beside the code.
(() => {
  const K = window.CracktroKinetic;
  const c = (n, t) => `\x1b[${n}m${t}\x1b[0m`;
  const key = t => c(36, t), str = t => c(32, t);
  const src = [
    `${key("on")}:`,
    `  ${key("issues")}:`,
    `    ${key("types")}: [${str("opened")}]`,
    `${key("permissions")}:`,
    `  ${key("contents")}: ${str("read")}`,
    `${key("tools")}:`,
    `  ${key("github")}:`,
    `    ${key("toolsets")}: [${str("issues")}]`,
    `${key("safe-outputs")}:`,
    `  ${key("add-comment")}:`,
  ];
  K.slide({
    id: "kinetic-workflow-yaml",
    kicker: "Illustrative · gh-aw",
    title: "A workflow, one block at a time",
    scene: {
      label: "Workflow front matter built up block by block",
      panels: {
        yaml: K.code({ title: ".github/workflows/triage.md", src, show: "none" }),
        why: K.text({ title: "Each block answers", items: ["When does it run?", "What may it read?", "Which tools can it call?", "What may it write?"], show: "none" }),
      },
      layout: "yaml",
      beats: [
        { yaml: { show: "1-3", type: true }, say: "The trigger: a new issue." },
        { yaml: { show: "1-5", focus: "4-5", type: true }, note: { at: "yaml:4-5", text: "Read-only by default" }, say: "Permissions stay read-only." },
        { yaml: { show: "1-8", focus: "6-8", type: true }, note: null, say: "Tools are allow-listed." },
        { yaml: { show: "all", focus: "9-10", type: true }, note: { at: "yaml:9-10", text: "Writes go through safe outputs" }, say: "Writes are requested, not performed." },
        { layout: { cols: ["yaml", "why"], sizes: [3, 2] }, note: null, yaml: { focus: null }, why: { show: "all" }, links: [{ from: "why:1", to: "yaml:1-3" }, { from: "why:4", to: "yaml:9-10" }], say: "Four blocks, four questions." },
      ],
    },
  });
})();
