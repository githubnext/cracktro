/* global CracktroDeck */
function plate(h, topic, title, conclusion, beats) {
  const host = h("div", { class: "model", role: "img", "aria-label": conclusion });
  const label = h("div", { class: "beat", role: "status" });
  const el = h("section", { class: "slide study" }, host,
    h("div", { class: "folio" }, "Field notes", h("b", {}, topic)),
    h("div", { class: "copy" }, h("h1", {}, title), h("p", {}, conclusion)),
    label);
  const count = beats.length - 1;
  const steps = CracktroDeck.stepper(count, { el, describe: beats.slice(1),
    onStep(i) { label.textContent = `0${i + 1}  /  ${beats[i]}`; } });
  const graph = {
    operators: { beats: { op: "StepRise", params: { count } } },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
      reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
    } },
    stepMs: 850, stillMs: 0,
  };
  return { el, host, mount(view) {
    return { el, group: "studies", graph, ...view, ...steps,
      enter(dir) { steps.enter(dir); return view.enter(dir); },
      still() { steps.still(); return view.still(); },
      reading: { blocks: [{ type: "text", text: conclusion }] },
    };
  } };
}

CracktroDeck.create({ scheme: "auto", sound: false, kit: () => ({ plate }), css: `
  .study { --ink:#f3f5fa; --muted:#bdcfe3; --accent:#ffc662; --rule:#38516b;
    color:var(--ink); background:radial-gradient(ellipse at 72% 48%,#213d57,#0c1828 65%); }
  body.light .study { --ink:#142435; --muted:#30465d; --accent:#904100; --rule:#96aec1;
    background:radial-gradient(ellipse at 72% 48%,#fff,#e6eff4 65%); }
  .study .model { position:absolute; inset:134px 38px 130px 760px; }
  .study .copy { position:absolute; top:49%; left:108px; width:636px; transform:translateY(-50%); }
  .study h1 { margin:0; font:720 102px/1.02 system-ui,sans-serif; letter-spacing:-5px; text-wrap:balance; }
  .study p { margin:46px 0 0; font:400 40px/1.36 system-ui,sans-serif; color:var(--muted); text-wrap:pretty; }
  .study .folio,.study .beat { position:absolute; left:108px; right:108px; text-transform:uppercase;
    font:600 26px/1.4 ui-monospace,monospace; letter-spacing:3px; color:var(--accent); }
  .study .folio { top:64px; padding-bottom:26px; border-bottom:2px solid var(--rule); }
  .study .folio b { margin-left:36px; padding-left:36px; border-left:2px solid var(--rule); color:var(--muted); }
  .study .beat { bottom:64px; padding-top:26px; border-top:2px solid var(--rule); white-space:pre; }
` });
