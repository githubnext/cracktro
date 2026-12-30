import catalog from "./evidence.json" with { type: "json" };

(() => {
  const { classes, sources, artifacts } = catalog;
  const artifact = id => artifacts.find(a => a.id === id);
  const assetOf = id => window.CracktroImages.assets.find(a => a.id === id);
  const percent = v => `${(v * 100).toFixed(2)}%`;
  const fills = { observed: "#5cc98a", supported: "#6fa8ff", plausible: "#e5b454", unknown: "#8d857a" };

  const link = (h, id, label) => h("a", {
    href: sources[id].url, target: "_blank", rel: "noopener noreferrer",
    onclick: event => event.stopPropagation(),
  }, label ?? sources[id].label, " ↗");
  const sourceRow = (h, ids) => h("p", { class: "px-sources" }, h("b", {}, "Sources "), ...[...new Set(ids)].map(id => link(h, id)));
  const badge = (h, key) => h("span", { class: `px-class px-${key}` }, `${classes[key].mark} ${classes[key].label}`);
  const page = (h, data, cls, ...kids) => h("section", { class: `slide px ${cls}` },
    h("header", { class: "px-head" }, h("p", { class: "px-eyebrow" }, data.eyebrow), h("h2", {}, data.title),
      data.sub ? h("p", { class: "px-sub" }, data.sub) : null),
    ...kids);
  const button = (h, label, onClick, pressed) => h("button", {
    type: "button", ...(pressed === undefined ? {} : { "aria-pressed": String(pressed) }),
    onclick: event => { event.stopPropagation(); onClick(); },
  }, label);

  // One image frame, or a synchronized bare/colour pair. Zoom re-crops both layers, so the AI badge stays visible.
  function viewer({ h, rangeInput }, { bare, variants, regions, width, height, sideWidth, todayLabel, thenLabel }) {
    const state = { variant: 0, region: null, side: false, overlay: true, split: 50 };
    const listeners = [];
    const stage = h("div", { class: "px-stage" });
    const controls = h("div", { class: "px-controls" });
    const el = h("div", { class: "px-viewer" }, stage, controls);

    const cropFor = () => {
      if (state.region === null) return [0, 0, 1, 1];
      const size = 0.45, [x, y] = regions[state.region].at;
      const origin = v => Math.min(1 - size - 1e-6, Math.max(0, v - size / 2));
      return [origin(x), origin(y), size, size];
    };
    const frame = (id, w, crop, overlay) => {
      const h = Math.round(w * height / width);
      return window.CracktroDeck.image(id, { width: w, height: h, crop,
        ...(overlay ? { layers: [{ id: overlay, x: 0, y: 0, width: w, height: h, crop }] } : {}) });
    };
    const markers = crop => state.overlay ? regions.flatMap((region, i) => {
      const x = (region.at[0] - crop[0]) / crop[2], y = (region.at[1] - crop[1]) / crop[3];
      if (x < 0.02 || x > 0.98 || y < 0.02 || y > 0.98) return [];
      return [h("button", {
        type: "button", class: `px-marker px-${region.class}${state.region === i ? " px-on" : ""}`, "data-cracktro-overlap": "ignore",
        style: `left:${percent(x)};top:${percent(y)}`,
        "aria-label": `${region.label}: ${classes[region.class].label}`,
        onclick: event => { event.stopPropagation(); api.focus(state.region === i ? null : i); },
      }, classes[region.class].mark)];
    }) : [];

    function paint() {
      const crop = cropFor();
      const variant = variants[state.variant];
      const then = variant ? `${thenLabel} · ${variant.label}` : "";
      stage.replaceChildren();
      stage.classList.toggle("px-side", state.side);
      if (state.side && variant) {
        for (const [id, label] of [[bare, todayLabel], [variant.image, then]]) {
          const box = h("div", { class: "px-box", style: `width:${sideWidth}px` });
          box.append(frame(id, sideWidth, crop), ...markers(crop));
          stage.append(h("figure", {}, box, h("figcaption", {}, label)));
        }
      } else {
        const scene = frame(bare, width, crop, variant?.image);
        const box = h("div", { class: "px-box", style: `width:${width}px;height:${height}px` }, scene);
        const legend = [h("span", {}, todayLabel)];
        let range = null;
        if (variant) {
          const top = scene.querySelector(":scope > [data-ct-image]");
          const line = h("i", { class: "px-divider" });
          const move = () => {
            top.style.clipPath = `inset(0 0 0 ${state.split}%)`;
            line.style.left = `${state.split}%`;
          };
          box.append(line);
          move();
          range = rangeInput("Reveal the colour hypothesis", { min: 0, max: 100, value: state.split }, value => {
            state.split = value;
            move();
          });
          legend.push(h("span", {}, then));
        }
        box.append(...markers(crop));
        stage.append(box, ...(range ? [range] : []), h("p", { class: "px-legend" }, ...legend));
      }
      controls.replaceChildren(...[
        variant ? button(h, state.side ? "Reveal slider" : "Side by side", () => { state.side = !state.side; paint(); }, state.side) : null,
        button(h, "Evidence overlay", () => { state.overlay = !state.overlay; paint(); }, state.overlay),
        state.region === null ? null : button(h, "Whole view", () => api.focus(null)),
        ...(variants.length > 1 ? variants.map((v, i) => button(h, v.label, () => { state.variant = i; paint(); }, state.variant === i)) : []),
      ].filter(Boolean));
    }

    const api = {
      el,
      focus(region) {
        state.region = region;
        paint();
        for (const listener of listeners) listener(region);
      },
      onFocus(listener) { listeners.push(listener); },
    };
    paint();
    return api;
  }

  // Region list beside the viewer: always visible, one detail card at a time.
  function evidencePanel({ h }, regions, view) {
    const detail = h("div", { class: "px-detail", "aria-live": "polite" });
    const items = regions.map((region, i) => button(h, "", () => view.focus(i), false));
    items.forEach((item, i) => item.replaceChildren(h("span", {}, regions[i].label), badge(h, regions[i].class)));
    const show = index => {
      items.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
      if (index === null) {
        detail.replaceChildren(h("p", {}, "Step forward, or pick a region, to inspect its evidence."),
          h("p", { class: "px-note" }, classes.unknown.meaning));
        return;
      }
      const region = regions[index];
      detail.replaceChildren(
        h("dl", {},
          h("dt", {}, "Observation"), h("dd", {}, region.seen),
          h("dt", {}, "Method"), h("dd", {}, region.method),
          h("dt", {}, "Image decision"), h("dd", {}, region.decision)),
        sourceRow(h, region.sources));
    };
    view.onFocus(show);
    show(null);
    return h("aside", { class: "px-panel" }, h("h3", {}, "Evidence by surface region"), h("div", { class: "px-regions" }, ...items), detail);
  }

  const regionSteps = ({ stepper }, el, regions, view) => stepper(regions.length, {
    el,
    describe: step => `${regions[step - 1].label}: ${classes[regions[step - 1].class].label}.`,
    onStep: step => view.focus(step ? step - 1 : null),
  });

  function compare(services, data) {
    const { h } = services;
    const a = artifact(data.artifact);
    const portrait = assetOf(a.bare).height > assetOf(a.bare).width;
    const view = viewer(services, {
      bare: a.bare, variants: a.variants, regions: a.regions,
      width: portrait ? 440 : 870, height: portrait ? 660 : 580, sideWidth: portrait ? 430 : 490,
      todayLabel: "Today (AI stand-in of bare marble, not a photo)", thenLabel: "AI hypothesis",
    });
    const perspectives = h("div", { class: "px-three" },
      h("article", {}, h("h4", {}, "Today"),
        h("p", {}, "Photograph not embedded. See the real object:"),
        h("p", {}, link(h, a.record, "Museum or reference record"))),
      h("article", {}, h("h4", {}, "Academic reconstruction"),
        ...a.academic.map(item => h("p", {}, `${item.who}. `, portrait ? `${item.what} ` : "", link(h, item.source, "Read")))),
      h("article", {}, h("h4", {}, "AI reconstruction"),
        h("p", {}, a.variants.length ? a.variants.map(v => v.note).join(" ") : "Refused: no object-specific colour evidence was retrieved."),
        portrait ? h("p", { class: "px-note" }, "Generated form study. It is not registered to the real object’s geometry.") : null));
    const el = page(h, data, portrait ? "px-compare px-portrait" : "px-compare px-landscape",
      view.el, perspectives, evidencePanel(services, a.regions, view));
    return { el, ...regionSteps(services, el, a.regions, view) };
  }

  function dossier(services, data) {
    const { h } = services;
    const a = artifact(data.artifact);
    const list = (title, items) => items.length ? h("article", {}, h("h4", {}, title), h("ul", {}, ...items.map(text => h("li", {}, text)))) : null;
    const el = page(h, data, "px-dossier",
      h("div", { class: "px-context" },
        h("p", {}, `${a.context} ${a.form}`),
        h("p", { class: "px-note" }, `${a.museum} · ${a.inventory} · ${a.period} · ${a.material}`)),
      h("table", { class: "px-table" },
        h("thead", {}, h("tr", {}, ...["Surface region", "Finding", "Method", "Source"].map(t => h("th", {}, t)))),
        h("tbody", {}, ...a.regions.map(region => h("tr", {},
          h("th", { scope: "row" }, region.label, h("br", {}), badge(h, region.class)),
          h("td", {}, region.seen), h("td", {}, region.method),
          h("td", {}, ...region.sources.map(id => link(h, id))))))),
      h("div", { class: "px-cards" },
        h("article", {}, h("h4", {}, "Published reconstructions"),
          ...a.academic.map(item => h("p", {}, h("b", {}, `${item.who}. `), `${item.what} `, link(h, item.source, "Source")))),
        list("Alternative readings", a.alternatives),
        list("Still unknown", a.unknowns),
        list("Never added", a.prohibited)));
    return { el };
  }

  const points = (h, items) => h("div", { class: "px-points" }, ...items.map((item, i) => h("article", { "data-step": String(i + 1) },
    item.head ? h("h4", {}, item.head) : null,
    h("p", {}, item.text),
    h("p", {}, item.class ? badge(h, item.class) : null, ...(item.src ?? []).map(id => link(h, id))))));

  function feature(services, data) {
    const { h, reveal } = services;
    const figure = data.image ? h("figure", { class: "px-figure" },
      window.CracktroDeck.image(data.image, { width: data.width ?? 900, height: data.height ?? 600 }),
      h("figcaption", {}, data.caption)) : null;
    const el = page(h, data, data.image ? "px-feature" : "px-feature px-wide", figure, points(h, data.points));
    return { el, ...reveal(el, data.points.length) };
  }

  function scene(services, data) {
    const { h } = services;
    const view = viewer(services, {
      bare: data.today, variants: [{ image: data.then, label: data.label }], regions: data.regions,
      width: 1080, height: 720, sideWidth: 535,
      todayLabel: "Today (AI view, not a photo)", thenLabel: "AI impression",
    });
    const el = page(h, data, "px-scene", view.el, evidencePanel(services, data.regions, view));
    return { el, ...regionSteps(services, el, data.regions, view) };
  }

  const simulations = {
    vil: ["Visible light", "Near-infrared record"],
    uv: ["Daylight", "Under ultraviolet"],
    xrf: ["Beam off", "Elements respond"],
    raman: ["Laser off", "Scattered spectrum"],
    microscopy: ["Surface", "Cross-section"],
    replication: ["Blank marble", "Test panels painted"],
  };
  // Schematic teaching models built from blocks: shapes and heights are not measurements.
  function simulation(h, kind) {
    const [before, after] = simulations[kind];
    const blocks = {
      xrf: () => h("div", { class: "px-bars" }, ...[["Cu", 0.9], ["Ca", 0.7], ["Si", 0.55], ["Fe", 0.25]].map(([label, v]) =>
        h("span", {}, h("i", { style: `--v:${v}` }), label))),
      raman: () => h("div", { class: "px-peaks" }, ...[0.2, 0.15, 0.9, 0.2, 0.15, 0.55, 0.2, 0.7, 0.15, 0.2].map(v => h("i", { style: `--v:${v}` }))),
      microscopy: () => h("div", { class: "px-layers" }, ...["Surface deposit", "Later altered layer", "Paint: pigment grains in a binder", "Preparation", "Marble"].map(t => h("span", {}, t))),
      replication: () => h("div", { class: "px-swatches" }, ...["Egyptian blue", "Malachite", "Red ochre", "Cinnabar"].map((t, i) => h("span", { class: `px-s${i}` }, t))),
    };
    const grid = () => h("div", { class: "px-grid" }, ...Array.from({ length: 96 }, (_, i) => {
      const x = i % 12, y = Math.floor(i / 12);
      return h("i", { class: (x > 2 && x < 9 && y % 3 === 1) || (x + y) % 11 === 0 ? "px-hit" : "" });
    }));
    const state = h("p", { class: "px-simstate" }, before);
    const box = h("div", { class: `px-sim px-sim-${kind}` }, h("p", { class: "px-simtag" }, "Illustrative simulation, not measured data"), (blocks[kind] ?? grid)(), state);
    const set = on => { box.classList.toggle("px-on", on); state.textContent = on ? after : before; };
    box.append(button(h, "Switch the instrument", () => set(!box.classList.contains("px-on"))));
    return { el: box, set };
  }

  function method(services, data) {
    const { h, stepper } = services;
    const sim = simulation(h, data.method);
    const el = page(h, data, "px-method",
      sim.el,
      h("div", { class: "px-points" },
        h("article", {}, h("h4", {}, "Principle"), h("p", {}, data.principle)),
        h("article", {}, h("h4", {}, "Can show"), h("p", {}, data.can)),
        h("article", {}, h("h4", {}, "Cannot show"), h("p", {}, data.cannot)),
        h("article", {}, h("h4", {}, "Reported finding"), h("p", {}, data.finding))),
      sourceRow(h, data.src));
    return { el, ...stepper(1, { el, describe: () => simulations[data.method][1], onStep: step => sim.set(step === 1) }) };
  }

  function pigment(services, data) {
    const { h, reveal } = services;
    const el = page(h, data, "px-pigment",
      h("div", { class: "px-chips" }, ...data.pigments.map(p => h("article", {},
        h("i", { style: `background:${p.colour}` }),
        h("h4", {}, p.name), h("p", { class: "px-formula" }, p.formula)))),
      points(h, data.points),
      h("p", { class: "px-note" }, "Swatches are screen approximations. Grind, mixture, binder and ageing change a real colour."));
    return { el, ...reveal(el, data.points.length) };
  }

  function legend(services, data) {
    const { h, reveal } = services;
    const el = page(h, data, "px-legendslide",
      h("div", { class: "px-classes" }, ...Object.entries(classes).map(([key, value], i) => h("article", { "data-step": String(i + 1), class: `px-${key}` },
        h("strong", {}, value.mark), h("h4", {}, value.label), h("p", {}, value.meaning)))),
      sourceRow(h, ["london-charter"]));
    return { el, ...reveal(el, 4) };
  }

  function hero(services, data) {
    const { h } = services;
    const el = h("section", { class: "slide px px-hero" },
      window.CracktroDeck.image(data.image, { width: 1920, height: 1080 }),
      h("div", {}, h("p", { class: "px-eyebrow" }, data.eyebrow), h(data.level ?? "h2", {}, data.title),
        h("p", { class: "px-sub" }, data.sub), data.src ? sourceRow(h, data.src) : null));
    return { el };
  }

  function gallery(services, data) {
    const { h } = services;
    const el = page(h, data, "px-gallery",
      h("div", {}, ...data.ids.map(id => {
        const a = artifact(id);
        return h("figure", {}, window.CracktroDeck.image(a.variants[0].image, { width: 340, height: 510 }),
          h("figcaption", {}, h("b", {}, a.name), h("br", {}), link(h, a.record, "Real object")));
      })),
      h("p", { class: "px-note" }, "Generated form studies with evidence-led colour. They are not the surviving statues, and this walk is an invented arrangement."));
    return { el };
  }

  function sequence(services, data) {
    const { h, stepper } = services;
    const box = h("div", { class: "px-box", style: "width:1080px;height:720px" });
    const note = h("aside", { class: "px-panel", "aria-live": "polite" });
    const el = page(h, data, "px-scene", h("div", { class: "px-viewer" }, box), note);
    const show = step => {
      const stage = data.stages[step];
      const scene = window.CracktroDeck.image("acropolis-today", { width: 1080, height: 720,
        layers: [{ id: "acropolis-430", x: 0, y: 0, width: 1080, height: 720 }] });
      scene.querySelector(":scope > [data-ct-image]").style.clipPath = `inset(0 ${100 - stage.wipe}% 0 0)`;
      box.replaceChildren(scene,
        ...stage.gaps.map(([x, y, w, ht, text]) => h("div", { class: "px-gap", style: `left:${x}%;top:${y}%;width:${w}%;height:${ht}%` }, h("span", {}, `? ${text}`))));
      note.replaceChildren(h("p", { class: "px-eyebrow" }, `Stage ${step + 1} of ${data.stages.length}`), h("h3", {}, stage.head),
        h("p", {}, stage.text), h("p", {}, badge(h, stage.class)), sourceRow(h, stage.src));
    };
    return { el, ...stepper(data.stages.length - 1, { el, describe: step => data.stages[step].head, onStep: show }) };
  }

  function coverage(services, data) {
    const { h, s } = services;
    const host = s("svg", { viewBox: "0 0 1760 690", "aria-label": "Catalogued surface regions per object by evidence class" });
    const keys = Object.keys(classes);
    const rows = artifacts.map(a => ({
      id: data.labels[a.id],
      counts: keys.map(key => ({ key, n: a.regions.filter(r => r.class === key).length })),
    }));
    const el = page(h, data, "px-chart",
      h("p", { class: "px-keys" }, ...keys.map(key => badge(h, key))), host,
      h("p", { class: "px-note" }, "Counts of catalogued regions in this deck. They are not shares of any surface and not confidence scores."));
    return { el, ...window.CracktroD3.story({
      el, host, width: 1760, height: 690, states: [1, 2, 3, 4], duration: 600,
      describe: step => `Added ${classes[keys[step]].label} regions.`,
      setup(root) { root.append("g").attr("class", "rows"); },
      draw(root, shown, d3) {
        const y = d3.scaleBand().domain(rows.map(r => r.id)).range([0, 680]).padding(0.22);
        const x = d3.scaleLinear().domain([0, 6]).range([360, 1720]);
        const marks = rows.flatMap(row => {
          let at = 0;
          return row.counts.map((c, i) => {
            const mark = { id: `${row.id}-${c.key}`, row: row.id, key: c.key, n: i < shown ? c.n : 0, at };
            at += c.n;
            return mark;
          });
        });
        root.select(".rows").selectAll("text").data(rows, r => r.id).join("text")
          .attr("x", 340).attr("y", r => y(r.id) + y.bandwidth() / 2 + 8).attr("text-anchor", "end")
          .attr("fill", "#f3ede2").attr("font-size", 26).text(r => r.id);
        root.select(".rows").selectAll("rect").data(marks, m => m.id).join("rect")
          .attr("x", m => x(m.at)).attr("y", m => y(m.row)).attr("height", y.bandwidth())
          .attr("width", m => Math.max(0, x(m.n) - x(0) - (m.n ? 4 : 0))).attr("fill", m => fills[m.key]);
      },
    }) };
  }

  function matrix(services, data) {
    const { h, s } = services;
    const host = s("svg", { viewBox: "0 0 1760 660", "aria-label": "Which catalogued objects have each pigment reported" });
    const el = page(h, data, "px-chart", host, h("p", { class: "px-note" }, data.note), sourceRow(h, data.src));
    const columns = Object.keys(data.labels).filter(id => data.pigments.some(p => p.on.includes(id)));
    return { el, ...window.CracktroD3.story({
      el, host, width: 1760, height: 660, states: data.pigments.map((_, i) => i + 1), duration: 500,
      describe: step => `${data.pigments[step].name}: ${data.pigments[step].on.map(id => data.labels[id]).join(", ")}.`,
      setup(root) { root.append("g").attr("class", "grid"); },
      draw(root, shown, d3) {
        const x = d3.scaleBand().domain(columns).range([300, 1750]);
        const y = d3.scaleBand().domain(data.pigments.map(p => p.name)).range([100, 650]);
        const g = root.select(".grid");
        g.selectAll("text.col").data(columns, id => id).join("text").attr("class", "col")
          .attr("x", id => x(id) + x.bandwidth() / 2).attr("y", 60).attr("text-anchor", "middle")
          .attr("fill", "#f3ede2").attr("font-size", 24).text(id => data.labels[id]);
        g.selectAll("text.row").data(data.pigments, p => p.name).join("text").attr("class", "row")
          .attr("x", 270).attr("y", p => y(p.name) + y.bandwidth() / 2 + 8).attr("text-anchor", "end")
          .attr("fill", "#f3ede2").attr("font-size", 28).text(p => p.name);
        const cells = data.pigments.flatMap((p, i) => columns.map(id => ({
          id: `${p.name}-${id}`, x: x(id) + x.bandwidth() / 2, y: y(p.name) + y.bandwidth() / 2,
          colour: p.colour, hit: i < shown && p.on.includes(id),
        })));
        g.selectAll("circle").data(cells, c => c.id).join("circle")
          .attr("cx", c => c.x).attr("cy", c => c.y).attr("r", c => c.hit ? 26 : 4)
          .attr("fill", c => c.hit ? c.colour : "#57514a").attr("stroke", c => c.hit ? "#f3ede2" : "none").attr("stroke-width", 2);
      },
    }) };
  }

  function timeline(services, data) {
    const { h, s } = services;
    const host = s("svg", { viewBox: "0 0 1760 220", "aria-label": "Timeline of how painted sculpture was seen" });
    const detail = h("div", { class: "px-timecard", "aria-live": "polite" });
    const el = page(h, data, "px-chart", host, detail);
    return { el, ...window.CracktroD3.story({
      el, host, width: 1760, height: 220, states: data.events.map((_, i) => i), duration: 500,
      describe: step => `${data.events[step].when}: ${data.events[step].head}.`,
      onStep(i) {
        const e = data.events[i];
        detail.replaceChildren(h("h3", {}, `${e.when} · ${e.head}`), h("p", {}, e.text), sourceRow(h, e.src));
      },
      setup(root) {
        root.append("path").attr("d", "M40 110H1720").attr("stroke", "#8d857a").attr("stroke-width", 3);
        root.append("g").attr("class", "events");
      },
      draw(root, current, d3) {
        const x = d3.scalePoint().domain(data.events.map(e => e.when)).range([140, 1620]);
        const g = root.select(".events");
        g.selectAll("circle").data(data.events, e => e.when).join("circle")
          .attr("cx", e => x(e.when)).attr("cy", 110).attr("r", (_, i) => i === current ? 26 : 13)
          .attr("fill", (_, i) => i <= current ? "#d9a441" : "#57514a");
        g.selectAll("text").data(data.events, e => e.when).join("text")
          .attr("x", e => x(e.when)).attr("y", 190).attr("text-anchor", "middle")
          .attr("fill", "#f3ede2").attr("font-size", 28).text(e => e.when);
      },
    }) };
  }

  const views = { hero, compare, dossier, feature, scene, method, pigment, legend, gallery, sequence, coverage, matrix, timeline };

  const css = `
    .px { --gold:#d9a441; --panel:#1d1a17; --line:#4a433b; --muted:#c3b9a9;
      display:block; width:1920px; height:1080px; padding:0; color:#f3ede2; background:#12100e;
      font:400 23px/1.4 var(--sans); text-align:left; }
    .px h1, .px h2, .px h3, .px h4, .px p, .px ul, .px dl, .px dd, .px figure { margin:0; }
    .px h1, .px h2 { font:600 50px/1.1 Georgia,"Times New Roman",serif; color:#f3ede2; }
    .px h3 { font:600 32px/1.2 Georgia,serif; }
    .px h4 { font:700 23px/1.3 var(--sans); color:var(--gold); }
    .px a { color:#9cc2ff; margin-right:16px; text-underline-offset:4px; }
    .px button { font:600 19px/1.2 var(--sans); color:#f3ede2; background:var(--panel); border:2px solid var(--line);
      border-radius:8px; padding:8px 14px; cursor:pointer; }
    .px button[aria-pressed="true"] { border-color:var(--gold); background:#362c18; }
    .px button:focus-visible, .px input:focus-visible, .px a:focus-visible { outline:3px solid #fff; outline-offset:2px; }
    .px-head { position:absolute; left:70px; top:34px; right:70px; }
    .px-eyebrow { font:700 18px/1.3 var(--mono); letter-spacing:.14em; text-transform:uppercase; color:var(--gold); }
    .px-sub { color:var(--muted); font-size:24px; }
    .px-note { color:var(--muted); font-size:19px; }
    .px-sources b { color:var(--muted); margin-right:8px; }
    .px-observed { --c:#5cc98a; } .px-supported { --c:#6fa8ff; } .px-plausible { --c:#e5b454; } .px-unknown { --c:#c9c0b2; }
    .px-class { display:inline-block; font:700 17px/1.4 var(--mono); margin-right:12px; color:var(--c); }

    .px-viewer { position:absolute; left:70px; top:180px; }
    .px-portrait .px-viewer { width:440px; z-index:2; }
    .px-portrait .px-viewer:has(.px-side) { width:880px; }
    .px-portrait .px-viewer:has(.px-side) + .px-three { visibility:hidden; }
    .px-stage.px-side { display:flex; gap:20px; }
    .px-stage figcaption { color:var(--muted); font-size:18px; padding-top:8px; }
    .px-box { position:relative; overflow:hidden; border-radius:6px; }
    .px-divider { position:absolute; top:0; bottom:0; width:3px; margin-left:-1px; background:#fff; box-shadow:0 0 8px #000; pointer-events:none; }
    .px-stage input[type=range] { display:block; width:100%; margin:8px 0 2px; accent-color:var(--gold); }
    .px-legend { display:flex; justify-content:space-between; gap:16px; font-size:17px; line-height:1.3; color:var(--muted); }
    .px-legend span + span { text-align:right; }
    .px-controls { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
    .px-controls button { font-size:17px; padding:6px 10px; }
    .px button.px-marker { position:absolute; z-index:5; width:40px; height:40px; margin:-20px 0 0 -20px; padding:0; border-radius:50%;
      color:var(--c); border:3px solid var(--c); background:#12100ecc; font-size:20px; }
    .px button.px-marker.px-unknown { border-style:dashed; }
    .px button.px-marker.px-on { width:56px; height:56px; margin:-28px 0 0 -28px; box-shadow:0 0 0 4px #fff; }

    .px-panel { position:absolute; top:180px; right:70px; width:680px; }
    .px-regions { display:grid; gap:6px; margin:12px 0; }
    .px .px-regions button { display:flex; justify-content:space-between; align-items:center; gap:12px; text-align:left; }
    .px .px-regions button .px-class { margin:0; }
    .px-detail { background:var(--panel); border-radius:10px; padding:16px 20px; font-size:21px; }
    .px-detail dt { font:700 16px/1.4 var(--mono); text-transform:uppercase; color:var(--gold); }
    .px .px-detail dd { margin-bottom:8px; }
    .px-scene .px-panel { width:620px; }

    .px-three { position:absolute; display:grid; gap:12px; align-content:start; }
    .px-three article { background:var(--panel); border-radius:10px; padding:12px 16px; }
    .px-portrait .px-three { left:550px; top:180px; width:560px; }
    .px-landscape .px-three { left:70px; top:884px; width:1100px; grid-template-columns:1fr 1.2fr 1fr; font-size:18px; line-height:1.3; }
    .px-landscape .px-three h4 { font-size:18px; }
    .px-landscape .px-three article { padding:6px 12px; }

    .px-context { position:absolute; left:70px; top:170px; width:1780px; display:grid; gap:4px; font-size:22px; }
    .px-table { position:absolute; left:70px; top:300px; width:1210px; border-collapse:collapse; font-size:19px; line-height:1.35; }
    .px-table th, .px-table td { border-top:1px solid var(--line); padding:9px 14px 9px 0; text-align:left; vertical-align:top; }
    .px-table thead th { color:var(--gold); }
    .px-table tbody th { width:250px; }
    .px-table td:last-child { width:250px; }
    .px-table td a { display:block; }
    .px-cards { position:absolute; right:70px; top:300px; width:530px; display:grid; gap:10px; font-size:19px; }
    .px-cards article { background:var(--panel); border-radius:10px; padding:12px 18px; }
    .px .px-cards ul { padding-left:20px; }

    .px-figure { position:absolute; left:70px; top:200px; }
    .px-figure figcaption { width:900px; padding-top:10px; color:var(--muted); font-size:19px; }
    .px-points { display:grid; gap:14px; align-content:start; }
    .px-points article { background:var(--panel); border-radius:12px; padding:18px 24px; border-left:5px solid var(--gold); }
    .px .px-points p + p { margin-top:8px; font-size:19px; }
    .px-feature .px-points { position:absolute; left:1020px; right:70px; top:200px; }
    .px-feature.px-wide .px-points { left:70px; grid-template-columns:repeat(3,1fr); top:260px; font-size:28px; }

    .px-method .px-points { position:absolute; left:860px; right:70px; top:180px; }
    .px-method .px-points article { padding:12px 22px; }
    .px-method > .px-sources { position:absolute; left:860px; top:920px; right:70px; font-size:19px; }
    .px-sim { position:absolute; left:70px; top:190px; width:740px; height:760px; background:var(--panel); border-radius:14px; }
    .px-simtag { position:absolute; left:24px; top:22px; color:var(--gold); font:700 18px var(--mono); }
    .px-simstate { position:absolute; left:24px; bottom:90px; font-size:28px; }
    .px .px-sim > button { position:absolute; left:24px; bottom:24px; }
    .px-sim > div { position:absolute; left:24px; right:24px; top:70px; height:520px; }
    .px-grid { display:grid; grid-template-columns:repeat(12,1fr); grid-auto-rows:1fr; gap:4px; }
    .px-grid i { background:#8f8576; transition:background .6s; }
    .px-sim-vil.px-on .px-grid i { background:#111; } .px-sim-vil.px-on .px-grid i.px-hit { background:#fff; }
    .px-sim-uv.px-on .px-grid i { background:#3b2a78; } .px-sim-uv.px-on .px-grid i.px-hit { background:#c9b6ff; }
    .px-bars { display:flex; align-items:flex-end; justify-content:space-around; }
    .px-bars span { display:flex; flex-direction:column; justify-content:flex-end; align-items:center; height:100%; font-size:30px; }
    .px-bars i { display:block; width:90px; height:4px; background:var(--gold); transition:height .6s; }
    .px-sim.px-on .px-bars i { height:calc(var(--v) * 460px); }
    .px-peaks { display:flex; align-items:flex-end; gap:30px; }
    .px-peaks i { flex:1; height:4px; background:#e5725c; transition:height .6s; }
    .px-sim.px-on .px-peaks i { height:calc(var(--v) * 100%); }
    .px-layers { display:flex; flex-direction:column; gap:3px; }
    .px-layers span { flex:1; display:grid; place-content:center; background:#8f8576; color:transparent; font-size:24px; transition:background .5s; }
    .px-sim.px-on .px-layers span { color:#fff; background:#4b443c; }
    .px-sim.px-on .px-layers span:nth-child(2) { background:#3c5b45; }
    .px-sim.px-on .px-layers span:nth-child(3) { background:#254f9e; }
    .px-sim.px-on .px-layers span:nth-child(5) { background:#d8d0c2; color:#1a1714; }
    .px-swatches { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
    .px-swatches span { display:grid; place-content:end center; padding:16px; background:#d8d0c2; color:#1a1714; font-size:24px; transition:background .7s,color .7s; }
    .px-sim.px-on .px-swatches span { color:#fff; }
    .px-sim.px-on .px-s0 { background:#2a52a8; } .px-sim.px-on .px-s1 { background:#2f7d55; }
    .px-sim.px-on .px-s2 { background:#8e3b28; } .px-sim.px-on .px-s3 { background:#b8352a; }

    .px-chips { position:absolute; left:70px; top:200px; width:640px; display:grid; gap:18px; }
    .px-chips article { display:grid; grid-template-columns:150px 1fr; column-gap:24px; align-items:center; }
    .px-chips i { grid-row:span 2; width:150px; height:150px; border-radius:50%; border:3px solid var(--line); }
    .px-chips h4 { font-size:34px; align-self:end; }
    .px-formula { font:400 24px var(--mono); color:var(--muted); align-self:start; }
    .px-pigment .px-points { position:absolute; left:780px; right:70px; top:200px; font-size:25px; }
    .px-pigment > .px-note { position:absolute; left:70px; top:900px; }

    .px-classes { position:absolute; left:70px; right:70px; top:240px; display:grid; grid-template-columns:repeat(4,1fr); gap:22px; }
    .px-classes article { min-height:460px; background:var(--panel); border-radius:14px; border:4px solid var(--c); padding:30px; font-size:28px; box-sizing:border-box; }
    .px-classes article.px-unknown { border-style:dashed; }
    .px-classes strong { display:block; font-size:110px; line-height:1.4; color:var(--c); }
    .px-classes h4 { font-size:32px; margin-bottom:14px; color:var(--c); }
    .px-legendslide > .px-sources { position:absolute; left:70px; top:880px; }

    .px-hero > [data-ct-image] { position:absolute !important; left:0; top:0; }
    .px-hero > div:last-child { position:absolute; left:90px; bottom:100px; max-width:900px; display:grid; gap:18px; padding:32px 40px; background:#12100ee6; border-radius:14px; }
    .px-hero h1, .px-hero h2 { font-size:76px; }
    .px-hero .px-sub { font-size:30px; color:#f3ede2; }

    .px-gallery > div { position:absolute; left:70px; right:70px; top:210px; display:flex; justify-content:space-between; }
    .px-gallery figcaption { width:340px; padding-top:10px; font-size:19px; }
    .px-gallery > .px-note { position:absolute; left:70px; top:890px; }

    .px-gap { position:absolute; border:3px dashed #f3ede2; border-radius:10px; z-index:3; box-sizing:border-box; }
    .px-gap span { position:absolute; left:0; top:0; padding:4px 10px; background:#12100ee6; font:700 17px var(--mono); white-space:nowrap; }

    .px-chart > svg { position:absolute; left:80px; width:1760px; top:230px; height:auto; }
    .px-chart > .px-keys { position:absolute; left:80px; top:180px; }
    .px-chart > .px-note { position:absolute; left:80px; top:930px; }
    .px-chart > .px-sources { position:absolute; left:80px; top:970px; font-size:19px; }
    .px-timecard { position:absolute; left:80px; top:540px; width:1500px; display:grid; gap:18px; font-size:30px; }

    .motion-off .px * { transition:none !important; }
  `;

  const theme = accent => ({
    base: [18, 16, 14], pal: ["#2a2119", "#1d1a17", "#14233f", "#3a1d17"], grid: [217, 164, 65, 0.025, 0.06],
    accent: [accent, "#d9a441", "#f3ede2", "#8a6a2a"], cell: 48, ang: 0, prog: [0],
  });

  window.CracktroDeck.create({
    scheme: "dark",
    width: 1920,
    height: 1080,
    css,
    themes: {
      title: theme("#d9a441"), white: theme("#e8e2d6"), detective: theme("#8f7ae0"), palette: theme("#4a78d6"),
      sculpture: theme("#c8503a"), parthenon: theme("#d9a441"), athens: theme("#6aa58a"), finale: theme("#d9a441"),
    },
    last: "finale",
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
    kit: () => ({
      render: (services, data) => ({ group: data.group, notes: data.notes, ...views[data.view](services, data) }),
    }),
  });
})();
