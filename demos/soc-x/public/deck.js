(() => {
  const TITLE = "SOC-x";
  const palette = {
    paper: "#f6f3eb", ink: "#12283d", white: "#fffdf8",
    blue: "#005fb4", amber: "#955000", paleBlue: "#deedfc", paleGold: "#ffedc6",
  };
  const css = `
    .slide.sx {
      --paper:${palette.paper}; --ink:${palette.ink}; --muted:#455667; --surface:${palette.white};
      --azure:${palette.blue}; --amber:${palette.amber}; --tone:var(--ink); --tint:#e6e9e9;
      padding:54px 100px 148px; box-sizing:border-box; color:var(--ink); background:var(--paper);
      display:grid; grid-template-rows:44px 166px 460px 122px 38px; font:450 32px/1.25 var(--sans);
    }
    .sx * { box-sizing:border-box; }
    .sx :is(h1,h2,p,figure) { margin:0; color:inherit; }
    .sx a { color:var(--azure); text-underline-offset:.18em; text-decoration-thickness:2px; }
    .sx a:focus-visible { outline:4px solid currentColor; outline-offset:5px; }
    .sx .sx-provider { --tone:var(--azure); --tint:${palette.paleBlue}; }
    .sx .sx-local { --tone:var(--amber); --tint:${palette.paleGold}; }
    .sx-mast,.sx-label,.sx-cite,.sx-seal { font:650 23px/1.3 var(--mono); }
    .sx-mast { display:flex; align-items:flex-start; gap:26px; letter-spacing:.07em; text-transform:uppercase; }
    .sx-mast::before { content:""; width:52px; height:27px; transform:skew(-28deg); margin:0 4px 0 7px;
      background:linear-gradient(to right,#0075da 46%,transparent 46% 54%,#edaa31 54%); }
    .sx-mast span:last-child { margin-left:auto; color:var(--muted); }
    .sx-head { display:grid; gap:12px; align-content:center; padding-bottom:20px; }
    .sx h2 { font:700 82px/1.02 var(--display); letter-spacing:-.045em; text-wrap:balance; }
    .sx h2.sx-long { font-size:66px; }
    .sx .sx-lead { font-size:34px; color:var(--muted); }
    .sx-art { position:relative; min-width:0; min-height:0; }
    .sx-scene { display:block; width:100%; height:100%; font-family:var(--sans); }
    .sx-paint { animation:sx-ink .48s ease-out both paused; }
    @keyframes sx-ink {
      from { opacity:.55; transform:translateY(12px); }
      to { opacity:1; transform:translateY(0); }
    }
    .sx-scene [data-cr-chart-mark] { animation:sx-reveal .46s ease-out both paused; }
    .sx-scene path[data-cr-chart-mark] { stroke-dasharray:1; animation:sx-trace .46s ease-out both paused; }
    @keyframes sx-reveal { from { opacity:.12; } to { opacity:1; } }
    @keyframes sx-trace { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .sx[data-cr-frame][data-cr-reframe] .sx-paint:has(> .sx-focus) > :not(.sx-focus) { display:none; }
    .sx-note { display:flex; align-items:center; gap:24px; font-size:35px; font-weight:620; text-wrap:pretty; }
    .sx-note:not(:empty)::before { content:"↳"; color:var(--tone); font:700 52px/1 var(--mono); }
    .sx-note span { animation:sx-print .32s ease-out both paused; }
    @keyframes sx-print { from { opacity:.25; transform:translateX(-14px); } }
    .sx-cite { display:flex; gap:36px; font-size:21px; align-items:center; }

    .sx-scale { display:grid; grid-auto-rows:1fr; padding:54px 0 28px;
      border-block:2px solid var(--ink); background:var(--surface); }
    .sx-label { color:var(--tone); letter-spacing:.035em; text-transform:uppercase; }
    .sx-track { display:grid; grid-template-columns:30% 53% 17%; align-items:center;
      background:var(--surface); --cr-tween:background-color .25s ease; }
    .sx-track[aria-current="step"] { background:var(--tint); box-shadow:inset 10px 0 var(--tone); }
    .sx-track[data-wait] { visibility:hidden; }
    .sx-track > div:first-child { padding:0 28px; }
    .sx-name { font:720 36px/1.18 var(--sans); letter-spacing:-.035em; text-wrap:balance; }
    .sx-track .sx-detail { font:600 25px/1.3 var(--mono); padding-left:32px; color:var(--tone); }
    .sx-rail { position:relative; height:38px; background:#dfe3e3; }
    .sx-fill { position:absolute; height:100%; background:var(--tone); transform:scaleY(.72);
      --cr-tween:transform .48s ease-in-out; }
    .sx-point { translate:-50% 0; rotate:45deg; aspect-ratio:1; transform:scale(.72); }
    .sx-track[aria-current="step"] .sx-fill { transform:scale(1); }
    .sx-axis,.sx-guide { position:absolute; left:30%; right:17%; top:14px; display:flex; justify-content:space-between; }
    .sx-guide { top:56px; bottom:22px; }
    .sx-needle { position:absolute; inset:0 auto 0 0; border-left:4px dashed var(--ink);
      filter:drop-shadow(2px 0 var(--surface)); --cr-tween:left .46s ease-in-out; }
    .sx-needle:not(:empty) { padding-left:14px; white-space:nowrap; font:650 23px/1.1 var(--mono); }
    .sx[data-cr-reframe] .sx-scale { padding:0; background:none; border:0; }
    .sx[data-cr-reframe] :is(.sx-axis,.sx-guide,.sx-track > div:first-child,.sx-seal) { display:none; }
    .sx[data-cr-reframe] .sx-track { grid-template-columns:40% 18%; justify-content:center; background:none; box-shadow:none; }
    .sx[data-cr-reframe] .sx-rail { height:76px; }
    .sx[data-cr-reframe] .sx-fill { transform:none; }
    .sx[data-cr-reframe] .sx-detail { font-size:44px; }

    .sx.sx-cover { grid-template:44px 680px 110px 44px / 1.16fr 1fr; }
    .sx-cover :is(.sx-mast,.sx-note,.sx-cite) { grid-column:1/-1; }
    .sx-cover .sx-head { gap:36px; }
    .sx h1 { font:700 262px/1 var(--display); letter-spacing:-.075em; }
    .sx-cover .sx-lead { font:500 48px/1.2 var(--sans); max-width:850px; text-wrap:balance; color:var(--ink); }
    .sx-dossier { position:absolute; inset:76px 96px; padding:48px; transform:rotate(-7deg);
      background:#f5b53e; border-radius:0 14px 14px 14px; box-shadow:0 16px 24px #12283d25; }
    .sx-dossier::before { content:""; position:absolute; left:0; top:-30px; width:36%; height:32px;
      border-radius:12px 12px 0 0; background:inherit; }
    .sx-dossier:last-child { transform:rotate(6deg) translate(32px,24px); background:var(--azure); color:white;
      display:grid; place-items:center; animation:sx-file .65s ease-out both paused; }
    .sx-cross { display:grid; place-items:center; }
    .sx-cross::before,.sx-cross::after { content:""; grid-area:1/1; width:78px; height:368px; transform:rotate(40deg); background:var(--surface); }
    .sx-cross::after { transform:rotate(-40deg); background:#f5b53e; }
    .sx-seal { position:absolute; bottom:28px; right:30px; padding:17px; border:5px double currentColor; background:var(--azure); }
    @keyframes sx-file { from { transform:translate(-24px,-18px) rotate(-7deg); } }
    .sx[data-cr-frame]:not(.active) .cr-motion, .motion-off .sx .cr-motion { animation:none; --cr-tween:none; }
  `;

  function kit({ h, s, stepper, preview }) {
    const div = (cls, ...kids) => h("div", { class: cls }, kids);
    const label = text => h("span", { class: "sx-label" }, text);
    const tone = row => `sx-${row.tone || "ink"}`;

    function drawScene(svg, scene, i) {
      const layer = s("g", { class: "sx-paint cr-motion" });
      let parent = layer;
      const add = (tag, attrs, ...kids) => {
        const node = s(tag, attrs, ...kids);
        parent.append(node);
        return node;
      };
      scene({
        i, ...palette,
        mark(node) {
          svg.setAttribute("data-cr-chart", "");
          node.setAttribute("data-cr-chart-mark", "");
          node.classList.add("cr-motion");
          if (node.localName === "path") node.setAttribute("pathLength", "1");
        },
        box: (x, y, width, height, fill, rx = 0) => add("rect", { x, y, width, height, fill, rx }),
        line: (x1, y1, x2, y2, stroke, width = 5, dashed = false) =>
          add("line", { x1, y1, x2, y2, stroke, "stroke-width": width, "stroke-dasharray": dashed ? "14 10" : "none" }),
        text: (x, y, value, size = 40, fill = palette.ink, anchor = "middle", weight = 700) =>
          add("text", { x, y, fill, "font-size": size, "text-anchor": anchor, "font-weight": weight }, String(value)),
        dot: (cx, cy, r, fill) => add("circle", { cx, cy, r, fill }),
        path: (d, fill, stroke = "none", width = 0) => add("path", { d, fill, stroke, "stroke-width": width }),
        focus(draw) {
          const before = parent;
          parent = s("g", { class: "sx-focus" });
          before.append(parent);
          draw();
          parent = before;
        },
      });
      svg.replaceChildren(layer);
    }

    // preview() accepts SVG roots, not groups. Measure the emblem only when mounted.
    function frameScene(svg) {
      const emblem = svg.querySelector(".sx-paint > .sx-focus:only-of-type");
      if (!emblem) return preview(svg, "visual");
      const { x, y, width, height } = emblem.getBBox();
      const left = Math.max(0, x - 24) / 1720, top = Math.max(0, y - 24) / 460;
      const right = Math.min(1, (x + width + 24) / 1720), bottom = Math.min(1, (y + height + 24) / 460);
      preview(svg, "visual", undefined, [left, top, right - left, bottom - top]);
    }

    function caseFile({ kind, kicker, title, lead, ref, rows = [], axis, scene, sceneLabel,
      states = [{}], sources = [] }) {
      const cover = kind === "cover";
      const items = [];
      let svg, needle;
      const art = div("sx-art");
      if (scene) {
        svg = s("svg", { class: "sx-scene", viewBox: "0 0 1720 460", role: "img", "aria-label": sceneLabel || title });
        art.append(preview(svg, "visual"));
      } else if (cover) {
        art.setAttribute("role", "img");
        art.setAttribute("aria-label", `Blue case folder marked X over an amber folder. ${ref || TITLE}`);
        art.append(div("sx-dossier"), div("sx-dossier cr-motion", div("sx-cross"), ref ? div("sx-seal", ref) : null));
        preview(art, "visual", undefined, [.05, .01, .9, .98]);
      } else if (kind === "timeline" || kind === "bars") {
        const bars = kind === "bars";
        const max = bars ? Math.max(...rows.map(r => r.days)) : 100;
        art.classList.add("sx-scale");
        art.setAttribute("data-cr-chart", kind);
        art.append(div("sx-axis", (axis || ["0 days", `${max} days`]).map(label)));
        for (const r of rows) {
          const start = bars ? 0 : r.start;
          const end = bars ? r.days : r.end ?? start;
          const fill = h("div", { class: `sx-fill cr-motion${end === start ? " sx-point" : ""}`, "data-cr-chart-mark": "",
            style: { left: `${100 * start / max}%`, width: end === start ? "" : `${100 * (end - start) / max}%` } });
          const track = div(`sx-track cr-motion ${tone(r)}`, div("", label(r.label), div("sx-name", r.title)),
            div("sx-rail", fill), div("sx-detail", bars ? `${r.days} days` : r.detail));
          items.push(track);
          art.append(track);
        }
        needle = div("sx-needle cr-motion");
        art.append(div("sx-guide", needle));
        preview(art, "visual", undefined, [.18, 0, .64, 1]);
      }

      const heading = h(cover ? "h1" : "h2", {}, title);
      heading.classList.toggle("sx-long", heading.textContent.length > 38);
      const note = div("sx-note"), cite = div("sx-cite");
      const el = h("section", { class: `slide sx${cover ? " sx-cover" : ""}` },
        div("sx-mast", h("span", {}, kicker), h("span", {}, cover ? "" : ref || TITLE)),
        div("sx-head", preview(heading, "title"), lead ? h("p", { class: "sx-lead" }, lead) : null),
        art, note, cite);
      if (svg) el.addEventListener("cracktro:spatial-frame", () => {
        if (el.hasAttribute("data-cr-frame")) frameScene(svg);
      });

      function paint(i) {
        const state = states[i];
        if (svg) drawScene(svg, scene, i);
        const picks = [state.pick ?? []].flat();
        items.forEach((node, index) => {
          node.setAttribute("aria-current", picks.includes(index) ? "step" : "false");
          node.toggleAttribute("data-wait", i < (rows[index].from || 0));
        });
        const selected = rows[picks[0]];
        if (needle) {
          needle.hidden = state.mark == null;
          needle.style.left = `${state.mark || 0}%`;
          needle.textContent = state.markLabel || "";
        }
        note.className = `sx-note ${tone(selected || {})}`;
        note.replaceChildren(...(state.note ? [h("span", { class: "cr-motion" }, state.note)] : []));
        cite.replaceChildren(...(state.sources ?? sources).map(([text, href]) =>
          h("a", { href, target: "_blank", rel: "noopener noreferrer" }, text, " ↗")));
      }
      if (states.length === 1) {
        paint(0);
        return { el };
      }
      return { el, stepNav: true, ...stepper(states.length - 1, { el, onStep: paint }) };
    }
    return { TITLE, caseFile };
  }

  // A paired call and reply over a soft, uneven pulse. The extra tick joins only on the trail.
  const sound = window.CracktroDeck.synth({ muted: false, soundtrack: {
    seed: 8, bpm: 88, key: "D", scale: "dorian",
    motifs: {
      call: { degrees: [8, 12, null, 10, 9, null, 5, null] },
      reply: { degrees: [8, 10, null, 12, 13, 12, null, 9] },
      resolve: { degrees: [10, 9, null, 5, 8, null, 3, null] },
      pulse: { degrees: [1, null, null, 5, null, null, 3, null] },
    },
    layers: {
      lead: { instrument: "bloom", motif: ["call", "reply", "call", "resolve"], everyBars: 2, gain: .074, cutoff: 1150 },
      bass: { instrument: "bass", motif: "pulse", beats: .5, transpose: -12, gain: .018 },
      beat: { instrument: "kick", everyBars: 1, gain: .012 },
    },
    bands: { trail: { tick: { instrument: "mechanical", everyBars: .5, sync: "deck", gain: .009 } } },
  } });
  window.CracktroDeck.create({
    width: 1920, height: 1080, scheme: "light", css, kit, sound, autoStep: false, frameAnimations: true,
    solo: { cover: TITLE, question: "Day eight", reports: "Report types",
      "soc-1": "SOC 1 · Financial reporting", "soc-2": "SOC 2 · Trust services", "soc-3": "SOC 3 · Public assurance",
      github: "GitHub Enterprise Cloud", trail: "Change evidence", close: "The joined record" },
    spatial: { panelsPerSpread: 5, panels: {
      "financial-scope": { breakBefore: true }, boundary: { breakBefore: true },
      "public-assurance": { breakBefore: true }, "find-report": { breakBefore: true }, "change-record": { breakBefore: true },
    } },
    skins: { dossier: {
      title: "Case file", scheme: "light",
      band: { light: true, base: [246,243,235], pal: ["#f6f3eb","#f6f3eb","#f6f3eb","#f6f3eb"],
        grid: [18,40,61,0,0], accent: ["#005fb4","#955000","#12283d","#455667"] },
      tokens: { "--ui-accent": "#005fb4" }, sound: { ui: .4 },
      loader: { "--ld-bg": "#f6f3eb", "--ld-fg": "#12283d", "--ld-accent": "#005fb4", "--ld-track": "#edaa31" },
    } },
    type: {
      display: 'Georgia, "Times New Roman", serif',
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
  });
})();
