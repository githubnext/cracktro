(() => {
  const { turns } = window.TokengeistTrace;
  const positions = { 1: [145, 138], 2: [435, 138], 3: [725, 138], 4: [725, 311], 5: [1015, 138], 6: [1305, 138] };
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return node;
  };
  function graph(id) {
    const el = svg("svg", { class: "tg-graph", viewBox: "0 0 1450 402", "aria-hidden": "true",
      ...(["collapse", "lab"].includes(id) ? { "data-cr-chart": "" } : {}) });
    const defs = svg("defs", {});
    for (const [kind, fill] of [["score", "#155276"], ["struct", "#9d4418"]]) {
      const marker = svg("marker", { id: `${id}-${kind}`, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 3, markerHeight: 3, orient: "auto" });
      marker.append(svg("path", { d: "M0 0 L10 5 L0 10 Z", fill }));
      defs.append(marker);
    }
    el.append(defs);
    const wires = svg("g", {});
    el.append(wires);
    const nodes = turns.map(({ id: turnId }) => {
      const labels = ["Build ID", "Lookup call", "12 minutes", "15 min cap", "12 < 15", "Within budget"];
      const roles = ["USER", "ASSISTANT", "TOOL", "USER", "ASSISTANT", "ASSISTANT"];
      const [x, y] = positions[turnId];
      const node = svg("g", { transform: `translate(${x} ${y})`, class: "tg-node", "data-turn": turnId, "data-role": roles[turnId - 1] });
      node.append(svg("rect", { x: -103, y: -57, width: 206, height: 114, rx: 12 }),
        svg("text", { x: -83, y: -14, class: "tg-node-role" }, turnId === 5 ? "T5 / RESTATEMENT" : `T${turnId} / ${roles[turnId - 1]}`),
        svg("text", { x: -83, y: 29, class: "tg-node-label" }, labels[turnId - 1]));
      el.append(node);
      return node;
    });
    if (id === "title-trace") {
      el.append(svg("text", { x: 1130, y: 170, fill: "#9d4418", style: "font:700 86px Georgia,serif" }, "?"));
    }
    let active = new Set();
    return {
      el,
      paint({ edges, reached }, animate = true) {
        const previous = active;
        active = new Set(edges.map(edge => `${edge.from}-${edge.to}`));
        wires.replaceChildren(...edges.map(({ from, to, structural }) => {
          const [sx, sy] = positions[from];
          const [tx, ty] = positions[to];
          const start = sx - 105, end = tx + 109;
          const same = sy === ty && sx - tx === 290;
          const d = same ? `M ${start} ${sy} H ${end}` :
            `M ${start} ${sy} C ${start - 32} ${Math.max(sy, ty) + 115}, ${end + 32} ${Math.max(sy, ty) + 77}, ${end} ${ty}`;
          const key = `${from}-${to}`;
          const kind = structural ? "struct" : "score";
          const line = svg("path", { d, class: `tg-wire ${structural ? "tg-struct" : ""} ${animate && !previous.has(key) ? "tg-draw" : ""}`,
            pathLength: 1, "data-cr-chart-mark": "", "marker-end": `url(#${id}-${kind})` });
          return line;
        }));
        for (const node of nodes) {
          const id = Number(node.dataset.turn);
          node.classList.toggle("tg-reached", id === 6 || reached.includes(id));
        }
      },
    };
  }
  const framer = preview => (h, kicker, title, lead, ...content) =>
    h("section", { class: "slide tg" }, h("header", {},
      h("p", { class: "tg-kicker" }, kicker), preview(h("h2", {}, title), "title"), h("p", { class: "tg-lead" }, lead)), ...content);
  const css = `
    .tg { box-sizing:border-box; padding: 92px 126px 80px; color:#15283c; background:#fff;
      font: 400 35px/1.35 system-ui,sans-serif; }
    .tg h1,.tg h2,.tg p { margin:0; }
    .tg h1,.tg h2 { color:#102d48; font: 700 76px/1.06 Georgia,serif; letter-spacing:-.035em; }
    .tg h1 { font-size: 154px; }
    .tg header { display:grid; gap:18px; }
    .tg .tg-kicker { color:#9d4418; font: 750 23px/1.2 system-ui,sans-serif; letter-spacing:.18em; text-transform:uppercase; }
    .tg .tg-lead { color:#324c65; max-width:1420px; }
    .tg-graph { display:block; width:100%; height:440px; margin:15px 0 0; overflow:visible; }
    .tg-node rect { fill:#f4f7fa; stroke:#9baebb; stroke-width:2; }
    .tg-node.tg-reached rect { fill:#e1f1f7; stroke:#155276; stroke-width:4; }
    .tg-node.tg-reached[data-role="USER"] rect { fill:#fff0dc; stroke:#9d4418; }
    .tg-node[data-turn="5"] rect { stroke-dasharray:8 6; }
    .tg-node text { fill:#15283c; }
    .tg-node-role { font:700 13px ui-monospace,monospace; letter-spacing:.06em; }
    .tg-node-label { font:700 24px system-ui,sans-serif; }
    .tg-wire { fill:none; stroke:#155276; stroke-width:5; }
    .tg-struct { stroke:#9d4418; stroke-dasharray:.13 .09; }
    .tg-draw { animation: tg-ink 410ms ease-out both paused; }
    .tg-edge-label { fill:#163f58; font:700 17px ui-monospace,monospace; }
    @keyframes tg-ink { from { opacity:.15; stroke-dasharray:1; stroke-dashoffset:1; } to { opacity:1; stroke-dashoffset:0; } }
    .tg-status { min-height:80px; color:#102d48; font-size:32px; font-weight:690; }
    .tg-hint { color:#435b70; font-size:25px; }
    .tg-controls { display:flex; flex-wrap:wrap; align-items:center; gap:25px; margin:8px 0 18px; }
    .tg-controls label { display:flex; align-items:center; gap:13px; font-size:26px; font-weight:700; }
    .tg select,.tg button { font:inherit; font-size:25px; color:#153853; background:#f0f7fa; border:2px solid #47708f;
      border-radius:9px; padding:10px 18px; cursor:pointer; }
    .tg .cr-bib-footer { max-width:86%; }
    .tg .cr-bib-footer .cr-cite { font-size:20px; padding:6px 8px; }
    .tg :focus-visible { outline:5px solid #9d4418; outline-offset:4px; }
    .tg-chart { margin: 60px 0 38px; }
    .tg-comparison { display:grid; grid-template-columns:285px 1fr; gap:25px; align-items:center; min-height:130px; }
    .tg-metric { font-size:34px; font-weight:700; }
    .tg-track { position:relative; height:6px; background:#d6e1e9; margin-right:40px; }
    .tg-dot { position:absolute; width:24px; height:24px; top:-9px; transform:translateX(-50%); border-radius:50%;
      box-sizing:border-box; border:4px solid #155276; background:#fff; }
    .tg-dot.rec { background:#155276; }
    .tg-dot-label { position:absolute; top:-54px; transform:translateX(-50%); white-space:nowrap; font-size:25px; font-weight:700; }
    .tg-mark { position:absolute; top:-3px; height:12px; background:#155276; transform-origin:left;
      animation: tg-grow 540ms ease-out both paused; }
    .tg-axis { display:flex; justify-content:space-between; margin:-7px 40px 0 310px; font-size:23px; color:#435b70; }
    @keyframes tg-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .tg-map { margin:95px 0 60px; display:grid; grid-template-columns:1fr 300px 1.15fr; align-items:center; gap:28px; }
    .tg-map div { border:4px solid #155276; border-radius:18px; padding:34px; background:#edf6fb; }
    .tg-map strong { display:block; font-size:55px; }
    .tg-map .tg-change { font:700 72px/1 Georgia,serif; color:#9d4418; text-align:center; }
    @media (prefers-reduced-motion:reduce) { .tg-draw,.tg-mark { animation:none; } }
    .tg[data-cr-frame]:not(.active) :is(.tg-draw,.tg-mark,.tg-signal,.tg-ghost,.tg-engine,.tg-run,.tg-gate,
      .tl-grow,.tl-flow,.tl-draw,.result-ink,.ns-thread,.ns-lens,.ns-strike,.ns-stamp,
      .atlas-focus,.atlas-gain span,.atlas-path,.atlas-bar-mark) { animation:none; }
    .motion-off .tg-draw,.motion-off .tg-mark { animation:none; }
  `;
  const theme = {
    base: [255, 255, 255], pal: ["#edf3f7", "#e7f0f6", "#f7f9fb", "#f3ebe4"],
    grid: [30, 66, 91, 0, 0], accent: ["#155276", "#296a8f", "#9d4418", "#28465d"],
    cell: 40, ang: 0, prog: [0], light: true, blend: "multiply",
  };
  const { academic } = window.CracktroDeck.skins;
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack: {
    // Afterimage: a trail of three notes, replayed backwards and fading into a lower register.
    key: "A", bpm: 80,
    motifs: {
      backward: { degrees: [null, 9, null, 5, null, null, 1] },
      trace: { degrees: [8, 13, 12, null, 10, null, 8, 10, null, 12, null, 13] },
      imprint: { degrees: [12, 13, 8, null, 10, 8, null, 12, 13, null, 8, null] },
      fade: { degrees: [12, 13, 8, null, 10, null, 8, null, 5, 6, 3, null] },
      shadow: { degrees: [1, null, null, 5, null, 3, null, null, 1, null, 5, null] },
    },
  } });
  window.CracktroDeck.create({
    frameAnimations: true,
    width: 1920, height: 1080, css, scheme: "light",
    sound,
    skins: { academic: { ...academic, sound: { ui: 0 } } }, skin: "academic",
    themes: { intro: theme, story: theme, finale: theme, "atlas-method": theme, "atlas-results": theme },
    solo: { intro: "Tokengeist", "atlas-method": "Evidence atlas: method and benchmark", "atlas-results": "Evidence atlas: results and tuning" },
    last: "atlas-results", captions: window.CracktroCaptions,
    // One wide story diagram per page instead of four narrow columns.
    spatial: { bands: { story: { panelsPerSpread: 2 } } },
    kit: ({ preview }) => ({ graph, frame: framer(preview) }),
  });
})();
