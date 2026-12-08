// Ask a question, and the agent mines before it draws: a chart prompt vs a story prompt, each phrase wired to the
// storytelling.md stage it unlocks, ending on a number that carries its refresh query or stays illustrative
window.CracktroDeck.slide({
  id: "prompt-a-data-story",
  css: `
    /* Ask a question, and the agent mines before it draws (#prompt-a-data-story): prompt → seven stages → output.
       paint() toggles .on (pane or prompt shown), .cur (stage or phrase current) and .done per step */
    .ct-pds-board { position: relative; width: 1640px; height: 470px; }
    .ct-pds-lbl { font: 500 18px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-pds-arrow { position: absolute; top: 218px; font: 400 34px/1 var(--mono); color: #6e7681; }
    .ct-pds-prompt { position: absolute; left: 0; top: 30px; width: 470px; height: 410px; padding: 22px 26px; border-radius: 22px 22px 22px 6px; border: 1px solid #3d444d; background: #151b23e0; }
    .ct-pds-say { position: absolute; left: 26px; right: 16px; top: 62px; display: grid; font: 400 23px/2.3 var(--mono); color: #e6edf3; opacity: 0; transition: opacity .4s; }
    .ct-pds-say.on { opacity: 1; }
    .ct-pds-seg { position: relative; transition: color .4s; }
    .ct-pds-seg::after { content: attr(data-tag); position: absolute; left: 0; top: calc(100% + 6px); font: 600 14px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; color: #6e7681; opacity: 0; transition: opacity .4s, color .4s; }
    .ct-pds-seg.done::after { opacity: 1; }
    .ct-pds-seg.cur { color: var(--ac); text-decoration: underline 2px; text-underline-offset: 5px; }
    .ct-pds-seg.cur::after { opacity: 1; color: var(--ac); }
    .ct-pds-tbl { position: absolute; left: 540px; top: 0; width: 540px; }
    .ct-pds-st { position: absolute; left: 0; width: 540px; height: 54px; display: grid; grid-template-columns: 36px 1fr auto; gap: 14px; align-items: center; padding: 0 18px 0 12px; border-radius: 14px;
      border: 1px solid #30363d; background: #0d1117; opacity: .42; transition: opacity .4s, border-color .4s, background .4s; }
    .ct-pds-st i { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; border: 1px solid #3d444d; font: 600 18px/1 var(--mono); font-style: normal; color: #9198a1; }
    .ct-pds-st b { font-size: 24px; font-weight: 500; color: #c9d1d9; }
    .ct-pds-st code { font: 400 18px/1 var(--mono); color: #8b949e; }
    .ct-pds-st.done { opacity: .85; }
    .ct-pds-st.done i { border-color: #6e7681; color: #e6edf3; }
    .ct-pds-st.cur { opacity: 1; border: 2px solid var(--ac); background: color-mix(in srgb, var(--ac) 14%, #0d1117); }
    .ct-pds-st.cur i { border-color: var(--ac); background: var(--ac); color: #0d1117; }
    .ct-pds-st.cur b { color: #f0f6fc; }
    .ct-pds-st.cur code { color: var(--ac); }
    .ct-pds-out { position: absolute; left: 1140px; top: 0; width: 500px; height: 470px; padding: 20px 26px; border-radius: 22px; border: 1px solid #30363d; background: #151b23e0; }
    .ct-pds-out > header { display: flex; justify-content: space-between; align-items: baseline; }
    .ct-pds-ill { font: 600 15px/1 var(--mono); letter-spacing: .1em; padding: 5px 10px; border: 1px dashed #6e7681; border-radius: 999px; color: #9198a1; }
    .ct-pds-pane { position: absolute; left: 26px; right: 26px; top: 66px; bottom: 20px; display: grid; align-content: start; gap: 14px; opacity: 0; visibility: hidden; transition: opacity .4s, visibility .4s; }
    .ct-pds-pane.on { opacity: 1; visibility: visible; }
    .ct-pds-pane h3 { margin: 0; font: 600 17px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ac); }
    .ct-pds-pane p { margin: 0; font-size: 24px; line-height: 1.35; color: #c9d1d9; }
    .ct-pds-bars { display: flex; align-items: flex-end; gap: 12px; height: 170px; padding: 0 6px; border-bottom: 2px solid #3d444d; }
    .ct-pds-bars span { flex: 1; border-radius: 6px 6px 0 0; background: #6e7681; }
    .ct-pds-topic { display: flex; gap: 14px; align-items: baseline; font-size: 26px; color: #f0f6fc; }
    .ct-pds-topic small { font: 500 17px/1.2 var(--mono); color: #9198a1; }
    .ct-pds-miss { display: flex; gap: 10px; flex-wrap: wrap; }
    .ct-pds-miss span, .ct-pds-chip { padding: 5px 12px; border: 1px dashed #3d444d; border-radius: 10px; font: 400 19px/1.3 var(--mono); color: #9198a1; }
    .ct-pds-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .ct-pds-list li { display: grid; grid-template-columns: 30px 1fr; align-items: baseline; font-size: 23px; line-height: 1.3; color: #e6edf3; }
    .ct-pds-list li::before { content: attr(data-n); font: 600 17px/1 var(--mono); color: var(--ac); }
    .ct-pds-q { padding: 10px 14px; border-left: 4px solid var(--ac); background: #0d1117; font-size: 23px; color: #f0f6fc; }
    .ct-pds-led { display: grid; grid-template-columns: 112px 1fr; gap: 8px 12px; align-items: baseline; font-size: 22px; color: #e6edf3; }
    .ct-pds-led em { font: 500 16px/1.2 var(--mono); font-style: normal; letter-spacing: .06em; text-transform: uppercase; color: var(--ac); }
    .ct-pds-led .out { color: #6e7681; }
    .ct-pds-led s { color: #6e7681; }
    .ct-pds-thesis { margin: 0; font: 700 30px/1.2 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-pds-chips { display: flex; flex-wrap: wrap; gap: 10px; }
    .ct-pds-chip.pick { border: 2px solid var(--ac); color: var(--ac); }
    .ct-pds-slide { display: grid; grid-template-columns: auto 1fr; gap: 6px 18px; align-items: center; padding: 14px 18px; border-radius: 14px; border: 1px solid #3d444d; background: #0d1117; }
    .ct-pds-slide strong { grid-row: span 2; font: 800 76px/1 var(--display); color: var(--ac); }
    .ct-pds-slide b { font: 700 26px/1.15 var(--display); color: #f0f6fc; }
    .ct-pds-slide small { font: 400 17px/1.2 var(--mono); color: #9198a1; }
    .ct-pds-rule { display: grid; gap: 8px; font-size: 21px; line-height: 1.3; color: #c9d1d9; }
    .ct-pds-rule code { font: 400 19px/1.3 var(--mono); color: #e6edf3; }
    .ct-pds-stamp { justify-self: start; padding: 6px 14px; border-radius: 999px; border: 2px dashed var(--ac); color: var(--ac); font: 700 18px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; }
    @media (prefers-reduced-motion: reduce) { .ct-pds-say, .ct-pds-seg, .ct-pds-seg::after, .ct-pds-st, .ct-pds-pane { transition: none; } }
  `,
  build: ({ h, head, em, steps, runDurations }) => {
    // each part lists the steps it shows (s), is current (cur) or is done (done) at
    const parts = [];
    const tag = (el, steps) => (parts.push({ el, ...steps }), el);
    const seg = (text, label, cur, done) =>
      tag(h("span", { class: "ct-pds-seg", "data-tag": label }, text), {
        cur,
        done,
      });
    const say = (s, ...lines) =>
      tag(
        h(
          "div",
          { class: "ct-pds-say" },
          lines.map(l => h("span", {}, ...[].concat(l))),
        ),
        { s },
      );
    const stages = [
      ["Recover intent", "intent", "1", "2 3 4"],
      ["Mine evidence", "evidence[]", "2", "3 4"],
      ["Write the thesis", "thesis", "3", "4"],
      ["Plan the beats", "beats[]", "3", "4"],
      ["Explore ≥ 3 concepts", "concepts[]", "3", "4"],
      ["Produce, classify", "Visualization", "0 4", ""],
      ["Editorial review", "review", "4", ""],
    ];
    const rows = stages.map(([name, out, cur, done], i) =>
      tag(h("div", { class: "ct-pds-st", style: { top: `${44 + i * 61}px` } }, h("i", {}, String(i + 1)), h("b", {}, name), h("code", {}, out)), { cur, done }),
    );
    const pane = (s, title, ...kids) =>
      tag(h("div", { class: "ct-pds-pane" }, h("h3", {}, title), ...kids), {
        s,
      });
    const max = Math.max(...runDurations);
    const board = h(
      "div",
      { class: "ct-pds-board", role: "img" },
      h(
        "div",
        { class: "ct-pds-prompt" },
        h("div", { class: "ct-pds-lbl" }, "Your prompt"),
        say("0", "Use /cracktro to", seg("add a bar chart", "output", "0", ""), "of our run times"),
        say(
          "1 2 3 4",
          "Use /cracktro to",
          seg("tell the story of", "story", "3", "4"),
          [seg("our triage workflow", "workflow", "1", "2 3 4"), ":"],
          seg("did it reply faster?", "question", "2", "3 4"),
          ["Add it as ", seg("#triage-story", "slide id", "4", "")],
        ),
      ),
      h("div", { class: "ct-pds-arrow", style: { left: "488px" } }, "→"),
      h("div", { class: "ct-pds-tbl" }, h("div", { class: "ct-pds-lbl" }, "storytelling.md · stages"), rows),
      h("div", { class: "ct-pds-arrow", style: { left: "1096px" } }, "→"),
      h(
        "div",
        { class: "ct-pds-out" },
        h("header", {}, h("div", { class: "ct-pds-lbl" }, "What it has to go on"), h("span", { class: "ct-pds-ill" }, "ILLUSTRATIVE")),
        pane(
          "0",
          "Stage 6 · a chart",
          h(
            "div",
            { class: "ct-pds-bars", "aria-hidden": "true" },
            runDurations.map(m => h("span", { style: { height: `${(m / max) * 100}%` } })),
          ),
          h("div", { class: "ct-pds-topic" }, "Run times", h("small", {}, "a topic, not a finding")),
          h("div", { class: "ct-pds-miss" }, h("span", {}, "intent ?"), h("span", {}, "question ?"), h("span", {}, "thesis ?")),
        ),
        pane(
          "1",
          "Stage 1 · intent",
          h("p", {}, "Why the workflow exists, read in order from:"),
          h(
            "ul",
            { class: "ct-pds-list" },
            h("li", { "data-n": "1" }, "its intent: front matter"),
            h("li", { "data-n": "2" }, "the prompt that created it"),
            h("li", { "data-n": "3" }, "else inferred from its history"),
          ),
        ),
        pane(
          "2",
          "Stage 2 · evidence[]",
          h("div", { class: "ct-pds-q" }, "Did first replies get faster?"),
          h(
            "div",
            { class: "ct-pds-led" },
            h("em", {}, "outcome"),
            h("span", {}, "time to first reply"),
            h("em", {}, "activity"),
            h("span", {}, "runs, replies posted"),
            h("em", { class: "out" }, "dropped"),
            h("span", {}, h("s", {}, "repo stars"), " · answers no question"),
          ),
        ),
        pane(
          "3",
          "Stages 3–5 · thesis first",
          h("p", { class: "ct-pds-thesis" }, "“New issues hear back sooner.”"),
          h("p", {}, "Beats: establish → build → peak → release"),
          h(
            "div",
            { class: "ct-pds-chips" },
            h("span", { class: "ct-pds-chip" }, "strip plot"),
            h("span", { class: "ct-pds-chip pick" }, "slope chart ✓"),
            h("span", { class: "ct-pds-chip" }, "unit chart"),
          ),
        ),
        pane(
          "4",
          "Stages 6–7 · #triage-story",
          h("div", { class: "ct-pds-slide" }, h("strong", {}, "3×"), h("b", {}, "First replies 3× sooner"), h("small", {}, "slope chart · before / after")),
          h("div", { class: "ct-pds-rule" }, h("span", {}, "Measured only with ", h("code", {}, "refresh/<slug>.md"), ":"), h("span", {}, "its query, n, window and snapshot.")),
          h("span", { class: "ct-pds-stamp" }, "else ILLUSTRATIVE"),
        ),
      ),
    );
    const el = h(
      "section",
      { class: "slide ct build ct-pds" },
      head("Build · data story", ["Ask a question, and the agent ", em("mines before it draws")], "Press → to turn a chart request into a story request."),
      board,
    );
    const aria = [
      "Illustrative example. Left: the prompt “Use /cracktro to add a bar chart of our run times”; it names an output. Middle: storytelling.md's seven stages; only stage 6, produce, has a brief. Right: a grey bar chart titled with the topic “Run times”, with intent, question and thesis all marked unknown.",
      "A story prompt replaces it: “Use /cracktro to tell the story of our triage workflow: did it reply faster? Add it as #triage-story.” The workflow name lights stage 1, recover intent: read from its intent front matter, then the prompt that created it, else inferred from its history.",
      "The question lights stage 2, mine evidence: time to first reply (an outcome) and runs and replies (activity) enter the ledger; repo stars answer no question and are dropped.",
      "“Tell the story” lights stages 3 to 5: the thesis “New issues hear back sooner” is written from the evidence, the beats are planned, and three concepts, strip plot, slope chart and unit chart, are explored before the slope chart is picked.",
      "Peak: stages 6 and 7 produce and review #triage-story. Its number, 3× sooner first replies, counts as measured only with a query, n, window and snapshot in refresh/<slug>.md; this example has none, so it is stamped illustrative.",
    ];
    const st = steps(el, 4);
    const paint = () => {
      const s = el.dataset.step;
      const at = list => list.split(" ").includes(s);
      for (const { el: x, s: shows, cur, done } of parts) {
        if (shows != null) x.classList.toggle("on", at(shows));
        if (cur != null) {
          x.classList.toggle("cur", at(cur));
          x.classList.toggle("done", at(done));
        }
      }
      board.setAttribute("aria-label", aria[Number(s)]);
    };
    paint();
    return {
      id: "prompt-a-data-story",
      group: "build",
      notes:
        "What: Two prompts about the same runs, with an illustrative workflow and synthetic numbers. “Add a bar chart of our run times” names an output, so only the drawing stage has a brief. “Tell the story of our triage workflow: did it reply faster?” sends the skill through storytelling.md: recover the workflow's intent, mine only the evidence that answers the question, write the thesis, plan beats and explore at least three concepts, then produce, classify and review the slide.\nWhy: The stages run in dependency order: no thesis before evidence is in the ledger, no picture before the thesis. A measured figure needs its query in refresh/<slug>.md; anything else is labelled illustrative.\nWhen: Name the skill, the workflow, the question you want answered and the slide id; let the agent mine before it draws.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
