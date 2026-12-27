// Illustrative: a simultaneous burst, unlimited queue, fixed resize time, no transfer cost.
CracktroDeck.slide({
  id: "architect", scope: true,
  css: `
    .paper {
      position:absolute; inset:0; container-type:size; color:#152e4a; color-scheme:light;
      background:radial-gradient(#ced8dc 1.4px, transparent 1.6px) 0 0 / 32px 32px, #fffdf6;
      font-family:var(--sans); font-variant-numeric:tabular-nums;
    }
    .paper header { position:absolute; inset:7% 6% auto; }
    .paper p, .paper h1 { margin:0; }
    .legend { display:flex; align-items:center; gap:1em; color:#155eb5;
      font:700 1.27cqw/1.2 var(--mono); letter-spacing:.1em; text-transform:uppercase; }
    .legend::before { content:""; width:.55em; height:1.1em; background:#155eb5;
      box-shadow:.88em 0 #f6a52a, 1.76em 0 #bf3927; transform:skew(-20deg); margin-right:1.76em; }
    .legend span { margin-left:auto; color:#41556a; letter-spacing:.04em; }
    .paper h1 { font:800 5.3cqw/1.08 var(--sans); letter-spacing:-.056em; margin:.2em 0 .16em; }
    .premise { font-size:2cqw; }
    .drawing { position:absolute; top:28%; width:100%; height:46%; }
    .drawing text { text-anchor:middle; font:bold 44px var(--sans); fill:#152e4a; }
    .drawing .note { font:italic bold 52px Georgia,serif; fill:#b32e1f; }
    .paper footer { position:absolute; inset:auto 6% 8%; display:flex; justify-content:space-between;
      align-items:center; border-top:3px solid #8d9ead; padding-top:2.2cqw; }
    .summary { font:700 2.33cqw/1.25 var(--sans); letter-spacing:-.03em; }
    .summary small { display:block; margin-bottom:.48em; color:#155eb5;
      font:700 1.35cqw/1.2 var(--mono); letter-spacing:.05em; text-transform:uppercase; }
    .paper button { cursor:pointer; color:white; background:#155eb5; padding:.65em 1.15em;
      font:700 1.95cqw/1.25 var(--sans); border:3px solid #152e4a; border-radius:.27em;
      box-shadow:.13em .13em #152e4a; }
    .paper button:hover { background:#114382; }
    .paper button:focus-visible { outline:6px solid #b32e1f; outline-offset:9px; }
    .paper button[aria-disabled=true] { background:#506579; cursor:default; }
  `,
  build({ h, s }) {
    const ink = "#152e4a", blue = "#155eb5", red = "#b32e1f", teal = "#05715f";
    const label = (x, signal) => s("text", { x, y: 415, style: `opacity:var(--${signal},0)` });
    const photos = label(235, "client"), waiting = label(800, "buffer");
    const processing = label(1315, "rack"), done = label(1700, "result");
    const svg = s("svg", { class: "drawing", viewBox: "0 0 1920 500", role: "img", "aria-hidden": "true" },
      photos, waiting, processing, done,
      s("text", { x: 800, y: 125, style: "opacity:var(--buffer,0)" }, "Resize queue"),
      s("text", { x: 1550, y: 77, transform: "rotate(-5 1550 77)", class: "note",
        style: "opacity:var(--bottleneck,0)" }, "Bottleneck!"));
    const caption = h("small"), outcome = h("span");
    const toggle = h("button", { type: "button", "aria-disabled": "true" }, "Try 3 workers");
    const el = h("section", { class: "slide" }, h("div", { class: "paper" },
      h("header", {},
        h("p", { class: "legend" }, "The Whiteboard Architect", h("span", {}, "Illustrative simulation")),
        h("h1", {}, "Where’s the bottleneck?"),
        h("p", { class: "premise" }, "Nine photos arrive at once. Each worker takes two seconds to resize a photo.")),
      svg,
      h("footer", {}, h("p", { class: "summary", role: "status", "aria-atomic": "true" }, caption, outcome), toggle)));

    const arrow = (id, x, to, progress) => ({
      id, kind: "arrow", points: [[x, 230], [to, 230]], color: ink, weight: 7, headSize: 24, progress,
    });
    const worker = (i, y) => {
      const style = { progress: "--rack", opacity: frame => Number(frame.values["--workers"] > i) };
      return [
        { ...style, id: `server${i}`, kind: "rect", x: 1198, y, width: 234, height: 62,
          color: ink, weight: 6, fill: "hatch", fillColor: "#78b5ff" },
        { ...style, id: `lamp${i}`, kind: "ellipse", cx: 1233, cy: y + 31, rx: 8, ry: 8, color: blue, weight: 9 },
        { ...style, id: `slot${i}`, kind: "line", points: [[1290, y + 31], [1400, y + 31]], color: ink, weight: 6 },
      ];
    };
    const shapes = [
      { id: "window", kind: "rect", x: 115, y: 130, width: 240, height: 200, color: ink, weight: 6, progress: "--client" },
      { id: "toolbar", kind: "line", points: [[115, 166], [355, 166]], color: ink, weight: 5, progress: "--client" },
      ...[red, "#e99316", teal].map((color, i) => ({ id: `tab${i}`, kind: "ellipse",
        cx: 136 + 21 * i, cy: 149, rx: 4, ry: 4, color, weight: 6, progress: "--client" })),
      { id: "sun", kind: "ellipse", cx: 185, cy: 212, rx: 21, ry: 21, color: "#d77c07",
        fill: "hatch", fillColor: "#ffc434", weight: 5, progress: "--client" },
      { id: "photo", kind: "polyline", points: [[135, 307], [193, 250], [221, 273], [285, 202], [340, 307], [135, 307]],
        color: blue, weight: 6, fill: "hatch", fillColor: "#75baff", progress: "--client" },
      arrow("upload", 391, 510, "--send"),
      ...CracktroSketch.illustration("queue", { id: "queue", x: 555, y: 175, width: 490, height: 110,
        color: ink, accent: "#d77c07", weight: 5, item: "document", written: "--buffer",
        capacity: 6, count: "--waiting", progress: "--buffer" }),
      arrow("pull", 1070, 1164, "--pull"),
      ...worker(0, 199), ...worker(1, 121), ...worker(2, 277),
      arrow("output", 1464, 1574, "--result"),
      { id: "finished", kind: "ellipse", cx: 1700, cy: 230, rx: 92, ry: 92, color: teal, weight: 6,
        fill: "hatch", fillColor: "#8bdec9", progress: "--result" },
      { id: "check", kind: "polyline", points: [[1653, 225], [1687, 261], [1762, 184]],
        color: teal, weight: 13, progress: "--result" },
      { id: "pointer", kind: "arrow", points: [[1421, 86], [1375, 135]], color: red, weight: 6,
        headSize: 18, progress: "--bottleneck" },
    ].map(shape => ({ brush: "marker", ...shape }));

    let scene, circle, active, baseline, wanted, pending;
    function failed() {
      pending = false;
      svg.style.opacity = "0";
      svg.setAttribute("aria-hidden", "true");
      caption.textContent = "Simulation unavailable";
      outcome.textContent = "Re-enter the slide to try again.";
      toggle.onclick = null;
      toggle.setAttribute("aria-disabled", "true");
    }
    async function run(line, workers) {
      wanted = workers;
      pending = true;
      toggle.setAttribute("aria-disabled", "true");
      caption.textContent = `Testing ${workers === 1 ? "one worker" : "three workers"}…`;
      outcome.textContent = "Resizing the same nine photos.";
      try {
        await line.reset();
        await line.commands.SetWorkers({ name: "Resize", workers });
        await line.commands.Inject({ count: 9 });
        await line.seek({ time: 4 });
      } catch {
        if (active === line) failed();
      }
    }
    return {
      el, group: "light",
      notes: "Illustrative counterfactual. Nine identical jobs arrive together, with unlimited waiting space and no transfer cost. Each worker takes two seconds per job. Predict whether three workers will finish all nine photos. Compare the same four-second snapshot: an empty queue does not mean every photo is done.",
      enter() {
        svg.style.opacity = "0";
        svg.setAttribute("aria-hidden", "true");
        pending = true;
        caption.textContent = "Starting simulation…";
        outcome.textContent = "";
        toggle.textContent = "Try 3 workers";
        toggle.setAttribute("aria-disabled", "true");
      },
      remaining: () => pending ? 1 : 0,
      leave() {
        scene?.destroy();
        circle?.destroy();
        scene = circle = active = baseline = toggle.onclick = null;
      },
      graph: {
        signals: {
          client: 500, send: { delay: 390, duration: 250 }, buffer: { delay: 610, duration: 510 },
          pull: { delay: 1040, duration: 245 }, rack: { delay: 1220, duration: 390 },
          result: { delay: 1520, duration: 450 }, mark: { delay: 1970, duration: 470 },
          elapsed: { from: "line.$time" }, arrived: { from: "line.arrived" }, done: { from: "line.completed" },
          waiting: { from: "line.stages.0.queued" }, busy: { from: "line.stages.0.busy" },
          workers: { from: "line.stages.0.workers" },
          bottleneck: { op: "select", args: ["waiting", "mark", 0] },
        },
        sim: {
          autostart: false,
          sims: { line: CracktroSim.pipeline({ stages: [{ name: "Resize", serviceTime: 2 }] }) },
          ready({ line }) {
            if (line.status === "FAILED") return failed();
            active = line;
            toggle.onclick = () => {
              if (!pending && active === line) run(line, wanted === 1 ? 3 : 1);
            };
            run(line, 1);
          },
        },
        render(frame) {
          // Reset, resize and injection publish intermediate frames. Compare only matched observations.
          const v = frame.values;
          if (v["--elapsed"] !== 4 || v["--workers"] !== wanted) return;
          scene ??= CracktroSketch.scene(svg, shapes);
          circle ??= CracktroSketch.annotate(svg, {
            id: "limit", kind: "circle", color: red, weight: 6, progress: "--bottleneck",
            target: { x: 1167, y: 166, width: 296, height: 128 },
          });
          scene.render(frame);
          circle.render(frame);
          if (!pending) return;
          pending = false;
          const queued = v["--waiting"], complete = v["--done"];
          const single = v["--workers"] === 1;
          if (single) baseline = { queued, complete };
          photos.textContent = `${v["--arrived"]} uploads`;
          waiting.textContent = `${queued} waiting`;
          processing.textContent = `${v["--busy"]} busy worker${single ? "" : "s"}`;
          done.textContent = `${complete} resized`;
          svg.setAttribute("aria-label", `After four seconds: ${photos.textContent}, ${waiting.textContent}, ${processing.textContent}, ${done.textContent}. ${queued ? "Resize capacity is the bottleneck." : "The queue is empty."}`);
          svg.removeAttribute("aria-hidden");
          svg.style.opacity = "1";
          caption.textContent = single ? "One worker · after 4 seconds" : "One vs. three workers · after 4 seconds";
          outcome.textContent = single ? `${queued} waiting. Could three workers clear the queue?`
            : `${baseline.queued} → ${queued} waiting · ${baseline.complete} → ${complete} resized`;
          toggle.textContent = single ? "Try 3 workers" : "Use 1 worker";
          toggle.setAttribute("aria-disabled", "false");
        },
      },
    };
  },
});
