(async () => {
  const response = await fetch("gallery.json");
  if (!response.ok) throw new Error("Run node diagram/gallery.mjs before serving the gallery");
  const { scenes, flow, time, c4 } = await response.json();
  const { h, slide, create } = window.CracktroDeck;
  const params = new URLSearchParams(location.search);
  const theme = params.get("theme"), architecture = params.has("c4");
  if (architecture) document.title = "Repository architecture · CracktroDiagram";
  const views = architecture ? c4 : [...scenes, [scenes[0], scenes[1]]].map(view => ({
    id: view.family ?? "tour", title: "GITHUB AGENTIC WORKFLOWS   /   DAILY ACCESSIBILITY", scenes: view,
  }));
  for (const [i, { id, title: heading, scenes: view }] of views.entries()) {
    const skin = theme === "light" || theme === "dark" ? theme : i % 2 ? "light" : "dark";
    slide({
      id,
      build() {
        const title = h("h2"), caption = h("p"), index = h("span");
        const player = window.CracktroDiagram.create(view, { skin, onStep(scene, pose) {
          title.textContent = scene.title;
          caption.textContent = pose.label ?? scene.description ?? "";
          const stop = pose.stop ? `  ·  stop ${pose.stop}/${scene.poses.length - 1}` : "";
          index.textContent = `${String(i + 1).padStart(2, "0")}  /  ${view.family ?? `tour  ·  ${scene.family}`}${stop}`;
        } });
        const el = h("section", { class: `slide dg-board dg-${skin}` },
          h("header", {}, architecture ? `C4   /   ${heading}   /   ${id.slice(3)}` : heading, index),
          title, h("div", { class: "dg-canvas" }, player.el), caption);
        return { el, group: skin, ...player.hooks, diagram: player };
      },
    });
  }
  if (!architecture) slide({
    id: "synchronized",
    build() {
      const skin = theme === "dark" ? "dark" : "light";
      const workflow = h("div"), timeline = h("div");
      const el = h("section", { class: `slide dg-board dg-${skin}` },
        h("header", {}, "GITHUB AGENTIC WORKFLOWS   /   DAILY ACCESSIBILITY", h("span", {}, "10  /  synchronized")),
        h("h2", {}, flow.title), h("div", { class: "dg-canvas dg-sync" }, workflow, timeline),
        h("p", {}, "Illustrative seconds. The draft path opens only after the recheck at 80 seconds."));
      return { el, group: skin, graph: {
        signals: {
          elapsed: { op: "mul", args: ["run", 95] }, run: 1900,
          move: { op: "smooth", args: ["review"] }, review: 1600,
          publish: { op: "normalize", args: ["elapsed", 80, 95] },
          reject: { op: "mix", args: [1, .75, "publish"] },
        },
        diagram: [{ host: workflow, scene: flow, skin }, { host: timeline, scene: time, skin }],
      } };
    },
  });
  create({ scheme: "dark", css: `
    .dg-board { padding:64px 100px 76px; background:#0a111b; color:#edf4fb; --title:#78c8ff; }
    .dg-board.dg-light { background:#edf1f7; color:#142436; --title:#0759ae; }
    .dg-board header { font:600 21px var(--mono); letter-spacing:.09em; color:var(--title); display:flex; justify-content:space-between; text-transform:uppercase }
    .dg-board h2 { margin:24px 0 36px; font:650 56px/1.13 var(--display); letter-spacing:-.03em }
    .dg-canvas { height:720px; border-radius:24px; border:1px solid #879db34f; overflow:hidden }
    .dg-sync { display:grid; grid-template-rows:436px 276px; gap:6px }
    .dg-board p { font:450 27px/1.3 var(--sans); margin:26px 0 }
  ` });
})();
