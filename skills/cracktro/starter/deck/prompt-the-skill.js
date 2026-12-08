// One prompt loads only the guides it needs: a router from prompt to SKILL.md core to the guides it pulls
window.CracktroDeck.slide({
  id: "prompt-the-skill",
  css: `
    /* One prompt loads only the guides it needs (#prompt-the-skill): prompt → SKILL.md → the guides it pulls; data-s lists the steps a part is lit (--on) */
    .ct-ps [data-s] { --on: 0; }
    ${[0, 1, 2, 3, 4].map(k => `.ct-ps[data-step="${k}"] [data-s~="${k}"]`).join(", ")} { --on: 1; }
    .ct-ps-board { position: relative; width: 1640px; height: 470px; }
    .ct-ps-wires { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .ct-ps-w { fill: none; stroke: color-mix(in srgb, var(--ac) calc(var(--on) * 100%), #3d444d); stroke-width: 3; stroke-dasharray: 8 10; opacity: calc(.45 + .55 * var(--on)); animation: ct-ps-flow .9s linear infinite; }
    @keyframes ct-ps-flow { to { stroke-dashoffset: calc(-18px * var(--on)); } }
    .ct-ps-lbl { font: 500 18px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-ps-prompt { position: absolute; left: 0; top: 120px; width: 470px; height: 240px; padding: 22px 26px; border-radius: 22px 22px 22px 6px; border: 1px solid #3d444d; background: #151b23e0; }
    .ct-ps-say { position: absolute; left: 26px; right: 16px; top: 58px; display: grid; font: 400 22px/2.2 var(--mono); color: #e6edf3; opacity: var(--on); transition: opacity .4s; }
    .ct-ps-say i { color: #6e7681; font-style: normal; }
    .ct-ps-seg { position: relative; }
    .ct-ps-seg::after { content: attr(data-tag); position: absolute; left: 0; top: calc(100% + 3px); font: 600 14px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; color: var(--ac); opacity: 0; transition: opacity .4s; }
    .ct-ps[data-step="4"] .ct-ps-seg[data-tag] { color: var(--ac); text-decoration: underline 2px; text-underline-offset: 4px; }
    .ct-ps[data-step="4"] .ct-ps-seg[data-tag]::after { opacity: 1; }
    .ct-ps-hub { position: absolute; left: 560px; top: 40px; width: 420px; height: 400px; padding: 24px 28px; display: grid; align-content: start; gap: 10px; border-radius: 22px; border: 2px solid #6e7681; background: #151b23; }
    .ct-ps-hub > b { font: 700 46px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-ps-hub p { margin: 0; font-size: 22px; line-height: 1.45; color: #8b949e; }
    .ct-ps-route { position: absolute; left: 24px; right: 24px; bottom: 24px; height: 120px; padding: 14px 20px; display: grid; align-content: center; gap: 6px; border-radius: 14px; border: 1px dashed #3d444d; background: #0d1117;
      font-size: 24px; line-height: 1.3; color: #f0f6fc; opacity: var(--on); transition: opacity .4s; }
    .ct-ps-route em { font: 500 17px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; font-style: normal; color: #9198a1; }
    .ct-ps:not([data-step="0"]) .ct-ps-route { border: 2px solid var(--ac); }
    .ct-ps:not([data-step="0"]) .ct-ps-route em { color: var(--ac); }
    .ct-ps-shelf { position: absolute; left: 1070px; top: 8px; }
    .ct-ps-tile { position: absolute; width: 280px; height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px; border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--ac) calc(var(--on) * 100%), #30363d); background: color-mix(in srgb, var(--ac) calc(var(--on) * 16%), #0d1117); opacity: calc(.45 + .55 * var(--on)); transition: opacity .4s, border-color .4s, background .4s; }
    .ct-ps-tile.more { border-style: dashed; }
    .ct-ps-tile code { font: 400 19px/1 var(--mono); color: #c9d1d9; white-space: nowrap; }
    .ct-ps-tile span { font: 600 13px/1 var(--mono); letter-spacing: .05em; flex: none; text-transform: uppercase; color: var(--ac); opacity: var(--on); }
    @media (prefers-reduced-motion: reduce) { .ct-ps-w { animation: none; } .ct-ps-say, .ct-ps-route, .ct-ps-tile, .ct-ps-seg::after { transition: none; } }
  `,
  build: ({ h, row, head, em, steps }) => {
    // Shelf rows (top 44 + 62·row); wired guides sit in the left column so wires never cross a tile.
    const shelf = [
      ["mechanics.md", "storytelling.md"],
      ["brand.md", "data-stories.md"],
      ["theme.md", "visual-language.md"],
      ["a11y.md", "content-rules.md"],
      ["slide-patterns.md", "voice.md"],
      ["speaker-notes.md", "perf.md"],
      ["setup.md", "+ more"],
    ];
    const lit = { "brand.md": "2", "theme.md": "2", "a11y.md": "2", "speaker-notes.md": "3 4" };
    const tiles = shelf.flatMap((pair, r) =>
      pair.map((name, c) => h("div", { class: `ct-ps-tile${name.startsWith("+") ? " more" : ""}`, "data-s": lit[name] || "", style: { left: `${1070 + c * 295}px`, top: `${44 + r * 62}px` } }, h("code", {}, name), lit[name] ? h("span", {}, "loaded") : null))
    );
    const wires = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wires.setAttribute("class", "ct-ps-wires");
    wires.setAttribute("viewBox", "0 0 1640 470");
    wires.setAttribute("aria-hidden", "true");
    const wire = (row, s) => `<path class="ct-ps-w" data-s="${s}" d="M980 356 C1026 356 1024 ${69 + row * 62} 1070 ${69 + row * 62}"/>`;
    wires.innerHTML = `<path class="ct-ps-w" data-s="1 2 3 4" d="M470 240 H560"/>${wire(1, "2")}${wire(2, "2")}${wire(3, "2")}${wire(5, "3 4")}`;
    const seg = (text, tag) => h("span", tag ? { class: "ct-ps-seg", "data-tag": tag } : { class: "ct-ps-seg" }, text);
    const prompt = (s, ...lines) => h("div", { class: "ct-ps-say", "data-s": s }, lines.map(l => h("span", {}, ...[].concat(l))));
    const route = (s, ...kids) => h("div", { class: "ct-ps-route", "data-s": s }, ...kids);
    const diagram = h(
      "div",
      { class: "ct-ps-board", role: "img" },
      wires,
      h(
        "div",
        { class: "ct-ps-prompt" },
        h("div", { class: "ct-ps-lbl" }, "Your prompt"),
        prompt("0", h("i", {}, "…")),
        prompt("1 2", ["Use ", seg("/cracktro"), " to"], "add a high-contrast skin", "for a bright projector"),
        prompt("3 4", ["Use ", seg("/cracktro", "skill"), " to"], seg("tighten the speaker notes", "outcome"), ["on ", seg("#kiosk-captions-and-voice", "slide id")])
      ),
      h(
        "div",
        { class: "ct-ps-hub" },
        h("div", { class: "ct-ps-lbl" }, "Always loaded"),
        h("b", {}, "SKILL.md"),
        h("p", {}, "deck layout first · stable slide ids · slide list in step · preview and tests"),
        route("0", h("em", {}, "Reference files"), "load only what the task needs"),
        route("1 2", h("em", {}, "Load when"), "colour, contrast, skins, themes"),
        route("3 4", h("em", {}, "Rule"), "speaker notes follow speaker-notes.md")
      ),
      h("div", { class: "ct-ps-lbl ct-ps-shelf" }, "Guides · on disk until needed"),
      tiles
    );
    const el = h(
      "section",
      { class: "slide ct build ct-ps" },
      head("Build · command", ["One prompt loads only the ", em("guides it needs")], "Press → to send two prompts through the skill."),
      diagram
    );
    const aria = [
      "Diagram: an empty prompt, the always-loaded SKILL.md core in the middle and a shelf of guides on disk, none loaded.",
      "The prompt “Use /cracktro to add a high-contrast skin for a bright projector” reaches SKILL.md, which matches colour, contrast, skins and themes.",
      "Only brand.md, theme.md and a11y.md load; every other guide stays on disk.",
      "A second prompt, “Use /cracktro to tighten the speaker notes on #kiosk-captions-and-voice”, swaps them out: only speaker-notes.md loads.",
      "The second prompt names three things: the skill (/cracktro), the outcome (tighten the speaker notes) and the slide id (#kiosk-captions-and-voice).",
    ];
    const st = steps(el, 4);
    const paint = () => diagram.setAttribute("aria-label", aria[Number(el.dataset.step)]);
    paint();
    return {
      id: "prompt-the-skill",
      group: "build",
      notes:
        "What: Two prompts pass through the /cracktro skill. Its core, SKILL.md, is always loaded and routes each task to the guides it needs: a skin request loads the colour and accessibility guides, a notes request swaps them for the speaker-notes guide, and the rest stay on disk.\nWhy: Small always-on rules keep every edit consistent, and on-demand guides keep the agent's context free for your slides.\nWhen: Name the skill, the outcome and the slide id in your prompt; the agent picks the guide.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
