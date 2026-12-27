(() => {
  const model = new URL("bins-model.js", document.currentScript.src).href;
  const seed = 2010;
  const windowMs = 2400;
  const sampleMs = 50;
  const onMinMs = 230, offMinMs = 210, shape = 1.65, gapMs = 12;
  const fineMs = 15, coarseMs = 100;

  window.CracktroDeck.slide({
    id:"bins", scope:true,
    css:`
      .bins-study { display:grid; grid-template-rows:66px 434px auto; gap:20px; }
      .bins-controls { display:flex; align-items:center; gap:22px; }
      .bins-controls > span { color:var(--muted); font-size:28px; }
      .bins-strip { display:block; width:100%; height:434px; }
      .bins-ink { --cr-tween:opacity .42s ease, clip-path .42s ease; }
      .bins-paper { display:grid; grid-template-columns:max-content 1fr; align-items:start; gap:24px;
        border-top:2px solid var(--rule); padding-top:15px; font-size:29px; }
      .bins-paper strong { color:var(--teal); }
      .bins-paper p { color:var(--muted); }
    `,
    build({ h, s, frame, chart, labels, linear, stepper, button, showMath, hbib, preview, ink, teal, amber, muted, rule }) {
      let visit = null, frozen = false, painted, finishing;
      const text = labels(690, 29);
      const left = 105, right = 1653, floor = 353, ceiling = 146;
      const capacity = Math.ceil(coarseMs / gapMs);
      const x = linear([0, windowMs], [left, right]).position;
      const y = linear([0, capacity], [floor, ceiling]).position;
      const packets = s("path", { stroke:ink, "stroke-width":3 });
      const phases = s("path", { stroke:teal, "stroke-width":10, fill:"none" });
      const playhead = s("path", { stroke:amber, "stroke-width":3, "stroke-dasharray":"7 5" });
      const layers = [fineMs, coarseMs].map(() => s("path", {
        class:"bins-ink cr-motion", "data-cr-chart-mark":"", fill:teal,
      }));
      const art = chart(1664, 434, { class:"bins-strip" },
        text(0, 28, "SYNTHETIC / One seeded packet stream", 30),
        text(right, 28, "ON = sends packets · OFF = silent", 27, muted, "end"),
        text(0, 71, "ON", 23, teal), phases,
        text(0, 111, "Packets", 23), packets,
        text(left, 139, "Packets per bin", 24, muted),
        ...[0, 3, 6, 9].map(count => s("g", {},
          s("path", { d:`M${left} ${y(count)}H${right}`, stroke:rule, "stroke-width":1 }),
          text(left - 18, y(count) + 8, String(count), 24, muted, "end"))),
        ...layers, playhead,
        ...[0, 600, 1200, 1800, windowMs].map(ms =>
          text(x(ms), 389, `${(ms / 1000).toFixed(1)} s`, 26, muted, ms === windowMs ? "end" : ms === 0 ? "start" : "middle")),
        text(right, 421, "Simulated time →", 25, muted, "end"));

      const bars = (times, width) => {
        const counts = new Uint8Array(windowMs / width);
        for (const time of times) counts[Math.floor(time / width)]++;
        return Array.from(counts, (count, i) => {
          if (!count) return "";
          const start = x(i * width) + 1, end = x((i + 1) * width) - 1;
          return `M${start} ${floor}V${y(count)}H${end}V${floor}Z`;
        }).join(" ");
      };
      function paint(snapshot) {
        if (snapshot === painted) return;
        painted = snapshot;
        const { elapsedMs = 0, arrivals = [], onBounds = [] } = snapshot ?? {};
        packets.setAttribute("d", arrivals.map(t => `M${x(t)} 91v23`).join(" "));
        phases.setAttribute("d", Array.from({ length:onBounds.length / 2 }, (_, i) =>
          `M${x(onBounds[2 * i])} 66H${x(onBounds[2 * i + 1])}`).join(" "));
        layers.forEach((layer, i) => layer.setAttribute("d", bars(arrivals, i ? coarseMs : fineMs)));
        playhead.setAttribute("d", `M${x(elapsedMs)} 54V${floor}`);
      }

      const status = h("span", { role:"status" }, "Starting synthetic packet stream…");
      const toggle = button(`Show ${coarseMs} ms bins`, () => state.current() ? state.onPrev() : state.onNext());
      const math = showMath({
        title:"How the same packets land in different bins",
        steps:() => [
          { text:`Showing ${state.current() ? coarseMs : fineMs} ms bins. The model uses seed ${seed}; a draw starts each alternating ON or OFF period. The slide follows the first ${windowMs} ms of that synthetic process; none of these parameters were fitted to PRV2.` },
          { text:`D is a period length in milliseconds. Draw U uniformly from (0, 1); the Pareto shape a is ${shape} for both states. The minimum m is ${onMinMs} ms ON and ${offMinMs} ms OFF. This choice admits rare long periods; only the display window is cut short.`,
            math:`D = m / U^(1/a)` },
          { text:"For example, the same uniform draw of 0.5 gives about 350 ms ON or 320 ms OFF.",
            math:[`${onMinMs} / 0.5^(1/${shape}) ≈ 350 ms`, `${offMinMs} / 0.5^(1/${shape}) ≈ 320 ms`] },
          { text:`A packet arrives at the start of each ON period and every ${gapMs} ms thereafter until OFF. OFF sends nothing. Bin k counts exactly the timestamps t between its edges, in milliseconds, with t = 0 at the start. Changing bin width w never changes the packet stream.`,
            math:`k = floor(t / w)` },
          { text:"For packets at 0, 12, and 24 ms, the 15 ms view counts two in its first bin and one in its second; the 100 ms view counts all three in its first bin. In the live plot, every bar uses the same vertical packets-per-bin scale.",
            math:["floor(24 / 15) = 1", "floor(24 / 100) = 0"] },
          { text:"Benson, Akella & Maltz (2010), §5.2, Fig. 6(a–b), PDF p. 7: one PRV2 switch trace showed busy and quiet spells with both widths. Packet counts alone show neither saturation nor overflow. For the paper's separate arrival95 gap method and exact fit comparisons, see Reading (Fig. 7, Tables 4–5)." },
        ],
      });
      const bins = h("span", { role:"status" });
      const paper = h("div", { class:"bins-paper" },
        h("strong", {}, "OBSERVED / PRV2"),
        h("p", {}, `One switch trace alternated at ${fineMs} ms and ${coarseMs} ms (Fig. 6). Bin width is not burst length; neither view establishes overflow.`));
      const el = frame("Audit the template / Packet timing", "Widen the bins. Keep the busy spells.",
        "Group the same packets two ways. Which quiet stretches survive?",
        h("div", { class:"bins-study" }, h("div", { class:"bins-controls" }, toggle, bins, status, math),
          preview(art, "visual"), paper),
        h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §5.2 · Fig. 6; fit comparisons in Reading"));
      const state = stepper(1, { el, describe:["Switch the same synthetic stream from 15 ms to 100 ms bins. Busy and quiet spells remain visible."], onStep(i) {
        layers[0].style.opacity = i ? "0" : "1";
        layers[1].style.opacity = i ? "1" : "0";
        layers[0].style.clipPath = i ? "inset(0 0 0 100%)" : "inset(0)";
        layers[1].style.clipPath = i ? "inset(0)" : "inset(0 100% 0 0)";
        toggle.textContent = `Show ${i ? fineMs : coarseMs} ms bins`;
        bins.textContent = `${i ? coarseMs : fineMs} ms bins`;
        art.setAttribute("aria-label", `Synthetic ON/OFF packet arrivals and counts in ${i ? coarseMs : fineMs} ms bins. ON sends packets; OFF sends none.`);
      } });

      const finalStep = windowMs / sampleMs;
      const apply = snapshot => {
        if (!snapshot?.state) return;
        paint(snapshot.state);
        if (snapshot.state.elapsedMs === windowMs && status.textContent !== "Window complete")
          status.textContent = "Window complete";
      };
      const fail = error => {
        status.textContent = "Synthetic stream unavailable";
        console.error("Packet bins simulation:", error);
      };
      async function seekEnd(handle) {
        await handle.ready;
        if (handle.latest()?.state?.elapsedMs === windowMs) {
          if (visit === handle) apply(handle.latest());
          return;
        }
        let unsubscribe, timeout;
        const drawn = new Promise((resolve, reject) => {
          unsubscribe = handle.subscribe(snapshot => {
            if (snapshot.error) reject(new Error(snapshot.error));
            else if (snapshot.state?.elapsedMs === windowMs) resolve(snapshot);
          });
          timeout = setTimeout(() => reject(new Error("Final packet snapshot was not delivered")), 5000);
        });
        const seek = async () => {
          if (handle.status === "RUNNING") await handle.pause();
          const result = await handle.seek({ step:finalStep });
          if (!result.exact) throw new Error(`Could not finish the packet window: ${result.reason}`);
        };
        try {
          const [, snapshot] = await Promise.all([seek(), drawn]);
          if (visit === handle) apply(snapshot);
        } finally {
          clearTimeout(timeout);
          unsubscribe();
        }
      }
      const complete = handle => finishing ??= seekEnd(handle);
      const slide = {
        el, group:"template", stepNav:true, ...state,
        graph:{ sim:{
          autostart:false,
          sims:{ packets:{
            model, seed, config:{ windowMs, sampleMs, onMinMs, offMinMs, shape, gapMs },
          } },
          ready({ packets:handle }) {
            if (slide.sims.sims?.packets !== handle) return;
            visit = handle;
            if (!handle.ready || handle.status === "FAILED") { fail(handle.error); return; }
            handle.onFrame(snapshot => {
              if (visit !== handle || snapshot.runId !== handle.runId) return;
              if (snapshot.error) { fail(snapshot.error); return; }
              if (snapshot.state?.elapsedMs === windowMs) { apply(snapshot); return; }
              if (frozen) return;
              if (window.CracktroDeck.reducedMotion())
                complete(handle).catch(error => { if (visit === handle) fail(error); });
              else apply(snapshot);
            });
            status.textContent = "Streaming packets";
            const run = frozen || window.CracktroDeck.reducedMotion() ? complete(handle) : handle.start();
            run.catch(error => { if (visit === handle) fail(error); });
          },
        } },
        enter(dir) {
          frozen = false;
          finishing = undefined;
          paint(null);
          status.textContent = "Starting synthetic packet stream…";
          state.enter(dir);
        },
        leave() { visit = null; },
        async still() {
          frozen = true;
          state.still();
          const handle = slide.sims.sims?.packets;
          if (handle) {
            visit = handle;
            await complete(handle);
          }
        },
        notes:"What: A synthetic seeded ON/OFF packet source streams into two bin widths. Durations are Pareto draws, not fits to the paper.\nWhy: Wider bins combine counts without changing the underlying traffic. Quiet stretches can remain visible, but arrivals alone do not establish overflow.\nWhen: Ask for a prediction first, then compare both widths on the same stream and cite the separate PRV2 observation.",
      };
      return slide;
    },
  });
})();
