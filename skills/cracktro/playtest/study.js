// Public stimuli only; assignment order, rubrics and responses stay off this page.
(() => {
  const arm = new URLSearchParams(location.search).get("v");
  if (!["a", "b", "c", "d", "e"].includes(arm)) return;
  const live = arm === "e";
  const asset = { b: "generic-parcel", c: "parcel", d: "package", e: "parcel" }[arm];
  window.CracktroImages = { assets: [
    ...window.CracktroImages.assets.map(a => ({ ...a, path: `images/examples/${a.path}` })),
    ...window.CracktroControls.assets.map(a => ({ ...a, path: `playtest/${a.path}` })),
  ] };
  if (asset && !window.CracktroImages.assets.some(a => a.id === asset)) return;

  window.CracktroDeck.slide({
    id: "parcel-detail",
    build({ h }) {
      const art = asset ? window.CracktroDeck.image(asset, { width: 320, height: 320, fit: "contain" }) : null;
      const output = h("div", { role: "status" });
      const button = h("button", { type: "button", disabled: true }, "Add two sorters");
      const el = h("section", { class: "slide trial" },
        h("header", {}, "Parcel depot  /  Illustrative model"),
        h("h1", {}, "Can a bigger sorting crew ship more parcels?"),
        h("p", {}, "Nine parcels arrive together. Each takes two seconds to sort and two to load. Only one parcel fits in the loading bay at a time."),
        h("aside", {}, art),
        h("h2", {}, "Six seconds after arrival"),
        output, live ? button : null);
      const slide = { el, group: "light" };
      function result(workers, sort, load, shipped) {
        return h("p", {}, h("strong", {}, workers === 1 ? "1 sorter" : "3 sorters"),
          `${sort} waiting to sort · ${load} waiting to load · ${shipped} shipped`);
      }
      if (!live) {
        output.append(result(1, 5, 0, 2), result(3, 0, 6, 2));
        return slide;
      }
      function fail() {
        button.disabled = true;
        output.textContent = "Simulation unavailable. Stop this trial.";
      }
      slide.leave = () => {
        button.disabled = true;
        button.onclick = null;
        output.replaceChildren();
      };
      const sim = {
        autostart: false,
        sims: { line: { ...window.CracktroSim.pipeline({ stages: [
          { name: "Sort", serviceTime: 2 }, { name: "Load", serviceTime: 2 },
        ] }), onError: fail } },
        ready({ line }) {
          if (line.status === "FAILED") return fail();
          async function show(workers) {
            button.disabled = true;
            try {
              await line.reset();
              await line.call("SetWorkers", { name: "Sort", workers });
              await line.call("Inject", { count: 9 });
              await line.seek({ time: 6 });
            } catch {
              if (!line.closed) fail();
            }
          }
          line.onFrame(({ position, state, runId }) => {
            if (line.closed || runId !== line.runId || position.time !== 6) return;
            const [sort, load] = state.stages;
            output.replaceChildren(result(sort.workers, sort.queued, load.queued, state.completed));
            button.textContent = sort.workers === 1 ? "Add two sorters" : "Use one sorter";
            button.onclick = () => show(sort.workers === 1 ? 3 : 1);
            button.disabled = false;
          });
          show(1);
        },
      };
      slide.graph = { sim };
      return slide;
    },
  });
  window.CracktroDeck.create({
    scheme: "light", width: 1600, height: 900,
    css: `
      .trial { padding: 94px 100px; background: #f8f1e2; color: #282621; font: 36px/1.35 system-ui,sans-serif; }
      .trial header { font: bold 24px ui-monospace,monospace; color: #b4351e; text-transform: uppercase; }
      .trial h1 { max-width: 1030px; margin: 28px 0; font: bold 76px/1.04 Georgia,serif; letter-spacing: -.04em; }
      .trial p { max-width: 1050px; margin: 0; }
      .trial aside { position: absolute; right: 100px; top: 100px; }
      .trial h2 { margin: 60px 0 20px; font: bold 47px Georgia,serif; }
      .trial [role=status] p { max-width: none; border-top: 2px solid; padding: 18px 0; }
      .trial strong { display: inline-block; width: 260px; color: #b4351e; }
      .trial button { background: #b4351e; color: white; font: bold 30px system-ui,sans-serif; padding: 14px 28px; border: 0; cursor: pointer; }
      .trial button:focus-visible { outline: 5px solid #282621; outline-offset: 5px; }
    `,
  });
})();
