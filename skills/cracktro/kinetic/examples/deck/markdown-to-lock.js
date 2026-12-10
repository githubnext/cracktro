// Markdown workflow compiled to its lock file: input-to-output preset, then a before-to-after morph of one edit.
(() => {
  const K = window.CracktroKinetic;
  const c = (n, t) => `\x1b[${n}m${t}\x1b[0m`;
  const md = [
    c(90, "---"),
    `${c(36, "on")}: issues`,
    `${c(36, "safe-outputs")}:`,
    `  ${c(36, "add-comment")}:`,
    c(90, "---"),
    c(1, "# Triage"),
    "Label the issue and reply",
    "with a short summary.",
  ];
  const lock = [
    `${c(36, "name")}: Triage`,
    `${c(36, "on")}: { ${c(36, "issues")}: {} }`,
    `${c(36, "jobs")}:`,
    `  ${c(36, "activation")}: ...`,
    `  ${c(36, "agent")}:`,
    `    ${c(36, "permissions")}: { ${c(36, "contents")}: read }`,
    `    ${c(36, "steps")}: [ prompt, engine ]`,
    `  ${c(36, "safe_outputs")}:`,
    `    ${c(36, "needs")}: agent`,
    `    ${c(36, "permissions")}: { ${c(36, "issues")}: write }`,
  ];
  K.slide({
    id: "kinetic-markdown-to-lock",
    kicker: "Illustrative · gh-aw compile",
    title: "Markdown in, Actions YAML out",
    scene: K.inputToOutput({
      label: "triage.md compiled to triage.lock.yml",
      input: { title: "triage.md", src: md },
      output: { title: "triage.lock.yml", src: lock },
      via: "gh aw compile",
      steps: [
        { from: "2", to: "2", say: "The trigger carries over." },
        { from: "6-8", to: "5-7", label: "prompt", say: "The body becomes the agent job's prompt." },
        { from: "3-4", to: "8-10", label: "write", say: "Safe outputs become a separate job with write access." },
      ],
    }),
  });
})();
