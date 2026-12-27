// Illustrative: one forward press per dynamics tick, two reveals and a terminal next page.
window.CracktroDeck.slide({
  id: "steps-before-slides",
  css: `

    /* → asks the slide first (#steps-before-slides): one press filmstrip beside the onNext() that answers each press; ⌘/Alt+→ arcs over it */
    .ct-sbs-body { display: grid; grid-template-columns: 1078px minmax(0, 1fr); gap: 64px; align-items: center; min-height: 0; }
    .ct-sbs-film { position: relative; margin-top: 150px; display: grid; grid-template-columns: 196px repeat(3, 98px 196px); align-items: start; }
    .ct-sbs-film > * { display: grid; grid-template-rows: 150px 44px; justify-items: center; align-items: center; }
    .ct-sbs-go kbd { font-size: 24px; color: #8b949e; border-color: #3d444d; --cr-tween: color .4s, border-color .4s; }
    .ct-sbs-go b { align-self: end; font: 500 24px/1 var(--mono); color: #8b949e; --cr-tween: color .4s; }
    .ct-sbs-go.current :is(kbd, b) { color: var(--ac); border-color: var(--ac); }
    .ct-sbs-f { position: relative; width: 196px; height: 150px; display: grid; grid-template-rows: auto 1fr auto; gap: 12px; padding: 14px 16px 12px; border: 2px solid #30363d; border-radius: 14px; background: #151b23; --cr-tween: border-color .45s, box-shadow .45s, opacity .45s; }
    .ct-sbs-f .t { width: 70%; height: 12px; border-radius: 6px; background: #8b949e; }
    .ct-sbs-f .b { display: flex; gap: 8px; }
    .ct-sbs-f .b i { flex: 1; border-radius: 6px; border: 2px dashed #3d444d; }
    .ct-sbs-f .b i.d { border: 0; background: #3d444d; }
    .ct-sbs-f .p { display: flex; gap: 8px; justify-content: center; }
    .ct-sbs-f .p i { width: 12px; height: 12px; border-radius: 999px; box-shadow: inset 0 0 0 2px #6e7681; }
    .ct-sbs-f .p i.d { background: #e6edf3; box-shadow: none; }
    .ct-sbs-f.next { place-content: center; justify-items: center; grid-template-rows: auto; background: #0d1117; }
    .ct-sbs-f.next b { font: 700 28px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; text-align: center; }
    .ct-sbs-film .current .ct-sbs-f { border-color: var(--ac); box-shadow: 0 0 0 5px color-mix(in srgb, var(--ac) 30%, transparent); }
    .ct-sbs-film > div { --cr-tween: opacity .45s; }
    .ct-sbs-film .future { opacity: 0; }
    .ct-sbs[data-cr-reframe] .ct-sbs-film > div.future { opacity: 1; }
    .ct-sbs-film .skipped .ct-sbs-f { border-style: dashed; background: transparent; opacity: .35; }
    .ct-sbs-trial { display: flex; align-items: center; gap: 16px; margin-top: 36px; font: 500 24px/1.4 var(--mono); }
    .ct-sbs-trial button { color: #f0f6fc; font: inherit; padding: 10px 16px; background: #151b23; border: 2px solid var(--ac); border-radius: 10px; cursor: pointer; }
    .ct-sbs-trial button:focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .ct-sbs-trial button:disabled { opacity: .5; cursor: default; }
    .ct-sbs-trial output { color: var(--ac); }
    .ct-sbs-arc { position: absolute; left: 0; top: -150px; width: 1078px; height: 150px; overflow: visible; pointer-events: none; }
    .ct-sbs-arc path { fill: none; stroke: var(--ac); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .ct-sbs-arc .ln { stroke-dasharray: 1; stroke-dashoffset: 1; --cr-tween: stroke-dashoffset .8s cubic-bezier(.4,0,.2,1); }
    .ct-sbs-arc .tip { opacity: 0; --cr-tween: opacity .25s .6s; }
    .ct-sbs[data-answer="skip"] .ct-sbs-arc .ln { stroke-dashoffset: 0; }
    .ct-sbs[data-answer="skip"] .ct-sbs-arc .tip { opacity: 1; }
    .ct-sbs-jump { position: absolute; left: 686px; top: -168px; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; padding: 4px 16px;
      border-radius: 14px; background: #0d1117; font: 500 26px/1.2 var(--mono); color: var(--ac); white-space: nowrap; }
    .ct-sbs-jump kbd { font-size: 24px; color: var(--ac); border-color: var(--ac); }
    .ct-sbs-code { position: relative; font-size: 26px; line-height: 1.6; }
    .ct-sbs-code > span:not(.ct-sbs-stamp) { display: block; margin: 0 -14px; padding: 0 14px; border-radius: 8px; --cr-tween: background .4s, color .4s, opacity .4s; }
    .ct-sbs[data-answer="true"] .ct-sbs-code .y, .ct-sbs[data-answer="false"] .ct-sbs-code .n { background: color-mix(in srgb, var(--ac) 22%, transparent); color: #f0f6fc; }
    .ct-sbs[data-answer="skip"] .ct-sbs-code > span:not(.ct-sbs-stamp) { opacity: .3; }
    .ct-sbs-stamp { position: absolute; right: 22px; bottom: 18px; padding: 8px 16px; border: 3px solid var(--ac); border-radius: 10px; background: #0d1117; color: var(--ac);
      font: 700 28px/1.2 var(--mono); transform: rotate(-6deg); opacity: 0; --cr-tween: opacity .35s .5s; }
    .ct-sbs[data-answer="skip"] .ct-sbs-stamp { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .ct-sbs * { --cr-tween: none !important; } }
  `,
  build: ({ h, s, kbd, head, em, steps, entryGraph }) => {
    const mini = done =>
      h(
        "div",
        { class: "ct-sbs-f" },
        h("i", { class: "t" }),
        h("span", { class: "b" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" }))),
        h("span", { class: "p" }, [0, 1].map(j => h("i", { class: j < done ? "d" : "" })))
      );
    const frame = f => h("div", {}, f, h("span", {}));
    const frames = [0, 1, 2].map(i => frame(mini(i)));
    for (const frame of frames) frame.setAttribute("data-cr-preview", "visual");
    frames.push(frame(h("div", { class: "ct-sbs-f next" }, h("b", {}, "Next slide"))));
    const arrows = ["true", "true", "false"].map(answer => h("div", { class: "ct-sbs-go" }, kbd("→"), h("b", {}, answer)));
    const curve = s("path", { class: "ln", pathLength: 1 });
    const arc = s("svg", { class: "ct-sbs-arc", viewBox: "0 0 1078 150", "aria-hidden": "true" },
      curve,
      s("path", { class: "tip", d: "M957 133L980 146L979 120" })
    );
    const jump = h("div", { class: "ct-sbs-jump" }, kbd("⌘/Alt"), "+", kbd("→"), h("span", {}, "never asks"));
    const film = h("div", { class: "ct-sbs-film", role: "img" },
      frames[0], arrows[0], frames[1], arrows[1], frames[2], arrows[2], frames[3], arc, jump);
    const button = (text, label) => h("button", { type: "button", "aria-label": label }, text);
    const plain = button("→", "Try right arrow"), modified = button("⌘/Alt + →", "Try Command or Alt plus right arrow");
    const reset = button("Reset", "Reset filmstrip"), outcome = h("output", { "aria-live": "polite" });
    const trial = h("div", { class: "ct-sbs-trial", role: "group", "aria-label": "Try a press in the filmstrip" },
      "Try", plain, modified, reset, outcome);
    const el = h(
      "section",
      { class: "slide ct nav ct-sbs" },
      head("Navigate · steps", ["→ asks the slide ", em("first"), "; ⌘/Alt never asks"]),
      h(
        "div",
        { class: "ct-sbs-body" },
        h("div", {}, film, trial),
        h(
          "pre",
          { class: "ct-code ct-sbs-code" },
          h("span", {}, h("b", {}, "onNext"), "() {"),
          h("span", { class: "n" }, "  if (i >= n) ", h("b", {}, "return false"), ";"),
          h("span", { class: "y" }, "  show(++i);"),
          h("span", { class: "y" }, "  ", h("b", {}, "return true"), ";"),
          h("span", {}, "}"),
          h("span", { class: "ct-sbs-stamp", "aria-hidden": "true" }, "never called")
        )
      )
    );
    // A plain press fills one reveal slot. Only a full slide passes the press to the page.
    /** @returns {CracktroDeck.Sim.DynamicsConfig} */
    const config = (initial, skip) => ({
      stocks: [{ name: "shown", initial, capacity: 2 }, { name: "page", initial: 0, capacity: 1 }],
      flows: [
        { name: "reveal", to: "shown", rate: { value: skip ? 0 : 1 } },
        { name: "turn", to: "page", rate: skip ? { value: 1 } :
          { op: "max", args: [{ value: 0 }, { op: "sub", args: [{ ref: "shown" }, { value: 1 }] }] } },
      ],
      historyLimit: 1,
    });
    let shown, pending;
    const paint = (done, page = false, skip = false) => {
      pending = null;
      shown = done;
      const current = page ? 3 : done;
      el.dataset.answer = skip ? "skip" : page ? "false" : done ? "true" : "";
      frames.forEach((frame, i) => {
        frame.classList.toggle("current", i === current);
        frame.classList.toggle("future", i > current);
        frame.classList.toggle("skipped", i > done && i < current);
      });
      arrows.forEach((arrow, i) => {
        arrow.classList.toggle("current", !skip && i + 1 === current);
        arrow.classList.toggle("future", i >= (skip ? done : current));
      });
      jump.classList.toggle("future", !skip);
      if (skip) {
        const x = 98 + 294 * done;
        curve.setAttribute("d", `M${x} 146C${x + 78} 20 902 20 980 146`);
        jump.style.left = `${(x + 980) / 2}px`;
      }
      const result = skip ? `Not called · next slide · ${2 - done} skipped` :
        page ? "false · next slide" : done ? `true · step ${done} of 2` : "Step 0 of 2 · step or page?";
      film.setAttribute("aria-label", `Two-step filmstrip. ${done} steps shown. ${result}`);
      outcome.textContent = result;
      plain.disabled = modified.disabled = page || !plain.onclick;
      reset.disabled = !plain.onclick;
    };
    const st = steps(el, 4, {
      onStep(i) {
        // The four presenter cues are independent of the audience's trial.
        paint(i === 4 ? 1 : Math.min(i, 2), i >= 3, i === 4);
      },
    });
    const disableTrial = () => {
      pending = null;
      plain.onclick = modified.onclick = reset.onclick = null;
      plain.disabled = modified.disabled = reset.disabled = true;
    };
    const slide = {
      id: "steps-before-slides",
      group: "move",
      notes:
        "What: One filmstrip of a slide with two steps, beside its onNext(). Each → asks the slide first: true, true, then false, and only that third press turns the page. Then ⌘ or Alt with → arcs from step 1 straight to the next slide: step 2 is never shown and onNext() is never called.\nWhy: Steps build the point one idea at a time, and the modifier means a presenter is never stuck inside a long build or a hung demo. ← and Backspace walk the steps back through onPrev(); ⌘/Alt+← skips back. Space and Enter step like →.\nWhen: Use steps for reveals and demos, one new idea per press; keep each slide's step in its own closure, reset it in enter(dir), and return [done, total] from steps() so the pips at the bottom count them, as they count this slide's own steps now.",
      el,
      enter: st.enter,
      leave: disableTrial,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
    slide.notes += "\nTry: At step 1, predict which button turns the page. Try →, then Reset and try → followed by ⌘/Alt + →. This illustrative worker models only forward presses on a two-step slide and stops at the next page. The buttons never navigate the deck.";
    if (!window.CracktroSim) {
      trial.style.display = "none";
      return slide;
    }
    const sim = {
      sims: { press: window.CracktroSim.dynamics(config(0, false)) },
      autostart: false,
      ready({ press }) {
        const unavailable = () => {
          if (slide.sims.sims?.press !== press) return;
          disableTrial();
          outcome.textContent = "Trial unavailable · use deck arrows";
        };
        if (!press.ready || press.status === "FAILED") return unavailable();
        press.onFrame(({ state, runId }) => {
          if (!pending || pending.runId !== runId || state.time !== 1) return;
          paint(state.stocks[0].value, Boolean(state.stocks[1].value), pending.skip);
        });
        const tryPress = async skip => {
          if (pending) return;
          /** @type {{ skip: boolean, runId?: string }} */
          const request = { skip };
          pending = request;
          try {
            const { runId } = await press.reset({ config: config(shown, skip) });
            if (pending !== request) return;
            request.runId = runId;
            await press.step();
          } catch {
            if (pending === request) unavailable();
          }
        };
        plain.onclick = () => tryPress(false);
        modified.onclick = () => tryPress(true);
        reset.onclick = () => paint(0);
        const [cue] = st.steps();
        plain.disabled = modified.disabled = cue >= 3;
        reset.disabled = false;
      },
    };
    slide.graph = { ...entryGraph(el), sim };
    return slide;
  },
});
