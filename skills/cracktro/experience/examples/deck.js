// Illustrative: one paused packing station. A burst arrives at time zero.
CracktroDeck.slide({
  id: "gate", scope: true,
  css: `
    .station { position:absolute; inset:9% 7%; color:#f6f4ff; background:#11132e; padding:70px; overflow:hidden }
    .belt { position:absolute; inset:51% 0 33%; background:repeating-linear-gradient(105deg,#25325d 0 42px,#394980 42px 48px) }
    .gantry { position:absolute; width:54%; height:84%; right:0; top:4% }
    .station h1 { font-size:88px; line-height:1.05; margin:28px 0; letter-spacing:-.04em }
    .station p { font-size:35px; margin:0 }
    .station strong { color:#ffb956 }
    .lamp { display:inline-block; width:24px; height:24px; border-radius:50%; background:#62ffdd; box-shadow:0 0 28px #62ffdd }
    .queue { position:absolute; left:70px; top:53%; width:40%; height:10%; transform-origin:left;
      transform:scaleX(var(--load,0)); background:repeating-linear-gradient(90deg,transparent 0 7%,#ffe6ac 7% 11%,transparent 11% 20%),
        repeating-linear-gradient(90deg,#ffb956 0 18%,transparent 18% 20%) }
    .controls { position:absolute; bottom:70px; display:flex; align-items:center; gap:36px }
    .station button { font:inherit; font-size:32px; padding:20px 34px; background:#62ffdd; color:#11132e; border:0; border-radius:50px }
    .station button:disabled { background:#bebfcd }
  `,
  build({ h, uid }) {
    const belt = h("div", { class: "belt" }), gantry = h("div", { class: "gantry" });
    const count = h("strong", {}, "–"), failure = h("span", { role: "alert" });
    const send = h("button", { disabled: true }, "Send six parcels");
    const el = h("section", { class: "slide" }, h("div", { class: "station" },
      belt, h("div", { class: "queue" }), gantry,
      h("p", {}, h("i", { id: uid("lamp"), class: "lamp", ambient: true }), "  Packing line · illustrative"),
      h("h1", {}, "One gate.", h("br"), "Six parcels."),
      h("p", {}, "One parcel fits at a time."),
      h("div", { class: "controls" }, send, h("p", { role: "status" }, count, " waiting at the gate"), failure)));
    return {
      group: "dark", el,
      experience: {
        signals: {
          lift: 650, waiting: { from: "line.stages.0.queued" }, busy: { from: "line.stages.0.busy" },
          load: { from: "line.stages.0.queued", input: [0, 5] },
        },
        sim: {
          sims: { line: CracktroSim.pipeline({ stages: [{ name: "Pack", serviceTime: 2 }] }) },
          autostart: false,
          ready({ line }) {
            if (line.status === "FAILED") { failure.textContent = "Line unavailable"; return; }
            send.disabled = false;
            send.onclick = async () => {
              send.disabled = true;
              try { await line.commands.Inject({ count: 6 }); }
              catch (error) { if (!line.closed) { failure.textContent = "Burst failed"; console.error(error); } }
            };
          },
        },
        ambient: "pulse",
        shader: { host: belt, shader: "flow", params: { background: "#25325d" }, bind: { intensity: "--load" } },
        scene3D: { host: gantry, objects: [
          { id: "base", scale: [4, .45, 3], position: [0, -1.35, 0], color: "#797aff", ambient: false },
          ...[-1.6, 1.6].map(x => ({ id: `post${x}`, position: [x, .4, 0], scale: [.45, 3.2, .5], color: "#797aff", ambient: false })),
          { id: "beam", scale: [3.8, .55, .6], position: [0, 2, 0], color: "#62ffdd",
            bind: { "position.y": "--lift" },
            ambient: { type: "pulse", bind: { weight: "--load" } } },
          { id: "parcel", position: [0, -.3, 0], rotation: [0, .1, 0], ambient: false,
            bind: { visible: "--busy", "position.z": "--load" }, children: [
              { id: "box", scale: [1.6, 1.6, 1.6], color: "#ffb956", ambient: false },
              { id: "tape", scale: [.34, 1.62, 1.62], color: "#ffe6ac", ambient: false },
            ] },
        ] },
        soundtrack: { motor: { instrument: "drone", notes: [45], bind: { gain: { source: "--load", range: [0, .025] } } } },
      },
      enter() { count.textContent = "–"; send.disabled = true; failure.textContent = ""; },
      tick(_, frame) {
        const text = String(frame.values["--waiting"]);
        if (count.textContent !== text) count.textContent = text;
      },
      leave() { send.onclick = null; },
    };
  },
});

CracktroDeck.slide({
  id: "hold", experience: { signals: { rise: 500 }, soundtrack: false },
  build: ({ h }) => ({ group: "dark", el: h("section", { class: "slide" },
    h("h1", { style: { transform: "translateY(calc(40px - var(--rise, 1) * 40px))" } }, "Capacity sets the pace.")) }),
});

CracktroDeck.create({ scheme: "dark", sound: CracktroDeck.synth({ soundtrack: {} }), scoreButton: true });
