// A bounded slice of the public snapshot, laid out by the local graph worker.
window.CracktroOntology = ({ el, id, graph, selected, inSlide, onSelect, links }) => {
  const { h } = window.CracktroDeck, G = window.CracktroGraph;
  G.injectCss(document);
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  const button = (text, label, onclick) => h("button", { type: "button", "aria-label": label, title: label, onclick }, text);
  const option = (value, label) => h("option", { value }, label);
  const filter = (label, values) => h("select", { "aria-label": label, onchange: reset },
    option("", `All ${label.toLowerCase()}s`), [...new Set(values.filter(Boolean))].sort().map(v => option(v, v)));
  const type = filter("Concept type", graph.nodes.map(n => n.type));
  const relation = filter("Relationship type", graph.edges.map(e => e.label));
  const domain = filter("Domain", graph.nodes.map(n => n.domain));
  const topic = filter("Topic", graph.nodes.map(n => n.topic));
  const search = h("input", { type: "search", placeholder: "Find a concept", "aria-label": "Find a concept" });
  const picker = h("select", { "aria-label": "Inspect concept", onchange: () => viewer?.select(picker.value) });
  const count = h("span", { role: "status" });
  const prev = button("‹", "Previous graph page", () => { page--; draw(); });
  const next = button("›", "Next graph page", () => { page++; draw(); });
  const filters = h("div", { class: "co-bar", hidden: true }, type, relation, domain, topic);
  const toggle = button("Filters", "Filters", () => {
    filters.hidden = !filters.hidden;
    toggle.setAttribute("aria-expanded", String(!filters.hidden));
  });
  toggle.setAttribute("aria-expanded", "false");
  const back = button("Leave neighborhood", "Leave neighborhood", reset);
  const info = h("aside", { "aria-label": "Concept properties", hidden: true });
  const canvas = h("div", { class: "co-graph" });
  const title = h("div", { class: "co-title", hidden: true }, "Ontology");
  const toolbar = h("div", { class: "co-bar" }, search, picker, toggle,
    button("−", "Zoom out", () => viewer?.zoom(.8)), button("+", "Zoom in", () => viewer?.zoom(1.25)),
    button("Fit", "Fit graph", () => viewer?.fit()), back, prev, count, next);
  const box = h("div", { class: "cr-concepts", role: "region", "aria-label": "Ontology explorer" },
    title, toolbar, filters, h("div", { class: "co-body" }, canvas, info));
  el.append(box);
  document.head.append(h("style", { textContent: `
.cr-concepts{--paper:var(--cr-ref-bg,#0d1117);--ink:#f0f6fc;--line:#8191a5;--hit:#79c0ff;--card:#161e29;
  color-scheme:dark;background:var(--paper);color:var(--ink);font:15px/1.45 var(--sans,system-ui),sans-serif;
  position:absolute;inset:0;display:flex;flex-direction:column}
body.light .cr-concepts{color-scheme:light;--paper:var(--cr-ref-bg,#fff);--ink:#1f2328;--line:#596979;--hit:#0550ae;--card:#f0f5fa}
.cr-concepts [hidden]{display:none}
.cr-concepts.co-static .co-bar{display:none}
.co-title{margin:0 12px;padding:.75em 4px .5em;font:600 2rem/1.2 var(--display,inherit);border-bottom:2px solid var(--cr-ref-ac,var(--line))}
.co-bar,.co-body{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 12px}
.co-bar+.co-bar{padding-top:0}
.cr-concepts :is(input,select,button){min-width:34px;max-width:min(44vw,15rem);min-height:34px;padding:4px 8px;
  color:inherit;background:var(--card);border:1px solid var(--line);border-radius:5px;font:inherit}
.cr-concepts input{width:12rem}
.cr-concepts input::placeholder{color:inherit;opacity:.8}
.cr-concepts :is(button,select){cursor:pointer}
.cr-concepts :is(a,button:hover,button[aria-expanded=true]){color:var(--hit)}
.cr-concepts :focus-visible{outline:3px solid var(--hit);outline-offset:1px}
.cr-concepts button:disabled{opacity:.55;cursor:default}
.co-body{flex:1;min-height:0;flex-wrap:nowrap;align-items:stretch;gap:0;padding:0}
.co-graph{min-width:0;min-height:0;flex:1}
.co-graph .cg.hl :is(.cg-n,.cg-t,.cg-et,.cg-e,.cg-a){opacity:1}
.co-graph .cg-n{cursor:pointer}
.co-graph .cg-n.sel{fill:color-mix(in srgb,var(--hit) 22%,var(--card));stroke-width:4}
.co-body aside{width:min(30vw,20rem);overflow:auto;overflow-wrap:anywhere;padding:12px 16px 64px;border-inline-start:1px solid var(--line)}
.co-body aside :is(button,a){display:block;margin-block:8px;text-align:start;max-width:100%}
.co-body aside strong{display:block;font-size:1.2em}
@media(max-width:700px){.co-body{flex-direction:column}.co-body aside{width:auto;max-height:30vh;border:0;border-top:1px solid var(--line)}}
` }));
  const layer = G.screenLayer(el, box, id, () => viewer);
  // The explorer leaves the slide for a screen layer, so it copies the band colours the deck paints on its slide.
  const tint = () => {
    for (const name of ["--cr-ref-bg", "--cr-ref-ac"]) {
      const value = el.style.getPropertyValue(name);
      if (value) box.style.setProperty(name, value);
      else box.style.removeProperty(name);
    }
  };
  tint();
  new MutationObserver(tint).observe(el, { attributes: true, attributeFilter: ["style"] });
  let viewer, pending, timer, page = 0, anchor = "", visibleEdges = [];
  for (const event of ["touchstart", "touchend"]) box.addEventListener(event, e => e.stopPropagation(), { passive: true });
  box.addEventListener("keydown", e => {
    if (e.target.matches("input,select")) e.stopPropagation();
    if (e.key === "Enter" && e.target === search && search.value.trim()) {
      const match = matches()[0];
      if (match) focus(match.id);
    }
  });
  search.oninput = () => { clearTimeout(timer); timer = setTimeout(reset, G.SEARCH_DEBOUNCE); };

  function matches() {
    const q = search.value.trim().toLowerCase();
    return graph.nodes.filter(n => (!type.value || type.value === n.type) &&
      (!domain.value || domain.value === n.domain) && (!topic.value || topic.value === n.topic) &&
      (!q || n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)));
  }
  function reset() {
    if (document.activeElement === back) search.focus();
    anchor = "";
    page = 0;
    draw();
  }
  function focus(nodeId) {
    search.value = "";
    anchor = nodeId;
    page = 0;
    return draw();
  }
  function inspect(node) {
    const item = byId.get(node?.id);
    picker.value = item?.id || "";
    info.hidden = !item;
    onSelect(item?.id || "");
    if (!item) return;
    const neighbors = visibleEdges.filter(e => e.source === item.id || e.target === item.id);
    const properties = [`Type: ${item.type}`, item.domain && `Domain: ${item.domain}`, item.topic && `Topic: ${item.topic}`];
    info.replaceChildren(h("strong", {}, item.label), h("div", {}, properties.filter(Boolean).join(" · ")),
      ...(item.summary ? [h("p", {}, item.summary)] : []),
      ...(anchor === item.id ? [] : [button("Neighborhood", "Focus on neighborhood", () => { focus(item.id); back.focus(); })]),
      ...links(item), ...neighbors.map(edge => {
        const out = edge.source === item.id, other = byId.get(out ? edge.target : edge.source);
        const label = `${byId.get(edge.source).label} ${edge.label} ${byId.get(edge.target).label}`;
        return button(`${out ? "→" : "←"} ${edge.label} · ${other.label}`, label, () => {
          viewer.select(other.id);
          viewer.el.focus();
        });
      }));
    info.scrollTop = 0;
  }

  async function draw() {
    clearTimeout(timer);
    pending?.abort();
    viewer?.destroy();
    viewer = null;
    pending = new AbortController();
    const { signal } = pending;
    const nodes = matches(), ids = new Set(nodes.map(n => n.id));
    const edges = graph.edges.filter(e => (!relation.value || e.label === relation.value) &&
      (!anchor || e.source === anchor || e.target === anchor) && ids.has(e.source) && ids.has(e.target));
    // Page relationships, not just nodes: even a dense clique or one high-degree hub stays bounded.
    const connected = new Set(edges.flatMap(e => [e.source, e.target]));
    const loose = anchor ? (edges.length ? [] : [byId.get(anchor)]) :
      relation.value ? [] : nodes.filter(n => !connected.has(n.id));
    const limit = 16, total = edges.length + loose.length, start = page * limit;
    visibleEdges = edges.slice(start, start + limit);
    const shown = new Set(visibleEdges.flatMap(e => [e.source, e.target]));
    for (const node of loose.slice(Math.max(0, start - edges.length), Math.max(0, start + limit - edges.length))) shown.add(node.id);
    const visible = [...shown].map(key => byId.get(key));
    picker.replaceChildren(option("", "Inspect concept"), ...visible.map(n => option(n.id, n.label)));
    picker.disabled = true;
    back.hidden = !anchor;
    prev.hidden = next.hidden = total <= limit;
    prev.disabled = !page;
    next.disabled = start + limit >= total;
    info.hidden = true;
    count.textContent = total ? "Laying out…" : "No matches";
    if (!inSlide()) onSelect(anchor);
    if (!total) return;
    try {
      const layout = await G.layout({ nodes: visible.map(({ id, label }) => ({ id, label })), edges: visibleEdges, directed: true },
        { signal, algorithm: "layered", direction: "LR", routing: "bundled", layerSep: 90, arrowLength: 8, font: "system-ui" });
      if (signal.aborted) return;
      viewer = G.view(canvas, layout, {
        renderer: "svg", controls: false, fullscreen: false, search: false, onSelect: inspect,
        skin: { bg: "var(--paper)", fg: "var(--ink)", node: "var(--card)", font: "system-ui",
          stroke: "var(--line)", edge: "var(--line)", edgeOpacity: 1, accent: "var(--hit)" },
      });
      viewer.el.setAttribute("aria-label", "Concept graph. Arrow keys pan, plus and minus zoom, 0 fits, brackets select, Escape clears.");
      picker.disabled = false;
      count.textContent = total > limit ? `Page ${page + 1} of ${Math.ceil(total / limit)}` :
        `${visible.length} concept${visible.length === 1 ? "" : "s"}`;
      if (!inSlide() && (anchor || visible.length === 1)) viewer.select(anchor || visible[0].id);
    } catch (error) {
      if (!signal.aborted) count.textContent = `Graph unavailable: ${error.message}`;
    }
  }
  function selectConcept(key) {
    for (const field of [type, relation, domain, topic]) field.value = "";
    return focus(key);
  }
  return {
    enter() {
      const capture = inSlide();
      title.hidden = !capture;
      box.classList.toggle("co-static", capture);
      if (!capture) layer.toScreen();
      return selectConcept(capture ? "" : selected());
    },
    leave() { clearTimeout(timer); pending?.abort(); layer.fromScreen(); },
    describe: () => viewer?.describe() || count.textContent,
    selectConcept,
  };
};
