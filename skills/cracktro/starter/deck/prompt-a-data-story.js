// A chart request gets a topic; a question gets a thesis: two prompts race through the same stations, and only the
// question stops to mine evidence (striking out what answers nothing) and write the thesis before it draws
window.CracktroDeck.slide({
  id: "prompt-a-data-story",
  css: `
    /* A chart request gets a topic; a question gets a thesis (#prompt-a-data-story): two lanes over shared stations.
       Parts list the steps they show (data-s → .on); paint() also sets .cur on the station the question lane is in */
    .ct-pds-board { position: relative; width: 1640px; height: 470px; --ct-pds-muted: light-dark(#484f58, #8b949e); }
    .ct-pds-col { position: absolute; top: 0; font: 500 17px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; white-space: nowrap; }
    .ct-pds-col i { font-style: normal; color: var(--ct-pds-muted); }
    .ct-pds-ill { position: absolute; right: 0; top: -6px; padding: 5px 12px; border: 1px dashed #6e7681; border-radius: 999px; font: 600 14px/1 var(--mono); letter-spacing: .1em; color: #9198a1; white-space: nowrap; }
    .ct-pds-box { position: absolute; padding: 16px 20px; border-radius: 16px; border: 1px solid #30363d; background: #151b23e0; --cr-tween: border-color .4s, background .4s, opacity .4s; }
    .ct-pds-box.cur { border: 2px solid var(--ac); background: color-mix(in srgb, var(--ac) 10%, #151b23); }
    .ct-pds-lane { font: 600 15px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #9198a1; }
    .ct-pds-say { margin-top: 12px; font: 400 21px/1.45 var(--mono); color: #e6edf3; }
    .ct-pds-say b { font-weight: 400; --cr-tween: color .4s; }
    .ct-pds[data-step="2"] .ct-pds-say b { color: var(--ac); }
    .ct-pds-wait { position: absolute; left: 20px; right: 20px; top: 50%; transform: translateY(-50%); text-align: center; font: 400 18px/1.3 var(--mono); color: var(--ct-pds-muted); --cr-tween: opacity .4s; }
    .ct-pds-wait.on { opacity: 0; }
    [data-s].ct-pds-in { opacity: 0; --cr-tween: opacity .45s; }
    [data-s].ct-pds-in.on { opacity: 1; }
    .ct-pds-jump { position: absolute; left: 360px; top: 128px; width: 800px; border-top: 3px dashed #6e7681; }
    .ct-pds-jump::after { content: ""; position: absolute; right: -2px; top: -9px; border: 8px solid transparent; border-left: 12px solid #6e7681; border-right: 0; }
    .ct-pds-none { position: absolute; top: 96px; height: 64px; display: grid; place-items: center; border: 2px dashed #3d444d; border-radius: 14px; background: #0d1117; font: 400 19px/1 var(--mono); color: var(--ct-pds-muted); }
    .ct-pds-arrow { position: absolute; top: 334px; width: 40px; text-align: center; font: 400 30px/1 var(--mono); color: #3d444d; --cr-tween: color .4s; }
    .ct-pds-arrow.on { color: var(--ac); }
    .ct-pds-ev { display: grid; gap: 8px; margin-top: 12px; }
    .ct-pds-ev > div { display: grid; grid-template-columns: 30px 1fr; align-items: baseline; row-gap: 2px; }
    .ct-pds-ev i { font: 700 20px/1 var(--mono); font-style: normal; color: var(--ac); opacity: 0; --cr-tween: opacity .4s; }
    .ct-pds-ev b { font: 500 23px/1.15 var(--sans); color: #e6edf3; --cr-tween: color .4s; }
    .ct-pds-stamp { margin-left: 12px; padding: 2px 8px; border: 2px solid var(--ac); border-radius: 6px; font: 700 14px/1 var(--mono); font-style: normal; letter-spacing: .12em; color: var(--ac); opacity: 0; --cr-tween: opacity .4s; }
    .ct-pds-ev small { grid-column: 2; font: 400 15px/1.2 var(--mono); color: var(--ct-pds-muted); }
    .ct-pds-ev small span { opacity: 0; --cr-tween: opacity .4s; }
    .ct-pds:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-pds-ev i,
    .ct-pds:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-pds-ev small span,
    .ct-pds:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-pds-stamp { opacity: 1; }
    .ct-pds-ev s { text-decoration: none; --cr-tween: color .4s; }
    .ct-pds:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-pds-ev .drop b s { color: var(--ct-pds-muted); text-decoration: line-through 3px #c9d1d9; }
    .ct-pds-ev .drop i { color: #9198a1; }
    .ct-pds-ev .drop small span { color: #c9d1d9; }
    .ct-pds-thesis { margin: 14px 0 0; font: 700 32px/1.15 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-pds-from { margin-top: 12px; font: 400 16px/1.3 var(--mono); color: #9198a1; }
    .ct-pds-out { display: grid; grid-template-columns: 196px 1fr; gap: 16px; height: 100%; align-items: center; }
    .ct-pds-tag { justify-self: start; padding: 4px 10px; border-radius: 8px; border: 1px solid #6e7681; font: 600 15px/1.1 var(--mono); letter-spacing: .1em; color: #c9d1d9; }
    .ct-pds-tag.acc { border: 2px solid var(--ac); color: var(--ac); }
    .ct-pds-name { display: grid; gap: 10px; align-content: center; }
    .ct-pds-name b { font: 700 30px/1.12 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-pds-name small { font: 400 15px/1.3 var(--mono); color: #9198a1; }
    .ct-pds-bars { position: relative; display: flex; align-items: flex-end; gap: 8px; height: 104px; padding: 0 4px; border-bottom: 2px solid #3d444d; }
    .ct-pds-bars span { flex: 1; border-radius: 4px 4px 0 0; background: #6e7681; }
    .ct-pds-axis { margin-top: 6px; font: 400 14px/1 var(--mono); color: #9198a1; }
    .ct-pds-slope { display: block; overflow: visible; }
    .ct-pds-in:not(.on) .ct-pds-slope .ct-mark-enter { animation: none; }
    .ct-pds-slope text { font: 400 14px var(--mono); fill: #9198a1; }
    .ct-pds-slope .v { font: 600 18px var(--mono); fill: #f0f6fc; }
    @media (prefers-reduced-motion: reduce) { .ct-pds-box, .ct-pds-say b, .ct-pds-wait, [data-s].ct-pds-in, .ct-pds-arrow, .ct-pds-ev i, .ct-pds-ev b, .ct-pds-ev small span, .ct-pds-stamp { --cr-tween: none; } }
  `,
  build: ({ h, s, head, em, steps, runDurations }) => {
    const parts = [];
    const show = (s, el) => (el.setAttribute("data-s", s), parts.push([el, s.split(" ")]), el);
    const box = (x, y, w, ht, ...kids) => h("div", { class: "ct-pds-box", style: { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${ht}px` } }, ...kids);
    const wait = (s, text) => show(s, h("div", { class: "ct-pds-wait" }, text));
    const late = (s, ...kids) => show(s, h("div", { class: "ct-pds-in" }, ...kids));
    const col = (x, name, stage) => h("div", { class: "ct-pds-col", style: { left: `${x}px` } }, name, stage ? h("i", {}, ` · stage ${stage}`) : null);
    const arrow = (x, s) => show(s, h("div", { class: "ct-pds-arrow", "aria-hidden": "true", style: { left: `${x}px` } }, "→"));
    const max = Math.max(...runDurations);

    // Question lane stations: .cur marks where the question is at each step
    const mine = box(
      400, 240, 380, 230,
      h("div", { class: "ct-pds-lane" }, "Candidates"),
      wait("1 2 3 4", "waits for a question"),
      late(
        "1 2 3 4",
        h(
          "div",
          { class: "ct-pds-ev" },
          h("div", {}, h("i", {}, "✓"), h("b", {}, "time to first reply"), h("small", {}, "outcome", h("span", {}, " · answers it"))),
          h("div", {}, h("i", {}, "✓"), h("b", {}, "replies posted"), h("small", {}, "activity", h("span", {}, " · explains it"))),
          h("div", { class: "drop" }, h("i", {}, "✗"), h("b", {}, h("s", {}, "repo stars"), h("em", { class: "ct-pds-stamp" }, "DROPPED")), h("small", {}, "popularity", h("span", {}, " · answers nothing"))),
        ),
      ),
    );
    const thesis = box(
      820, 240, 300, 230,
      h("div", { class: "ct-pds-lane" }, "Claim"),
      wait("3 4", "waits for the evidence"),
      late("3 4", h("p", { class: "ct-pds-thesis" }, "“New issues hear back sooner.”"), h("div", { class: "ct-pds-from" }, "written from the two kept facts, before any drawing")),
    );
    // median first reply in hours, before → after, on a zero-based scale (11 px per hour)
    const y = hours => 140 - hours * 11;
    const mark = { class: "ct-mark-enter", "data-cr-chart-mark": "" };
    const slope = s("svg", { class: "ct-pds-slope", "data-cr-chart": "", viewBox: "0 0 230 170", width: "230", height: "170", "aria-hidden": "true" },
      s("text", { x: 115, y: 12, "text-anchor": "middle" }, "median first reply"),
      s("line", { x1: 50, y1: 30, x2: 50, y2: 140, stroke: "#3d444d", "stroke-width": 2 }),
      s("line", { x1: 180, y1: 30, x2: 180, y2: 140, stroke: "#3d444d", "stroke-width": 2 }),
      s("line", { ...mark, style: "--ct-delay: 150ms", x1: 50, y1: y(9), x2: 180, y2: y(3), stroke: "var(--ac)", "stroke-width": 4, "stroke-linecap": "round" }),
      s("circle", { ...mark, cx: 50, cy: y(9), r: 6, fill: "var(--ac)" }),
      s("circle", { ...mark, style: "--ct-delay: 300ms", cx: 180, cy: y(3), r: 6, fill: "var(--ac)" }),
      s("text", { class: "v", x: 40, y: y(9) + 6, "text-anchor": "end" }, "9 h"),
      s("text", { class: "v", x: 190, y: y(3) + 6 }, "3 h"),
      s("text", { x: 40, y: 145, "text-anchor": "end" }, "0"),
      s("text", { x: 50, y: 162, "text-anchor": "middle" }, "before"),
      s("text", { x: 180, y: 162, "text-anchor": "middle" }, "after")
    );
    const drawn = box(
      1160, 240, 480, 230,
      wait("4", "waits for the thesis"),
      late(
        "4",
        h(
          "div",
          { class: "ct-pds-out" },
          h("div", { class: "ct-pds-name" }, h("span", { class: "ct-pds-tag acc" }, "THESIS"), h("b", {}, "New issues hear back sooner"), h("small", {}, "states the finding")),
          slope,
        ),
      ),
    );
    /** @type {[HTMLDivElement, string][]} */
    const stations = [[mine, "1 2"], [thesis, "3"], [drawn, "4"]];

    const board = h(
      "div",
      { class: "ct-pds-board", role: "img" },
      col(0, "Prompt"),
      col(400, "Mine evidence", 2),
      col(820, "Write the thesis", 3),
      col(1160, "Draw", 6),
      h("span", { class: "ct-pds-ill" }, "ILLUSTRATIVE · SYNTHETIC"),
      // chart lane: straight from the prompt to the drawing
      box(0, 40, 360, 180, h("div", { class: "ct-pds-lane" }, "Ask for a chart"), h("div", { class: "ct-pds-say" }, "Use /cracktro to add a bar chart of our run times")),
      h("div", { class: "ct-pds-jump", "aria-hidden": "true" }),
      h("div", { class: "ct-pds-none", style: { left: "470px", width: "240px" } }, "no evidence"),
      h("div", { class: "ct-pds-none", style: { left: "855px", width: "230px" } }, "no thesis"),
      box(
        1160, 40, 480, 180,
        h(
          "div",
          { class: "ct-pds-out" },
          h("div", { class: "ct-pds-name" }, h("span", { class: "ct-pds-tag" }, "TOPIC"), h("b", {}, "Run times"), h("small", {}, "names the data")),
          h("div", {},
            h("div", { class: "ct-pds-bars", "data-cr-chart": "", "data-cr-preview": "visual", "aria-hidden": "true" },
              runDurations.map((m, i) => h("span", { ...mark, "--ct-delay": `${i * 50}ms`, style: { height: `${(m / max) * 100}%` } }))),
            h("div", { class: "ct-pds-axis" }, "minutes per run")),
        ),
      ),
      // question lane: one station per step
      box(
        0, 240, 360, 230,
        h("div", { class: "ct-pds-lane" }, "Ask a question"),
        wait("1 2 3 4", "waits for your question"),
        late("1 2 3 4", h("div", { class: "ct-pds-say" }, "Use /cracktro to tell the story of our triage workflow: ", h("b", {}, "did it reply faster?"))),
      ),
      arrow(360, "1 2 3 4"),
      arrow(780, "3 4"),
      arrow(1120, "4"),
      mine,
      thesis,
      drawn,
    );
    const el = h(
      "section",
      { class: "slide ct build ct-pds" },
      head("Build · data story", ["A chart request gets a topic; a question gets a ", em("thesis")], "Press → to race a question against a chart request."),
      board,
    );
    const aria = [
      "Illustrative two-lane diagram with columns prompt, mine evidence, write the thesis and draw. Top lane: the prompt “Use /cracktro to add a bar chart of our run times” jumps straight to the drawing, past empty “no evidence” and “no thesis” boxes, and lands on a grey bar chart of eight synthetic run times titled “Run times”, tagged topic: it names the data. The bottom lane is empty.",
      "Bottom lane: the prompt “Use /cracktro to tell the story of our triage workflow: did it reply faster?” moves to mine evidence, where three candidates appear: time to first reply, replies posted and repo stars.",
      "The question filters the candidates: time to first reply answers it and replies posted explains it, both kept; repo stars answer nothing and are struck out and dropped.",
      "From the two kept facts the agent writes the thesis “New issues hear back sooner” before anything is drawn; the drawing column still waits.",
      "Peak: the question lane's drawing arrives, a slope chart of synthetic median first reply falling from 9 hours before to 3 hours after, titled with the thesis “New issues hear back sooner”. Side by side, the chart request ended on a topic, the question on a thesis.",
    ];
    const paint = () => {
      const s = el.dataset.step;
      for (const [x, at] of parts) x.classList.toggle("on", at.includes(s));
      for (const [b, at] of stations) b.classList.toggle("cur", at.split(" ").includes(s));
      board.setAttribute("aria-label", aria[Number(s)]);
    };
    const st = steps(el, 4, { onStep: paint });
    return {
      id: "prompt-a-data-story",
      group: "build",
      notes:
        "What: Two prompts about the same workflow, with synthetic, illustrative numbers. “Add a bar chart of our run times” goes straight to drawing: no evidence is mined, no thesis is written, and the chart can only be titled with its topic. “Tell the story of our triage workflow: did it reply faster?” sends the skill through storytelling.md: it mines the candidates the question selects, drops repo stars because they answer nothing, writes the thesis from the two kept facts, and only then draws a slope chart titled with that thesis.\nWhy: The stages run in dependency order, no thesis before evidence and no picture before the thesis, so the question decides what reaches the slide. A measured number would also need its refresh query; this example is illustrative.\nWhen: Name the skill, the workflow and the question you want answered, not the chart type; let the agent pick the drawing after it has a claim.",
      el,
      enter(dir) {
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
