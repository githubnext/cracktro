window.CracktroDeck.slide({
  id: "fastlane-flow",
  scope: true,
  graph: {
    signals: {
      commit: { duration: 300 },
      test: { delay: 250, duration: 350 },
      execute: { delay: 550, duration: 300 },
      run: { delay: 800, duration: 300 },
      background: { delay: 1050, duration: 450 },
    },
  },
  css: `
    .fl-slide { display:grid; grid-template-rows:auto 1fr auto; gap:22px;
      padding:72px 100px 64px; color:var(--threshold-ink); }
    .fl-kicker { margin:0 0 12px; color:var(--threshold-signal); font:700 21px/1.2 var(--sans);
      text-transform:uppercase; letter-spacing:.09em; }
    .fl-slide h1 { margin:0; font:700 60px/1.08 var(--display); }
    .fl-sub { margin:12px 0 0; color:var(--threshold-muted); font:500 24px/1.3 var(--sans); }
    .fl-graphic { width:100%; height:100%; min-height:0; }
    .fl-graphic .box { fill:var(--threshold-paper); stroke:var(--threshold-signal); stroke-width:2.5; }
    .fl-graphic .background { fill:var(--threshold-panel); stroke:var(--threshold-caution); stroke-width:2.5; }
    .fl-graphic .line { fill:none; stroke:var(--threshold-signal); stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
    .fl-graphic .backline { stroke:var(--threshold-caution); stroke-dasharray:8 7; }
    .fl-graphic .fl-flow { stroke-dasharray:1; stroke-dashoffset:calc(1 - var(--commit,1)); }
    .fl-graphic .fl-flow-test { stroke-dashoffset:calc(1 - var(--test,1)); }
    .fl-graphic .fl-flow-execute { stroke-dashoffset:calc(1 - var(--execute,1)); }
    .fl-graphic .fl-flow-run { stroke-dashoffset:calc(1 - var(--run,1)); }
    .fl-graphic .fl-flow-background { stroke-dashoffset:calc(1 - var(--background,1)); }
    :is(.cr-still,.still,.motion-off) .fl-graphic .fl-flow { stroke-dashoffset:0; }
    @media (prefers-reduced-motion: reduce) {
      .fl-graphic .fl-flow { stroke-dashoffset:0; }
    }
    .fl-graphic .step { fill:var(--threshold-signal); font:700 16px var(--sans); letter-spacing:.07em; }
    .fl-graphic .title { fill:var(--threshold-ink); font:700 25px var(--sans); }
    .fl-graphic .detail { fill:var(--threshold-muted); font:500 19px var(--sans); }
    .fl-graphic .branch { fill:var(--threshold-ink); font:700 17px var(--sans); }
    .fl-graphic .zone { fill:var(--threshold-caution); font:700 17px var(--sans); letter-spacing:.07em; }
    .fl-foot { display:grid; grid-template-columns:1.55fr 1fr; gap:40px; padding-top:20px;
      border-top:1px solid color-mix(in srgb, var(--threshold-muted) 40%, transparent); }
    .fl-foot p { margin:0; color:var(--threshold-muted); font:500 21px/1.35 var(--sans); }
    .fl-foot strong { color:var(--threshold-ink); }
    .fl-foot .fl-caution { border-left:4px solid var(--threshold-caution); padding-left:18px; }
  `,
  build({ h, s }) {
    const box = (x, y, w, height, step, title, detail, cls = "box") =>
      s("g", {},
        s("rect", { x, y, width: w, height, rx: 10, class: cls }),
        s("text", { x: x + 17, y: y + 28, class: "step" }, step),
        s("text", { x: x + 17, y: y + 63, class: "title" }, title),
        ...detail.map((line, i) => s("text", { x: x + 17, y: y + 92 + i * 24, class: "detail" }, line))
      );
    const wire = (d, background = false, stage = "commit") => s("path", {
      d, class: `line fl-flow fl-flow-${stage}${background ? " backline" : ""}`, pathLength: 1,
    });
    return {
      group: "fastlane",
      notes: "What: Figure 1 describes commit risk, outcome correlation, runtime prediction and background validation.\nWhy: The figure is an author-described flow, not proof of deployed behavior; its TestCorr specification conflicts with the prose and Algorithm 1.\nWhen: Trace both yes and no branches, then move to the reported denominators.",
      el: h("section", { class: "slide fl-slide" },
        h("header", {},
          h("p", { class: "fl-kicker" }, "FastLane · author-described flow"),
          h("h1", {}, "Three predictions, plus a background check"),
          h("p", { class: "fl-sub" }, "Original schematic after Figure 1 · page 6 · not an implementation trace")
        ),
        s("svg", {
          class: "fl-graphic", viewBox: "0 0 1640 510", role: "img",
          "aria-label": "A developer commit enters CommPred. YES routes down to background validation; NO continues horizontally to TestCorr. TestCorr asks if a test needs to run: yes runs the test; no also goes to background validation. RunPred asks whether the outcome can be predicted from runtime so far: yes stops the test, no continues execution. Background validation runs a fraction of tests for which FastLane makes predictions, in the background, to validate the models. Learn and update models."
        },
          s("text", { x: 8, y: 29, class: "zone" }, "FOREGROUND · FIGURE 1"),
          wire("M155 145H195 M185 137l10 8-10 8"),
          wire("M425 145H465 M455 137l10 8-10 8", false, "test"),
          wire("M705 145H765 M755 137l10 8-10 8", false, "execute"),
          wire("M945 145H1005 M995 137l10 8-10 8", false, "run"),
          wire("M1275 145H1340 M1330 137l10 8-10 8", false, "run"),
          wire("M310 210V390H465 M457 382l8 8-8 8", true, "background"),
          wire("M585 210V322 M577 312l8 10 8-10", true, "background"),
          wire("M1140 210V250H855V210 M847 220l8-10 8 10", false, "execute"),
          wire("M820 390H875 M865 382l10 8-10 8", true, "background"),
          box(5, 95, 150, 100, "INPUT", "Commit", ["Developer"]),
          box(195, 78, 230, 132, "STEP 1", "CommPred", ["Predict if commit", "is safe?"]),
          box(465, 78, 240, 132, "STEP 2", "TestCorr", ["Does this test", "need to run?"]),
          box(765, 95, 180, 100, "EXECUTE", "Run test", ["Observe runtime"]),
          box(1005, 78, 270, 132, "STEP 3", "RunPred", ["Predict outcome from", "runtime so far?"]),
          box(1340, 95, 210, 100, "YES", "Stop test", ["Predict outcome"]),
          s("text", { x: 430, y: 68, class: "branch" }, "NO"),
          s("text", { x: 718, y: 130, class: "branch" }, "YES"),
          s("text", { x: 1291, y: 130, class: "branch" }, "YES"),
          s("text", { x: 320, y: 238, class: "branch" }, "YES"),
          s("text", { x: 604, y: 273, class: "branch" }, "NO"),
          s("text", { x: 942, y: 240, class: "branch" }, "NO · CONTINUE EXECUTION"),
          s("text", { x: 8, y: 308, class: "zone" }, "BACKGROUND · VALIDATE & LEARN"),
          box(465, 322, 355, 150, "STEP 4", "Background validation", ["Run a fraction of tests for which", "FastLane makes predictions, in the", "background, to validate the models."], "background"),
          box(875, 322, 560, 135, "LEARN & UPDATE MODELS", "The three predictors", ["CommPred / CommRisk  ·  TestCorr  ·  RunPred"], "background")
        ),
        h("footer", { class: "fl-foot" },
          h("p", { class: "fl-caution" },
            h("strong", {}, "Unresolved specification: "),
            "TestCorr prose describes joint-failure filters and pass/fail rules; Algorithm 1 counts first-test passes and emits a pass rule. The conflict is unresolved."
          ),
          h("p", {},
            h("strong", {}, "Naming and limits: "),
            "Figure 1 says CommPred; prose says CommRisk. Arrows describe the authors’ design, not verified runtime behavior."
          )
        )
      ),
    };
  },
});