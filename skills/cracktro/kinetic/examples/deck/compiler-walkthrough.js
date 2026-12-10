// Cross-file compiler walkthrough: panels split, swap, merge, scroll and zoom while links tie the files together.
(() => {
  const K = window.CracktroKinetic;
  const c = (n, t) => `\x1b[${n}m${t}\x1b[0m`;
  const kw = t => c(35, t), fn = t => c(33, t);
  const main = [
    `${kw("func")} ${fn("Compile")}(path ${kw("string")}) ${kw("error")} {`,
    `  fm, body := ${fn("parseFrontmatter")}(path)`,
    `  wf := ${fn("buildWorkflow")}(fm, body)`,
    `  ${kw("return")} ${fn("writeLock")}(wf)`,
    `}`,
  ];
  const parse = [
    `${kw("func")} ${fn("parseFrontmatter")}(p ${kw("string")}) (FM, ${kw("string")}) {`,
    `  raw := ${fn("readFile")}(p)`,
    `  head, body := ${fn("split")}(raw, "---")`,
    `  fm := ${fn("yamlDecode")}(head)`,
    `  ${fn("validate")}(fm)`,
    `  ${kw("return")} fm, body`,
    `}`,
  ];
  const build = [
    `${kw("func")} ${fn("buildWorkflow")}(fm FM, body ${kw("string")}) WF {`,
    `  wf := WF{Name: fm.Name, On: fm.On}`,
    `  wf.Jobs[${c(32, '"activation"')}] = ${fn("activation")}(fm)`,
    `  wf.Jobs[${c(32, '"agent"')}] = ${fn("agentJob")}(fm, body)`,
    `  ${kw("if")} fm.SafeOutputs != ${kw("nil")} {`,
    `    wf.Jobs[${c(32, '"safe_outputs"')}] = ${fn("safeOutputs")}(fm)`,
    `  }`,
    `  ${kw("return")} wf`,
    `}`,
  ];
  K.slide({
    id: "kinetic-compiler-walkthrough",
    kicker: "Illustrative · compiler tour",
    title: "Following Compile across three files",
    scene: {
      label: "Compile calls parseFrontmatter then buildWorkflow",
      panels: {
        main: K.code({ title: "compile.go", src: main }),
        parse: K.code({ title: "frontmatter.go", src: parse }),
        build: K.code({ title: "workflow.go", src: build }),
      },
      layout: "main",
      beats: [
        { main: { focus: "1-5" }, say: "Compile is three calls." },
        { layout: ["main", "parse"], main: { focus: "2" }, parse: { focus: "1" }, links: [{ from: "main:2", to: "parse:1" }], say: "First, parse the front matter." },
        { parse: { focus: "3-5", zoom: 1.15 }, links: [], say: "Split, decode and validate." },
        { layout: ["main", "build"], main: { focus: "3" }, parse: { zoom: 1 }, build: { focus: "1" }, links: [{ from: "main:3", to: "build:1" }], say: "Then build the jobs." },
        { layout: { cols: ["build", ["main", "parse"]], sizes: [3, 2] }, build: { focus: "5-7", mark: "6" }, main: { focus: null }, parse: { focus: "6" }, links: [{ from: "parse:6", to: "build:1", label: "fm" }], say: "Safe outputs add a job only when declared." },
        { layout: "build", build: { focus: null, mark: null, scroll: 0 }, links: [], say: "One function per stage." },
      ],
    },
  });
})();
