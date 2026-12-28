(() => {
  const TITLE = "SOC-x";
  const css = `
    .slide.sx {
      --paper:#f6f3eb; --ink:#12283d; --muted:#455667; --rule:#b8bdb9; --surface:#fffdf8;
      --azure:#005fb4; --amber:#955000; --tone:var(--ink); --tint:#e6e9e9;
      padding:54px 100px 148px; box-sizing:border-box; color:var(--ink); background:var(--paper);
      display:grid; grid-template-rows:44px 166px 460px 122px 38px; font:450 32px/1.25 var(--sans);
    }
    .sx * { box-sizing:border-box; }
    .sx :is(h1,h2,p,figure) { margin:0; color:inherit; }
    .sx a { color:var(--azure); text-underline-offset:.18em; text-decoration-thickness:2px; }
    .sx a:focus-visible { outline:4px solid currentColor; outline-offset:5px; }
    .sx .sx-provider { --tone:var(--azure); --tint:#deedfc; }
    .sx .sx-local { --tone:var(--amber); --tint:#ffedc6; }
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
    .sx-label { color:var(--tone); letter-spacing:.035em; text-transform:uppercase; }
    .sx-name { display:block; font:720 58px/1.1 var(--sans); letter-spacing:-.035em; text-wrap:balance; }
    .sx .sx-detail { font-size:34px; line-height:1.3; }
    .sx-item { background:var(--surface); --cr-tween:background-color .25s ease, transform .3s ease; }
    .sx-item[aria-current="step"] { background:var(--tint); box-shadow:inset 10px 0 var(--tone); }
    .sx-art [data-wait] { visibility:hidden; }
    .sx-note { display:flex; align-items:center; gap:24px; font-size:35px; font-weight:620; text-wrap:pretty; }
    .sx-note:not(:empty)::before { content:"↳"; color:var(--tone); font:700 52px/1 var(--mono); }
    .sx-note span { animation:sx-print .32s ease-out both paused; }
    @keyframes sx-print { from { opacity:.25; transform:translateX(-14px); } }
    .sx-cite { display:flex; gap:36px; font-size:21px; align-items:center; }

    .sx-table { width:100%; height:100%; table-layout:fixed; border-collapse:collapse; text-align:left; }
    .sx-table :is(th,td) { border-bottom:2px solid var(--rule); padding:7px 26px; }
    .sx-table thead th { background:var(--ink); color:var(--surface); height:55px; }
    .sx-table thead th:first-child { width:22%; }
    .sx-table thead th:nth-child(2) { width:33%; }
    .sx-table tbody th { color:var(--tone); font-size:34px; }
    .sx-table td { font-size:30px; }
    .sx-table td:first-of-type { font-weight:650; }

    .sx-spotlight { display:grid; grid-template-columns:36% 1fr; gap:32px; }
    .sx-index { display:grid; grid-auto-rows:1fr; }
    .sx-index .sx-item { display:flex; align-items:center; gap:24px; padding:0 28px; border-bottom:2px solid var(--rule); font-weight:620; }
    .sx-index .sx-item[aria-current="step"] { transform:translateX(12px); }
    .sx-excerpt { display:grid; gap:24px; padding:48px 58px; align-content:center;
      background:var(--tint); border-left:12px solid var(--tone); }
    .sx-excerpt .sx-name { color:var(--tone); font:700 70px/1.08 var(--display); }

    .sx-records,.sx-finale { display:grid; grid-auto-flow:column; grid-auto-columns:1fr; gap:32px; }
    .sx-record { display:grid; grid-template-rows:auto 1fr auto; padding:38px 42px 44px;
      border-top:14px solid var(--tone); box-shadow:0 6px 0 #12283d18; }
    .sx-record .sx-label { border-bottom:2px dashed var(--rule); padding-bottom:22px; }
    .sx-record .sx-name { align-self:center; color:var(--tone); }
    .sx-record[aria-current="step"] { transform:translateY(-12px); }
    .sx-joined { gap:200px; }
    .sx-join { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; }
    .sx-join::before { content:""; position:absolute; width:200px; border-top:5px solid var(--ink); }
    .sx-seal { position:relative; padding:17px; border:5px double currentColor; background:var(--surface); }
    .sx-finale .sx-record { border-top-width:24px; }
    .sx-finale .sx-seal { color:var(--surface); background:var(--ink); transform:rotate(-6deg); }
    .sx-finale .sx-join { animation:sx-stamp .48s ease-out both paused; }
    @keyframes sx-stamp { from { opacity:.1; transform:scale(1.24); } }

    .sx-scale { display:grid; grid-auto-rows:1fr; padding:54px 0 28px;
      border-block:2px solid var(--ink); background:var(--surface); }
    .sx-track { display:grid; grid-template-columns:30% 53% 17%; align-items:center; }
    .sx-track > div:first-child { padding:0 28px; }
    .sx-track .sx-name { font-size:36px; line-height:1.18; }
    .sx-track .sx-detail { font:600 25px/1.3 var(--mono); padding-left:32px; color:var(--tone); }
    .sx-rail { position:relative; height:38px; background:#dfe3e3; }
    .sx-fill { position:absolute; height:100%; background:var(--tone); }
    .sx-point { transform:translate(-50%) rotate(45deg); width:38px; }
    .sx-axis,.sx-guide { position:absolute; left:30%; right:17%; top:14px; display:flex; justify-content:space-between; }
    .sx-guide { top:56px; bottom:22px; }
    .sx-needle { position:absolute; inset:0 auto 0 0; border-left:4px dashed var(--ink);
      filter:drop-shadow(2px 0 var(--surface)); --cr-tween:left .46s ease-in-out; }
    .sx-needle:not(:empty) { padding-left:14px; white-space:nowrap; font:650 23px/1.1 var(--mono); }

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
    .sx-dossier .sx-seal { position:absolute; bottom:28px; right:30px; background:var(--azure); }
    @keyframes sx-file { from { transform:translate(-24px,-18px) rotate(-7deg); } }
    .sx[data-cr-frame]:not(.active) .cr-motion, .motion-off .sx .cr-motion { animation:none; --cr-tween:none; }
  `;

  function kit({ h, stepper, preview }) {
    const div = (cls, ...kids) => h("div", { class: cls }, kids);
    const label = text => h("span", { class: "sx-label" }, text);
    const copy = row => [h("strong", { class: "sx-name" }, row.title), h("p", { class: "sx-detail" }, row.detail)];
    const tone = row => `sx-${row.tone || "ink"}`;

    function caseFile({ kind = "table", kicker, title, lead, ref, rows = [], columns, join, axis,
      states = [{}], sources = [], visual, focus, onStep }) {
      const cover = kind === "cover";
      const items = [];
      const item = (tag, row, cls, ...kids) => {
        const node = h(tag, { class: `sx-item cr-motion ${tone(row)} ${cls}` }, kids);
        items.push(node);
        return node;
      };
      let excerpt, needle, seal;
      const art = div("sx-art");
      if (visual) {
        art.append(visual);
      } else if (cover) {
        art.append(div("sx-dossier"), div("sx-dossier cr-motion", div("sx-cross"), ref ? div("sx-seal", ref) : null));
      } else if (kind === "table") {
        art.append(h("table", { class: "sx-table" },
          h("thead", {}, h("tr", {}, columns.map(text => h("th", { scope: "col", class: "sx-label" }, text)))),
          h("tbody", {}, rows.map(r => item("tr", r, "", h("th", { scope: "row" }, r.label),
            h("td", {}, r.title), h("td", {}, r.detail))))));
      } else if (kind === "spotlight") {
        art.classList.add("sx-spotlight");
        excerpt = div("sx-excerpt");
        art.append(div("sx-index", rows.map((r, i) => item("div", r, "", label(`0${i + 1}`), r.label))), excerpt);
      } else if (kind === "timeline" || kind === "bars") {
        const bars = kind === "bars";
        const max = bars ? Math.max(...rows.map(r => r.days)) : 100;
        art.classList.add("sx-scale");
        art.setAttribute("data-cr-chart", kind);
        art.append(div("sx-axis", (axis || ["0 days", `${max} days`]).map(label)));
        for (const r of rows) {
          const start = bars ? 0 : r.start;
          const end = bars ? r.days : r.end ?? start;
          const fill = h("div", { class: `sx-fill${end === start ? " sx-point" : ""}`, "data-cr-chart-mark": "",
            style: { left: `${100 * start / max}%`, width: end === start ? "" : `${100 * (end - start) / max}%` } });
          art.append(item("div", r, "sx-track", div("", label(r.label), div("sx-name", r.title)),
            div("sx-rail", fill), div("sx-detail", bars ? `${r.days} days` : r.detail)));
        }
        needle = div("sx-needle cr-motion");
        art.append(div("sx-guide", needle));
      } else {
        art.classList.add(kind === "finale" ? "sx-finale" : "sx-records");
        art.append(...rows.map(r => item("article", r, "sx-record", label(r.label), copy(r))));
        if (join) {
          art.classList.add("sx-joined");
          seal = div("sx-join cr-motion", div("sx-seal", join));
          art.append(seal);
        }
      }

      const heading = h(cover ? "h1" : "h2", {}, title);
      heading.classList.toggle("sx-long", heading.textContent.length > 38);
      const note = div("sx-note"), cite = div("sx-cite");
      const el = h("section", { class: `slide sx${cover ? " sx-cover" : ""}` },
        div("sx-mast", h("span", {}, kicker), h("span", {}, cover ? "" : ref || TITLE)),
        div("sx-head", preview(heading, "title"), lead ? h("p", { class: "sx-lead" }, lead) : null),
        preview(art, "visual", undefined, focus), note, cite);

      function paint(i, total, meta) {
        const state = states[i];
        const picks = [state.pick ?? (excerpt ? 0 : [])].flat();
        items.forEach((node, index) => {
          node.setAttribute("aria-current", picks.includes(index) ? "step" : "false");
          node.toggleAttribute("data-wait", i < (rows[index].from || 0));
        });
        const selected = rows[picks[0]];
        if (excerpt) {
          excerpt.className = `sx-excerpt ${tone(selected)}`;
          excerpt.replaceChildren(...copy(selected));
        }
        if (needle) {
          needle.hidden = state.mark == null;
          needle.style.left = `${state.mark || 0}%`;
          needle.textContent = state.markLabel || "";
        }
        seal?.toggleAttribute("data-wait", rows.some(row => i < row.from));
        note.className = `sx-note ${tone(selected || {})}`;
        note.replaceChildren(...(state.note ? [h("span", { class: "cr-motion" }, state.note)] : []));
        cite.replaceChildren(...(state.sources ?? sources).map(([text, href]) =>
          h("a", { href, target: "_blank", rel: "noopener noreferrer" }, text, " ↗")));
        onStep?.(i, state, meta);
      }
      if (states.length === 1) {
        paint(0, 0, { instant: true });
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
