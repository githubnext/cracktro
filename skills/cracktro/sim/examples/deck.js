// The worker owns motion; the slide draws only the positions it receives.
(() => {
  const model = new URL("../../engine/physics2d.js", document.currentScript.src).href;
  const width = 1000, height = 420;
  const css = `
    .lab { padding: 62px 90px; background: #07181e; color: #f3f7ef; font: 28px/1.4 system-ui, sans-serif; }
    .lab header, .lab footer, .lab .reading { display: flex; align-items: center; justify-content: space-between; }
    .lab header, .lab .metric { font: 650 21px ui-monospace, monospace; letter-spacing: .1em; color: #96d9ca; text-transform: uppercase; }
    .lab h1 { font: 700 66px/1.1 system-ui, sans-serif; letter-spacing: -.04em; margin: 22px 0 12px; }
    .lab p { margin: 0; color: #c4d8d9; }
    .lab main { display: grid; grid-template-columns: 1000px 1fr; gap: 48px; margin: 34px 0; align-items: center; }
    .lab main svg { display: block; background-color: #102d35; background-image: radial-gradient(#41646a 1.5px, transparent 1.5px);
      background-size: 25px 25px; box-shadow: inset 0 -4px #95b8b7, inset 0 0 0 1px #41646a; }
    .lab .reading { padding: 14px 0; border-bottom: 1px solid #3a5c62; font: 700 36px ui-monospace, monospace; }
    .lab .reading span { font-size: 26px; }
    .lab aside p { font-size: 25px; margin-top: 22px; }
    .lab fieldset { border: 0; margin: 0; padding: 0; display: flex; gap: 14px; align-items: center; }
    .lab button, .lab label { cursor: pointer; font: 600 24px system-ui, sans-serif; }
    .lab footer button { width: auto; height: auto; opacity: 1; background: transparent; color: inherit; border: 2px solid #73b4ae; border-radius: 12px; padding: 13px 24px; min-width: 160px; }
    .lab button:first-child { background: #9aefda; color: #07181e; border-color: #9aefda; }
    .lab button:disabled { opacity: .55; cursor: default; }
    .lab label { display: flex; align-items: center; gap: 14px; margin-left: 18px; }
    .lab input { width: 30px; height: 30px; accent-color: #9aefda; }
    .lab :focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .lab footer small { color: #a6c0c4; font-size: 21px; }
  `;

  function experiment({ h, s }, scene) {
    const config = alternate => ({ width, height, ...scene.config(alternate) });
    const initial = config(false);
    const play = h("button", {}, "Play");
    const option = h("input", { type: "checkbox" });
    const math = window.CracktroDeck.explain({
      title: scene.metric,
      steps: () => scene.explain(window.CracktroPhysics2D.laws, option.checked),
    });
    math.replaceChildren("Show the math");
    const controls = h("fieldset", { disabled: true }, play, math, h("label", {}, option, scene.option));
    const result = h("p", { role: "status" });
    const balls = ["A", "B"].map((name, i) => {
      const color = i ? "#ffbb76" : "#82ebd0";
      const value = h("b", {});
      return {
        trail: s("polyline", { fill: "none", stroke: color, "stroke-width": 6, "stroke-dasharray": "3 12", "stroke-linecap": "round" }),
        disc: s("g", {}, s("circle", { r: initial.bodies[i].radius, fill: color }),
          s("text", { "text-anchor": "middle", y: 11, fill: "#07181e", "font-size": 32, "font-weight": 800 }, name)),
        reading: h("div", { class: "reading", style: { color } }, h("span", {}, `Ball ${name}`), value),
        value, path: [],
      };
    });
    const apparatus = scene.apparatus?.(s);
    const plot = s("svg", { width, height, role: "img", "aria-label": scene.prompt },
      ...balls.map(b => b.trail), ...(apparatus ? [apparatus.el] : []), ...balls.map(b => b.disc));
    const el = h("section", { class: "slide lab" },
      h("header", {}, "Motion lab", h("span", {}, scene.label)),
      h("h1", {}, scene.title), h("p", {}, scene.prompt),
      h("main", {}, plot, h("aside", {}, h("div", { class: "metric" }, scene.metric), ...balls.map(b => b.reading), result)),
      h("footer", {}, controls, h("small", {}, "Illustrative model  /  Use arrow keys to navigate")));

    let current, run;
    const endStep = 120;
    function draw({ bodies }) {
      apparatus?.draw(bodies, option.checked);
      bodies.forEach((body, i) => {
        const b = balls[i];
        b.path.push(`${body.x},${body.y}`);
        b.trail.setAttribute("points", b.path.join(" "));
        b.disc.setAttribute("transform", `translate(${body.x} ${body.y})`);
        b.value.textContent = scene.read(body, height);
      });
    }
    function fail() {
      controls.disabled = true;
      result.textContent = "Simulation unavailable. Serve the examples over HTTP and reload.";
    }
    async function control(action) {
      const motion = current;
      controls.disabled = true;
      try {
        await action(motion);
        if (motion !== current) return;
        play.textContent = motion.status === "RUNNING" ? "Pause" : motion.position.step >= endStep ? "Replay" : "Resume";
        controls.disabled = false;
      } catch {
        if (motion === current) fail();
      }
    }
    function restart() {
      result.textContent = "";
      return control(async motion => {
        await motion.reset({ config: config(option.checked) });
        if (motion === current) await motion.start();
      });
    }
    option.addEventListener("change", restart);
    play.addEventListener("click", () => {
      if (current.position.step >= endStep) return restart();
      return control(motion => motion.status === "RUNNING" ? motion.pause() : motion.start());
    });

    const sim = {
      autostart: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      sims: { motion: { model, config: initial, onError: fail } },
      ready({ motion }) {
        if (motion.status === "FAILED") return fail();
        current = motion;
        result.textContent = "";
        play.textContent = motion.status === "RUNNING" ? "Pause" : "Play";
        controls.disabled = false;
        motion.onFrame(({ runId, state, position, status, error }) => {
          if (motion !== current) return;
          if (error) return fail();
          if (run !== runId) {
            run = runId;
            balls.forEach(b => { b.path = []; });
          }
          // A delivered frame can skip ticks. Finish both trials at exactly two seconds.
          if (position.step >= endStep && status === "RUNNING" && !controls.disabled) {
            return control(async m => {
              await m.pause();
              if (m === current) await m.seek({ step: endStep });
            });
          }
          if (position.step > endStep) return;
          draw(state);
          if (position.step === endStep && status === "PAUSED") {
            play.textContent = "Replay";
            result.textContent = scene.takeaway(option.checked);
          }
        });
      },
    };
    return {
      el, group: "dark", graph: { sim },
      enter() {
        option.checked = false;
        controls.disabled = true;
        result.textContent = "Loading experiment...";
        balls.forEach(b => { b.path = []; });
        draw(initial);
      },
      leave() { current = null; },
    };
  }

  window.CracktroDeck.create({
    width: 1600, height: 900, scheme: "dark", css,
    kit: services => ({ experiment: scene => experiment(services, scene) }),
  });
})();
