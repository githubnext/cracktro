(() => {
  const deck = window.CracktroDeck;
  const css = `
    .slide.lab-frame {
      background: var(--lab-paper);
      color: var(--lab-ink);
      display: grid;
      grid-template-columns: 510px minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr) auto;
      column-gap: 48px;
      row-gap: 30px;
      padding: 82px 126px 105px;
      text-align: left;
      font: 400 30px/1.25 var(--sans);
    }
    .lab-frame .lab-head { grid-column: 1 / -1; align-self: start; }
    .lab-frame .lab-wordmark { color: var(--lab-cool); }
    .lab-kicker, .lab-footer, .lab-frame .lab-label {
      font: 650 20px/1.25 var(--mono); letter-spacing: .12em; text-transform: uppercase;
    }
    .lab-frame :is(h1, h2) { margin: 14px 0 0; font: 800 83px/.99 var(--display); letter-spacing: -.044em; color: inherit; }
    .lab-frame .lab-side { display: grid; align-content: center; gap: 25px; min-width: 0; align-self: stretch; }
    .lab-frame .lab-lead { margin: 0; font-size: 39px; font-weight: 690; line-height: 1.13; text-wrap: pretty; }
    .lab-frame .lab-detail { display: grid; align-content: start; gap: 16px; min-width: 0; }
    .lab-frame .lab-detail > :is(p, ul, ol) { margin: 0; }
    .lab-frame .lab-visual { display: grid; align-content: center; min-width: 0; min-height: 0; }
    .lab-frame .lab-visual > svg { display: block; width: 100%; max-height: 100%; overflow: visible; }
    .lab-frame .lab-visual svg { font-family: var(--sans); }
    .lab-board svg { display: block; }
    .lab-board text { font: 750 32px var(--sans); }
    .lab-board [data-viz-group="mono"] { font: 650 22px var(--mono); letter-spacing: .045em; }
    .lab-board rect { rx: 14px; fill: var(--lab-paper); stroke: var(--lab-rule); stroke-width: 2; }
    .lab-board [data-viz-group="panel"] { rx: 24px; fill: var(--lab-panel); }
    .lab-board [data-viz-group="tile"] { rx: 9px; stroke: var(--lab-ink); stroke-width: 2; }
    .lab-board polyline { stroke-linecap: round; stroke-linejoin: round; }
    .lab-frame .lab-actions[hidden] { display: none; }
    .lab-frame .lab-footer { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 25px; border-top: 2px solid var(--lab-rule); padding-top: 16px; letter-spacing: .05em; }
    .lab-footer a { color: var(--lab-cool); }
    .lab-tag { color: var(--lab-hot); }
    .lab-frame .lab-actions { display: flex; flex-wrap: wrap; gap: 14px; }
    .lab-frame button:not(.cr-evb), .lab-frame .lab-math {
      border: 2px solid var(--lab-ink); background: var(--lab-paper); color: var(--lab-ink);
      font: 680 22px/1.15 var(--sans); border-radius: 10px; padding: 12px 18px; cursor: pointer;
    }
    .lab-frame button:not(.cr-evb):hover, .lab-frame button[aria-pressed="true"] {
      background: var(--lab-ink); color: var(--lab-paper);
    }
    .lab-frame button:focus-visible { outline: 4px solid var(--lab-cool); outline-offset: 5px; }
    .lab-frame .lab-math {
      display: inline-flex; position: static; justify-self: start; align-items: center; gap: 9px;
      margin: 0; width: auto; height: auto; opacity: 1; color: var(--lab-cool);
    }
    .lab-frame .lab-readout { margin: 0; min-height: 2.6em; border-left: 5px solid var(--lab-cool); padding-left: 17px; font-weight: 630; }
    .lab-frame .lab-reading { background: var(--lab-panel); border: 2px solid var(--lab-rule); border-radius: 18px; }
    .lab-frame .lab-toggle-hint { color: var(--lab-cool); font: 600 20px/1.35 var(--mono); }
  `;
  const soundtrack = {
    seed: 203, bpm: 108, key: "G", scale: "dorian",
    motifs: {
      ask: { degrees: [8, 12, null, 11, 10, null, 8, 6, 8, null, 11, 10, 8, null, 7, null] },
      answer: { degrees: [8, 12, null, 11, 10, 9, null, 8, 6, null, 7, 9, 8, null, 5, null] },
      turn: { degrees: [8, 12, null, 13, 12, null, 10, 8, 7, 8, null, 10, 9, null, 7, null] },
      trays: { degrees: [1, null, 5, null, 4, null, 5, 7] },
    },
    layers: {
      lead: { instrument: "pluck", motif: ["ask", "answer", "ask", "turn"], everyBars: 2, beats: .5, gain: .05 },
      bass: { instrument: "bass", motif: "trays", beats: .5, transpose: -12, gain: .04 },
      pulse: { instrument: "kick", everyBars: .5, gain: .024 },
    },
    bands: { allocation: { click: { instrument: "mechanical", everyBars: .25, sync: "deck", gain: .011 } } },
  };
  const sounds = {
    place: { always: true, gap: .12, events: [{ voice: "osc", type: "triangle", hz: 360, to: 680, dur: .11, vol: .042, dry: true }] },
    undoPlacement: { always: true, gap: .12, events: [{ voice: "osc", type: "triangle", hz: 640, to: 350, dur: .11, vol: .037, dry: true }] },
  };
  deck.create({
    skins: {
      ...deck.skins,
      academic: {
        ...deck.skins.academic,
        scheme: undefined,
        dark: { base: [35, 24, 40], grid: [0, 0, 0, 0, 0], pattern: "none", glow: 0, drift: 0 },
        light: { base: [255, 248, 234], grid: [0, 0, 0, 0, 0], pattern: "none", glow: 0, drift: 0 },
        tokens: { "--surface": "#231828" },
        lightTokens: { ...deck.skins.academic.lightTokens, "--surface": "#fff8ea" },
        sound: { ui: 0 },
      },
    },
    skin: "academic",
    scheme: "auto",
    tokens: {
      "--lab-ink": "#fff3e5",
      "--lab-paper": "#231828",
      "--lab-panel": "#3a2c3d",
      "--lab-rule": "#aa98ab",
      "--lab-hot": "#ff9b86",
      "--lab-cool": "#7ce4ce",
    },
    lightTokens: {
      "--lab-ink": "#301b35",
      "--lab-paper": "#fff8ea",
      "--lab-panel": "#f2e6d3",
      "--lab-rule": "#a18e9f",
      "--lab-hot": "#a5382b",
      "--lab-cool": "#005e58",
    },
    width: 1920,
    height: 1080,
    css,
    solo: { title: "The problem", diagnosis: "Read the arrows", allocation: "Allocate", objectives: "Compare objectives", incentives: "Incentives", finale: "Try it yourself" },
    last: "finale",
    autoStep: false,
    frameAnimations: true,
    sound: deck.synth({ muted: true, soundtrack, sounds }),
    type: {
      sans: '"Mona Sans", system-ui, sans-serif',
      mono: '"Monaspace Neon", ui-monospace, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "swap" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "swap" },
      ],
    },
    captions: window.CracktroCaptions,
    kit: ({ h, hbib, preview }) => ({
      board(width, height) {
        const host = h("div", { class: "lab-board", style: { aspectRatio: `${width}/${height}` } });
        const scene = (summary, ...marks) => ({ width, height, summary, marks: marks.flat(Infinity) });
        const color = tone => `var(--lab-${tone})`;
        const rect = (id, x, y, width, height, group) => ({ kind: "rect", id, x, y, width, height, group });
        const text = (id, x, y, value, group = "mono", tone = "ink", anchor = "middle") =>
          ({ kind: "text", id, x, y, text: String(value), group, fill: color(tone), anchor });
        const line = (id, points, tone = "rule", strokeWidth = 2) =>
          ({ kind: "polyline", id, points, stroke: color(tone), strokeWidth });
        function arrow(id, points, tone = "hot", size = 20) {
          const [x, y] = points.at(-1), [u, v] = points.at(-2);
          const scale = size / Math.hypot(x - u, y - v);
          const dx = (x - u) * scale, dy = (y - v) * scale;
          return [line(id, points, tone, 5), { kind: "polygon", id: `${id}-tip`, fill: color(tone),
            points: [[x, y], [x - dx - dy / 2, y - dy + dx / 2], [x - dx + dy / 2, y - dy - dx / 2]] }];
        }
        function tile(id, x, y, w, h, via) {
          const corner = ([x, y]) => [x - w / 2, y - h / 2];
          return [{ ...rect(id, x - w / 2, y - h / 2, w, h, "tile"), via: via?.map(corner) },
            { ...text(`${id}-label`, x, y, id, "tile-label"), via }];
        }
        return { host, scene, rect, text, line, arrow, tile };
      },
      prediction(nextLabel, promptStep, answers, stopAtPrompt = false) {
        const step = delta => deck.deck().step(delta);
        const button = (label, click) => h("button", { type: "button", onclick: click }, label);
        const next = button(nextLabel, () => step(1)), back = button("Back", () => step(-1));
        const readout = h("p", { class: "lab-readout", role: "status" });
        let feedback = "";
        const choices = h("div", { class: "lab-actions" }, ...Object.entries(answers).map(([label, reply]) =>
          button(label, () => {
            feedback = reply;
            (stopAtPrompt ? back : next).focus();
            step(1);
          })));
        return {
          controls: [h("div", { class: "lab-actions" }, next, back), choices, readout],
          show(i, total, summary) {
            choices.hidden = i !== promptStep;
            next.disabled = i === total || (stopAtPrompt && i === promptStep);
            back.disabled = !i;
            if (i !== promptStep + 1) feedback = "";
            readout.textContent = feedback ? `${feedback} ${summary}` : summary;
          },
        };
      },
      frame({ id, kicker, title, lead, visual, previewScene, previewFocus, detail, source, synthetic }) {
        const slide = h("section", { class: "slide lab-frame" },
          h("header", { class: "lab-head" },
            h("div", { class: "lab-kicker" }, h("span", { class: "lab-wordmark" }, "ALLOCATION LAB"), ` / ${kicker}`),
            preview(h(id === "title" ? "h1" : "h2", {}, title), "title", [.05, .05, .90, .24])),
          h("div", { class: "lab-side" },
            h("p", { class: "lab-lead" }, lead),
            h("div", { class: "lab-detail" }, ...(Array.isArray(detail) ? detail : [detail]))),
          h("div", { class: "lab-visual" },
            preview(visual, "visual", [.04, .31, .92, .64], previewFocus)),
          h("footer", { class: "lab-footer" },
            h("span", {}, hbib("lipton-2004", "Lipton et al. · EC 2004"), source ? ` / ${source}` : ""),
            h("span", { class: synthetic ? "lab-tag" : "" }, synthetic ? "SYNTHETIC EXAMPLE" : "THEORETICAL RESULT")));
        if (previewScene) {
          let opening;
          const observer = new MutationObserver(() => {
            if (!slide.hasAttribute("data-cr-frame") || slide.classList.contains("active") ||
                visual.querySelector(":scope > svg:not(.lab-board-preview)")) {
              opening?.remove();
              opening = undefined;
            } else if (!opening) {
              opening = window.CracktroViz.svg(previewScene);
              opening.classList.add("lab-board-preview");
              opening.setAttribute("aria-hidden", "true");
              visual.append(opening);
            }
          });
          observer.observe(slide, { attributeFilter: ["data-cr-frame", "class"] });
          observer.observe(visual, { childList: true });
        }
        return slide;
      },
      mathButton(title, steps) {
        const control = deck.explain({ title, steps });
        control.classList.add("lab-math");
        control.append(h("span", {}, "Show the math"));
        return control;
      },
    }),
  });
})();
