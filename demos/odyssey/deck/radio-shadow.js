window.CracktroDeck.slide({
  id: "radio-shadow",
  scope: true,
  css: `
    .shadow-walk { position: relative; min-height: 0; display: grid; grid-template-rows: 1fr 1.09fr; }
    .shadow-street { position: relative; overflow: hidden; background: var(--cream); border-radius: 12px; }
    .shadow-street .shadow-label { position: absolute; top: 18px; left: 26px; max-width: 360px; font-size: 24px; }
    .shadow-street .shadow-label b { display: block; color: var(--teal); font: 700 20px ui-monospace, monospace; margin-bottom: 7px; }
    [data-step="1"] .shadow-street .shadow-label b { color: var(--orange); }
    .ody .shadow-choice { font: 650 19px system-ui, sans-serif; }
    .ody .shadow-tick { fill: var(--muted); font: 700 18px ui-monospace, monospace; }
    .ody .shadow-value { font: 800 30px ui-monospace, monospace; }
    .shadow-bar { transform-box: fill-box; transform-origin: center bottom; animation: shadow-grow .56s cubic-bezier(.2,.6,.25,1) both paused; }
    .ody-show[aria-hidden="true"] .shadow-bar { animation: none; }
    @keyframes shadow-grow { from { transform: scaleY(0); } to { transform: none; } }
    .cr-still .shadow-bar, .motion-off .shadow-bar { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .shadow-bar { animation: none; }
    }
  `,
  experience: {
    graph: {
      operators: { walk: { op: "StepRise", params: { count: 2 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 1050, value: 1 }],
      } },
      stepMs: 1050, stillMs: 0,
    },
    soundtrack: {
      sideband: { instrument: "pad", notes: [67], cutoff: 1400, bind: {
        gain: { source: "--bandwidth", input: [40, 120], range: [0, .032], smooth: .18 },
      } },
    },
  },
  build({ h, art, text, mono, rect, path, g, film, photo, see, frame }) {
    const rates = [120, 40, 120];
    const stops = ["OPEN STREET", "RADIO SHADOW", "BACK IN RANGE"];
    const xs = [246, 720, 1194];
    const base = 440;
    const unit = 70 / 120;
    const top = rate => base - rate * unit;
    const summaries = [
      "A laptop starts on the open street with a clear line of sight to the base station. Below its stop, the bandwidth bar rises from zero to 120 KB/s, the video plays full frames and the web page shows its full image.",
      "Behind the city block the line of sight is blocked. The bar under this stop stands at 40 KB/s beside a dashed outline of the missing bandwidth. The same drop costs each app something different: the video frames turn blocky, while the web page shows a smaller image inside the outline of the full one.",
      "Outside the shadow the line of sight returns. The three stops read 120, 40 and 120 KB/s. In the shadow video lost frame detail and the web image shrank. Both return to full quality.",
    ];
    const ink = "#132a40", teal = [0, .42, .38], orange = [.65, .24, .1];
    const box = (id, position, scale, color) => ({ id, position, scale, color });
    const scene = {
      camera: { type: "orthographic", height: 6.1, position: [0, 7, 9], target: [0, .65, 0] },
      light: [-.4, 1, .6],
      objects: [
        box("street", [0, -.08, 2], [25, .16, 1.6], "#cde5d9"),
        box("shadow", [0, .01, 2], [7, .02, 1.6], "#f4d0b1"),
        ...[-10, 0, 10].map((x, i) => box(`stop${i}`, [x, .04, 2], [.12, .04, 1.6], ink)),
        box("mast", [0, 1.2, -2], [.15, 2.4, .15], ink),
        box("foot", [0, .1, -2], [1, .2, .75], ink),
        { id: "antenna", geometry: "sphere", position: [0, 2.4, -2], scale: [.44, .44, .44], color: orange },
        box("block", [0, 1, 0], [2.4, 2, 1.25], "#f4b681"),
        box("roof", [0, 2, 0], [2.54, .12, 1.4], ink),
        ...Array.from({ length: 12 }, (_, i) =>
          box(`window${i}`, [(i % 4 - 1.5) * .52, .4 + Math.floor(i / 4) * .56, .63], [.28, .32, .05], ink)),
        { id: "laptop", position: [-10, .08, 2], children: [
          box("base", [0, .06, .45], [1.6, .12, 1], ink),
          box("lid", [0, .55, 0], [1.6, 1.1, .12], ink),
          box("screen", [0, .55, .07], [1.36, .86, .04], "#85f5d8"),
          box("keys", [0, .13, .4], [1.25, .02, .42], "#92acb0"),
        ] },
        { id: "link", geometry: "cylinder", material: "unlit", color: teal },
      ],
    };
    function update({ camera, nodes }, { values }) {
      const enter = values["--reveal-1"] ?? 0, exit = values["--reveal-2"] ?? 0;
      const x = 10 * (enter + exit - 1);
      nodes.get("laptop").position[0] = x;
      // Step to the side so the block doesn't hide the point where the ray stops.
      camera.position.set([-6 * (enter - exit), 7 - 4.5 * (enter - exit), 9]);
      const link = nodes.get("link");
      const wall = (2 - .625) / 4;
      const blocked = Math.abs(x * wall) <= 1.2;
      const reach = blocked ? wall : 1;
      const length = Math.hypot(x, 4, 1.4);
      link.position.set([x * reach / 2, 2.4 - .7 * reach, -2 + 2 * reach]);
      link.scale.set([.095, length * reach, .095]);
      link.rotation.set([Math.acos(-1.4 / length), Math.atan2(x, 4), 0]);
      link.color.set(blocked ? orange : teal);
    }
    const status = h("b", {});
    const sight = h("span", {});
    const host = h("div", { class: "shadow-street" }, h("p", { class: "shadow-label" }, status, sight));
    const visual = art(summaries[0], [
      rect(0, 350, 1440, 248, "cream", 12),
      path(`M96 ${base}H1344`, "line"),
      path(`M96 ${top(120)}H1344M96 ${top(40)}H1344`, "thin dash"),
      text(84, base + 6, "0 KB/s", "shadow-tick", "end"),
      text(84, top(40) + 6, "40", "shadow-tick", "end"),
      text(84, top(120) + 6, "120", "shadow-tick", "end"),
      mono(26, 490, "VIDEO"),
      mono(26, 564, "WEB"),
      ...xs.map((x, i) => [
        mono(x, 334, stops[i], "middle", i === 1 ? "warm-text" : ""),
        i === 1 ? see(i, rect(x - 40, top(120), 80, top(40) - top(120), "", 0,
          { fill: "none", stroke: "var(--orange)", "stroke-width": 3, "stroke-dasharray": "8 8" })) : null,
        see(i, [
          rect(x - 40, top(rates[i]), 80, rates[i] * unit, `${i === 1 ? "orange" : "teal"} shadow-bar`, 3, { "data-cr-chart-mark": "" }),
          text(x + 52, Math.min(top(rates[i]) + 22, base - 12), String(rates[i]), `shadow-value ${i === 1 ? "warm-text" : "teal-text"}`),
        ]),
        see(i, g({ class: "arrival" }, [
          film(x - 80, 452, 160, 64),
          photo(x - 64, 466, 50, i === 1),
          photo(x + 8, 466, 50, i === 1),
          rect(x - 80, 526, 160, 64, "cream", 6, { stroke: "var(--ink)", "stroke-width": 2 }),
          rect(x - 80, 526, 160, 10, "ink", 0),
          i === 1
            ? [rect(x - 70, 544, 64, 40, "", 0, { fill: "none", stroke: "var(--orange)", "stroke-width": 2, "stroke-dasharray": "5 5" }),
              photo(x - 67, 563, 26)]
            : photo(x - 70, 544, 56),
          path(`M${x + 2} 552h66M${x + 2} 566h66M${x + 2} 580h44`, "thin"),
          i < 2 ? [
            text(x + 92, 491, i ? "softer frames" : "full frames", `shadow-choice ${i ? "warm-text" : "teal-text"}`),
            text(x + 92, 565, i ? "smaller image" : "full image", `shadow-choice ${i ? "warm-text" : "teal-text"}`),
          ] : null,
        ])),
      ]),
    ], { "data-cr-chart": "radio-shadow-bandwidth" }, "0 303 1440 303");
    const slide = frame("01 / Setting out", "Each app pays for the shadow differently",
      "Both apps share the laptop's one link. Each chooses what to give up.", h("div", { class: "shadow-walk" }, host, visual),
      "Synthetic walk · Odyssey's high and low experiment settings, not measured street data", rates.length - 1);
    const view = window.CracktroDeck.scene3D(slide.el, scene, { host, update });
    const announce = step => {
      status.textContent = `${stops[step]} · ${rates[step]} KB/s`;
      sight.textContent = [
        "The laptop has a clear line to the base station.",
        "The city block cuts the line of sight to the base station.",
        "Beyond the block, the laptop sees the base station again.",
      ][step];
      visual.setAttribute("aria-label", summaries[step]);
    };
    return {
      group: "The walk", ...slide, ...view,
      enter(dir) { slide.enter(dir); announce(slide.steps()[0]); return view.enter(dir); },
      onNext() { const consumed = slide.onNext(); announce(slide.steps()[0]); return consumed; },
      onPrev() { const consumed = slide.onPrev(); announce(slide.steps()[0]); return consumed; },
      still() { slide.still(); announce(slide.steps()[0]); return view.still(); },
      describe: step => summaries[step],
      ambientInputs: () => ({ "--bandwidth": rates[slide.steps()[0]] }),
      notes: "What: An imagined walk uses the paper's high and low link settings.\nWhy: The drop gives apps a shared constraint, not a shared policy.\nWhen: After recovery, ask who should estimate the link and who should decide what to change.",
    };
  },
});
