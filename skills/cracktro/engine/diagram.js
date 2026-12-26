// Player for authoring-time diagram/index.mjs scenes. The slide graph owns all time.
(function (root) {
  "use strict";
  const css = `
  .cr-diagram {
    --paper:var(--diagram-paper,#101923); --ink:var(--diagram-ink,#edf4fb); --muted:#b5c4d5;
    --blue:var(--diagram-accent,var(--ac,#78c8ff)); --green:#62e0ba; --gold:#ffcc76; --purple:#c6a6ff; --red:#ff9699;
    background:var(--paper); color:var(--ink); font-family:var(--sans,system-ui,sans-serif); width:100%; height:100%; display:block;
  }
  body.light .cr-diagram:not(.dark),.cr-diagram.light {
    --paper:var(--diagram-paper,#f7f9fc); --ink:var(--diagram-ink,#142436); --muted:#465972;
    --blue:var(--diagram-accent,#0759ae); --green:#006f55; --gold:#914900; --purple:#6940ad; --red:#af283a;
  }
  .cr-diagram [data-kind] { --tone:var(--blue) }
  .cr-diagram :is([data-role=agent],[data-role=transformation],[data-role=terminal],[data-role=consumer],[data-role=milestone],[data-primary=true]) { --tone:var(--green) }
  .cr-diagram :is([data-role=database],[data-role=cache],[data-role=store],[data-role=queue],[data-role=tool],[data-type=async]) { --tone:var(--purple) }
  .cr-diagram :is([data-role=decision],[data-role=gateway],[data-role=approval],[data-role=securityBoundary],[data-type=retry]) { --tone:var(--gold) }
  .cr-diagram :is([data-type=failure],[data-type=cancellation],[data-critical=true]) { --tone:var(--red) }
  .cr-diagram text { dominant-baseline:central; fill:var(--ink); font-weight:640 }
  .cr-diagram :is(.caption,.sub,.ordinal) { fill:var(--muted); font-family:var(--mono,ui-monospace,monospace); font-weight:500 }
  .cr-diagram :is(.caption,.edge-label,.ordinal,[data-kind=event] text) { paint-order:stroke; stroke:var(--paper); stroke-width:10; stroke-linejoin:round }
  .cr-diagram .plate { stroke:var(--tone); stroke-width:2.5; fill:color-mix(in srgb,var(--tone) 10%,var(--paper)) }
  .cr-diagram .frame,.cr-diagram .band { fill:var(--tone); fill-opacity:.038; stroke:var(--tone); stroke-opacity:.58; stroke-width:1.8 }
  .cr-diagram [data-role=securityBoundary] .frame,.cr-diagram .life { stroke-dasharray:8 8 }
  .cr-diagram :is(.wire,.head,.nest,.life,.rule,.critical,.cursor) { fill:none; stroke:var(--tone); stroke-width:3; stroke-linejoin:round; stroke-linecap:round }
  .cr-diagram .wire { stroke:var(--muted) }
  .cr-diagram :is([data-type=failure],[data-primary=true],[data-type=retry]) .wire { stroke:var(--tone); stroke-width:4 }
  .cr-diagram :is([data-type=response],[data-type=return],[data-type=retry]) .wire { stroke-dasharray:10 8 }
  .cr-diagram :is([data-type=async],[data-type=dependency]) .wire { stroke-dasharray:2 8 }
  .cr-diagram :is(.life,.rule,.nest) { stroke:var(--muted); stroke-width:2; opacity:.46 }
  .cr-diagram .rule { opacity:.22; stroke-width:1.5 }
  .cr-diagram :is(.bar,.point,.active-bar) { fill:var(--tone); stroke:var(--tone) }
  .cr-diagram [data-timing=inferred] .bar { stroke-dasharray:6 5; fill-opacity:.4; stroke-width:2 }
  .cr-diagram .cursor { stroke:var(--gold) }
  .cr-diagram .hot :is(.wire,.head,.plate) { stroke:var(--tone); stroke-width:5 }
  .cr-diagram .hot text { fill:var(--tone) }
  .cr-diagram .hot :is(.label,.edge-label) { text-decoration:underline; text-underline-offset:5px }
  .cr-diagram .beam { pointer-events:none; fill:none; stroke:var(--gold); stroke-linecap:round }
  .cr-diagram .relaying .plate {
    filter:drop-shadow(0 0 10px color-mix(in srgb,var(--gold) var(--pulse),transparent));
    stroke:color-mix(in srgb,var(--gold) var(--pulse),var(--tone));
    fill:color-mix(in srgb,var(--gold) calc(var(--pulse) * .26),var(--paper));
  }
  .cr-diagram :is([role=button],a) { cursor:pointer; pointer-events:auto }
  .cr-diagram :is([role=button],a) :is(.label,.edge-label) { text-decoration:underline dotted; text-underline-offset:6px }
  .cr-diagram :is([role=button],a):is(:hover,:focus-visible) :is(.wire,.head,.plate) { stroke:var(--gold); stroke-width:5 }
  .cr-diagram :is([role=button],a):focus-visible,.cr-diagram [data-ref].sel { outline:4px solid var(--gold); outline-offset:5px }
  `;
  const allowed = new Set(["class", "x", "y", "width", "height", "rx", "cx", "cy", "r", "points", "d", "font-size", "text-anchor"]);
  const players = new WeakMap();
  const clamp = n => Math.min(1, Math.max(0, n));
  function read(values, key) {
    const value = values[key];
    if (!Number.isFinite(value)) throw new Error(`Missing diagram signal: ${key}`);
    return value;
  }
  function layoutAt(mark, elements, t) {
    const mix = (a, b) => a + (b - a) * t;
    mark.parts.forEach(([tag, a], i) => {
      const el = elements[i], b = mark.alternate[i];
      if (tag === "icon") {
        const k = mix(a.size, b.size) / a.size;
        el.setAttribute("transform", `translate(${mix(a.x, b.x)} ${mix(a.y, b.y)}) scale(${k}) translate(${-a.x} ${-a.y}) ${elements[i].dataset.origin}`);
      } else if (tag === "path" || tag === "polygon") {
        const path = tag === "path", field = path ? "d" : "points";
        if (t === 0 || t === 1) el.setAttribute(field, t ? b[field] : a[field]);
        else {
          const [start, end] = b.samples;
          const pairs = start.map(([x, y], j) => `${mix(x, end[j][0])},${mix(y, end[j][1])}`);
          el.setAttribute(field, path ? `M${pairs.join("L")}` : pairs.join(" "));
        }
      } else for (const key of Object.keys(a)) {
        if (typeof a[key] === "number") el.setAttribute(key, String(mix(a[key], b[key])));
      }
    });
  }
  function part([tag, attrs, value]) {
    if (tag === "icon") {
      const { aw, icons, s } = root.CracktroDeck;
      const { name, x, y, size, state, mode } = attrs;
      if (!name.includes(".") && !state && !mode) return aw.icon(name, x, y, size, "var(--tone)");
      if (!icons) throw new Error(`CracktroDiagram: missing icon "${name}". Include its icon pack and re-run scaffold.`);
      return s("g", { transform: `translate(${x - size / 2} ${y - size / 2})`, "aria-hidden": true },
        icons.svg(name, { size, state, mode, color: "var(--tone)", label: "" }));
    }
    if (!["text", "path", "rect", "circle", "polygon"].includes(tag) || Object.keys(attrs).some(k => !allowed.has(k)))
      throw new Error("CracktroDiagram: invalid drawing primitive");
    return root.CracktroDeck.s(tag, attrs, value);
  }

  // A normalized dash follows the live route, even while the graph changes its geometry.
  function beamFor(wire) {
    const { s } = root.CracktroDeck;
    const beam = s("g", { class: "beam", "aria-hidden": true });
    for (const [length, width, opacity, stroke = "var(--gold)"] of [[21, 20, .2], [14, 9, .85], [0, 15, 1], [0, 8, 1, "var(--paper)"]]) {
      beam.append(s("path", { d: wire.getAttribute("d"), pathLength: 100, "stroke-width": width, opacity,
        "stroke-dasharray": `${length} 200`, stroke }));
    }
    wire.after(beam);
    return beam;
  }

  function legAt(pose, ids, id, p) {
    let i = ids?.indexOf(id) ?? -1;
    if (i < 0) return;
    if (!pose.fractions) return p;
    // A retry path can traverse the same edge again after a cycle.
    for (let next = ids.indexOf(id, i + 1); next >= 0 && pose.fractions[next] <= p; next = ids.indexOf(id, i + 1)) i = next;
    const a = pose.fractions[i], b = pose.fractions[i + 1];
    return b > a ? (p - a) / (b - a) : p < a ? -1 : 1;
  }

  /** @param {Parameters<typeof CracktroDiagram.create>[1]} [options] */
  function create(input, options = {}) {
    const { skin, decorate, onStep } = options;
    const { s, aw } = root.CracktroDeck;
    const scenes = Array.isArray(input) ? input : [input];
    if (!scenes.length || scenes.some(x => x?.format !== "cracktro-technical" || x.version !== 1))
      throw new Error("CracktroDiagram: compile a version 1 scene first");
    const tour = scenes.flatMap(scene => scene.poses.map(pose => ({ scene, pose, page: scene.pages[pose.page] })));
    if (tour.length > 4097) throw new Error("CracktroDiagram: split tours above 4096 steps");
    const beamIds = new Set(tour.flatMap(({ pose }) => pose.beam ?? []));
    const el = s("svg", { class: `cr-diagram ${skin ?? ""}`, role: "group" }, s("style", {}, css));
    const count = tour.length - 1;
    const progress = scenes[0].bind?.progress;
    if (scenes.some(scene => scene.bind?.progress !== progress)) throw new Error("Use one progress binding across a diagram tour");
    const orders = new Map(scenes.map(scene => [scene, new Map(scene.order.map((id, i) => [id, i]))]));
    const labels = new Map(scenes.map(scene => [scene, new Map(scene.pages.flatMap(page =>
      page.marks.filter(m => m.label).map(m => [m.id, m.label])))]));
    function endpoints(scene, { from, to }) {
      const names = labels.get(scene);
      return `${names.get(from) ?? from} to ${names.get(to) ?? to}`;
    }
    const cache = new Map();
    function build({ scene, page }) {
      const group = s("g");
      const marks = page.marks.map(m => {
        const relation = m.from && `${m.type ?? m.kind} from ${endpoints(scene, m)}`;
        const name = m.label ?? relation ?? m.id;
        const title = [name, m.sublabel, m.role, m.state, m.label && relation,
          m.time, m.note, m.critical && "critical path", m.description].filter(Boolean).join(". ");
        const ev = typeof m.evidence === "string" ? scene.evidence[m.evidence] : m.evidence;
        const tip = !ev && !m.url && m.description && !m.timing ? { title: name, text: m.description } : undefined;
        const trigger = aw.tooltipAttrs(tip, ev);
        if (trigger) trigger["aria-label"] = `${title}${/[.!?]$/.test(title) ? "" : "."} ${trigger["aria-label"]}`;
        const elements = m.parts.map(part);
        if (m.alternate) m.parts.forEach(([tag], i) => {
          if (tag === "icon") elements[i].dataset.origin = elements[i].getAttribute("transform");
        });
        const g = s("g", { "data-kind": m.kind, ...(m.id ? { "data-id": m.id } : {}),
          ...(m.url ? {} : title && m.kind !== "lifeline" ? { role: "img", "aria-label": title } : { "aria-hidden": true }),
          "data-role": m.role ?? "", "data-type": m.type ?? "", "data-primary": !!m.primary, "data-critical": !!m.critical,
          "data-timing": m.timing ?? "", ...trigger });
        let link;
        if (m.url != null) {
          const url = new URL(m.url);
          if (url.protocol !== "https:" || url.username || url.password || ev)
            throw new Error(`CracktroDiagram: invalid link on ${m.id}`);
          link = s("a", { href: url.href, target: "_blank", rel: "noopener noreferrer",
            "aria-label": `${title}. ${url.host} (opens in a new tab)` });
          g.append(link);
        }
        const wire = elements.find(el => el.matches(".wire"));
        const hit = wire && (link || trigger) && s("path", { d: wire.getAttribute("d"), fill: "none",
          stroke: "transparent", "stroke-width": 24, "pointer-events": "stroke", "aria-hidden": true });
        const content = link ?? g;
        if (title) content.append(s("title", {}, link ? `${title} — ${m.url}` : title));
        if (hit) content.append(hit);
        content.append(...elements);
        const beam = wire && (m.bind?.beam || beamIds.has(m.id)) && beamFor(wire);
        decorate?.(g, m);
        group.append(g);
        return { m, g, elements, wire, hit, beam, action: link ?? (trigger && g), visibility: 1,
          head: g.querySelector(".head"), bar: g.querySelector(".bar") };
      });
      const cursor = page.axis && s("path", { class: "cursor", "aria-hidden": true, d: `M0,${page.axis.top}V${page.axis.bottom}` });
      if (cursor) group.prepend(cursor);
      const byId = new Map(marks.map(mark => [mark.m.id, mark]));
      return { group, marks, byId, cursor, beams: marks.filter(x => x.beam) };
    }
    const view = item => {
      if (!cache.has(item.page)) cache.set(item.page, build(item));
      return cache.get(item.page);
    };
    let done = 0, current, cancelled = false, fraction = 1, applied, followedTime, presenter = false;
    function cursorAt(value) {
      const { page } = tour[done], axis = page.axis;
      if (!axis) return;
      const cursor = view(tour[done]).cursor;
      const show = Number.isFinite(value) && value >= axis.start && value <= axis.end;
      cursor.style.display = show ? "" : "none";
      if (show) cursor.setAttribute("transform", `translate(${axis.left + (value - axis.start) / (axis.end - axis.start) * (axis.right - axis.left)} 0)`);
    }
    function refreshCursor() {
      const { scene, page, pose } = tour[done];
      const start = tour[done - 1]?.pose.cursor ?? page.axis?.start;
      const time = pose.cursor == null ? null : start + (pose.cursor - start) * fraction;
      cursorAt(scene.bind?.cursor && applied ? read(applied, scene.bind.cursor) : followedTime ?? time);
    }
    function seek(index, progress = 1, values) {
      if (!Number.isInteger(index) || !tour[index] || !Number.isFinite(progress)) throw new RangeError("Invalid diagram seek");
      done = index;
      const item = tour[index], { page, scene, pose } = item;
      const reduced = root.CracktroDeck.reducedMotion();
      const prev = tour[index - 1] ?? item, p = reduced ? 1 : clamp(progress);
      fraction = p;
      applied = values;
      const { group, marks, byId, beams } = view(item);
      const order = orders.get(scene), priorOrder = orders.get(prev.scene);
      const amount = (key, fallback) => key && values ? clamp(read(values, key)) : fallback;
      const layout = amount(scene.bind?.layout, 0);
      const transition = prev.page !== page;
      const full = [0, 0, page.frame.w, page.frame.h];
      const from = !transition && prev.pose.camera || full, to = pose.camera ?? full;
      const framing = pose.beam ? clamp(p * 1.8) : p;
      if (current !== item || from !== full || to !== full)
        el.setAttribute("viewBox", to.map((v, i) => framing === 1 ? v : from[i] + (v - from[i]) * framing).join(" "));
      if (current !== item) {
        if (current?.page !== page) {
          if (current) view(current).group.remove();
          el.append(group);
        }
        el.setAttribute("aria-label", [scene.title, scene.description, pose.label].filter(Boolean).join(". "));
        current = item;
        onStep?.(scene, pose, index);
      }
      const hidden = id => pose.hidden.includes(id) || order.get(id) > pose.limit;
      const opacity = new Map();
      for (const { m } of marks) if (m.bind?.opacity) opacity.set(m.id, amount(m.bind.opacity, 1));
      const pulses = new Map();
      const pulse = (id, strength) => pulses.set(id, Math.max(pulses.get(id) ?? 0, strength));
      for (const { m, beam } of beams) {
        const t = amount(m.bind?.beam, legAt(pose, pose.beam, m.id, p) ?? -1);
        const progress = pose.fractions && !(m.bind?.beam && values) ? p : t;
        const active = !reduced && !cancelled && progress > 0 && t >= 0 && t < 1 && !hidden(m.id) && !hidden(m.from) && !hidden(m.to) &&
          (opacity.get(m.id) ?? 1) > 0 && (opacity.get(m.from) ?? 1) > 0 && (opacity.get(m.to) ?? 1) > 0;
        beam.style.display = active ? "" : "none";
        if (!active) continue;
        const fade = Math.min(1, progress * 10, (1 - progress) * 10);
        pulse(m.from, fade * clamp(1.5 - t * 4));
        pulse(m.to, fade * clamp(1.5 - (1 - t) * 4));
        beam.style.opacity = String(fade);
        for (const part of beam.children)
          part.setAttribute("stroke-dashoffset", String(parseFloat(part.getAttribute("stroke-dasharray")) - 100 * t));
      }
      for (const mark of marks) {
        const { m, g, elements, wire, hit, beam, head, bar } = mark;
        if (m.alternate) {
          layoutAt(m, elements, layout);
          if (hit) hit.setAttribute("d", wire.getAttribute("d"));
          if (beam) for (const part of beam.children) part.setAttribute("d", wire.getAttribute("d"));
        }
        if (beams.length && m.kind === "card") {
          const strength = pulses.get(m.id) ?? 0;
          g.classList.toggle("relaying", strength > 0);
          if (strength) g.style.setProperty("--pulse", `${strength * 100}%`);
          else g.style.removeProperty("--pulse");
        }
        const id = m.kind === "dependency" ? m.to : m.id;
        const hide = hidden(id) || hidden(m.from) || hidden(m.participant) ||
          (m.kind !== "activation" && m.kind !== "region" && hidden(m.to));
        const dim = pose.dim.includes(id) || (pose.focus.length && id && !pose.focus.includes(id));
        const trace = amount(m.bind?.trace, clamp(legAt(pose, pose.trace, id, p) ?? 1));
        const alpha = Math.min(opacity.get(m.id) ?? 1,
          opacity.get(m.from) ?? 1, opacity.get(m.to) ?? 1, opacity.get(m.participant) ?? 1);
        const emphasis = amount(m.bind?.emphasis, pose.hot.includes(id) || pose.focus.includes(id) ? 1 : 0);
        g.classList.toggle("hot", emphasis >= .5);
        if (m.bind?.emphasis) for (const el of elements) {
          if (el.matches(".plate,.wire,.head,.bar,.point,.frame")) el.style.strokeWidth = String(2 + 4 * emphasis);
        }
        const entering = prev.pose.hidden.includes(id) || priorOrder.get(id) > prev.pose.limit;
        const before = transition && !entering && m.box && prev.page.marks.find(x => x.id === m.id && x.box)?.box;
        mark.visibility = hide ? 0 : alpha * (dim ? .23 : 1) * (entering || transition && !before ? framing : 1);
        g.removeAttribute("transform");
        if (before && p < 1) {
          const dx = (before.x + before.w / 2) * page.frame.w / prev.page.frame.w - m.box.x - m.box.w / 2;
          const dy = (before.y + before.h / 2) * page.frame.h / prev.page.frame.h - m.box.y - m.box.h / 2;
          g.setAttribute("transform", `translate(${dx * (1 - p)} ${dy * (1 - p)})`);
        }
        if (wire) {
          if (trace < 1) wire.setAttribute("pathLength", "100");
          else wire.removeAttribute("pathLength");
          wire.style.strokeDasharray = trace < 1 ? `${100 * trace} 101` : "";
          wire.style.visibility = trace === 0 ? "hidden" : "";
          if (hit) hit.style.display = trace === 0 ? "none" : "";
          if (head) head.style.opacity = String(clamp((trace - .9) * 10));
        }
        if (bar) bar.setAttribute("width", String(m.parts.find(([, a]) => a.class === "bar")[1].width * trace));
      }
      // Resolve annotations after their targets, including endpoint visibility and reveal fades.
      for (const { m, g, action, visibility } of marks) {
        const alpha = m.target ? Math.min(visibility, byId.get(m.target).visibility) : visibility;
        if (action && !alpha && action === document.activeElement) action.blur();
        g.style.display = alpha === 0 ? "none" : "";
        g.style.opacity = String(alpha);
      }
      refreshCursor();
    }
    function sample(frame, followSteps = false) {
      if (cancelled) return;
      if (progress) {
        const position = clamp(read(frame.values, progress)) * count;
        seek(Math.ceil(position), position % 1 || 1, frame.values);
      } else {
        // A presenter-owned player may already have advanced past an in-flight worker frame.
        const step = Math.min(count, frame.domains.step);
        if (followSteps || !presenter || step === done)
          seek(step, frame.domains.direction < 0 ? 1 : frame.values[`--reveal-${step}`] ?? 1, frame.values);
      }
    }
    const stepMs = beamIds.size ? 1400 : 420;
    /** @type {CracktroDeck.SlideGraph | undefined} */
    const graph = count ? {
      operators: { diagram: { op: "StepRise", params: { count } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: stepMs, value: 1 }],
      } }, stepMs, stillMs: 0, diagram: { host: el },
    } : undefined;
    const cancel = () => { cancelled = true; seek(done, 1, applied); };
    function present(index, progress = 1) {
      presenter = true;
      seek(index, progress);
    }
    /** @type {CracktroDiagram.Player["hooks"]} */
    const hooks = {
      graph, steps: () => [done, count], stepNav: tour.some(item => item.pose.stop != null),
      describe() {
        const { pose, page, scene } = tour[done];
        const message = page.marks.find(m => m.kind === "message" && (pose.trace.includes(m.id) || pose.beam?.includes(m.id)));
        return pose.label ?? (message ? `${endpoints(scene, message)}: ${message.label}` : scene.description ?? scene.title);
      },
      enter(direction) { cancelled = false; present(direction < 0 ? count : 0); },
      onNext() { if (done >= count) return false; present(done + 1, 0); return true; },
      onPrev() { if (!done) return false; present(done - 1); return true; },
      leave: cancel, still() { seek(progress ? done : count, 1, applied); },
    };
    function exportSvg() {
      const at = fraction;
      if (at !== 1) seek(done, 1, applied);
      const copy = /** @type {SVGSVGElement} */ (el.cloneNode(true));
      const sources = [...copy.querySelectorAll("[data-icon-source]")].map(node => node.getAttribute("data-icon-source"));
      if (sources.length) copy.append(s("metadata", { textContent: root.CracktroDeck.icons.notices(sources) }));
      if (at !== 1) seek(done, at, applied);
      for (const beam of copy.querySelectorAll(".beam")) beam.remove();
      for (const node of copy.querySelectorAll("g.relaying")) {
        node.classList.remove("relaying");
        if (node instanceof SVGElement) node.style.removeProperty("--pulse");
      }
      const { w, h } = tour[done].page.frame;
      copy.setAttribute("width", w);
      copy.setAttribute("height", h);
      const style = getComputedStyle(el);
      for (const name of ["paper", "ink", "muted", "blue", "green", "gold", "purple", "red", "sans", "mono"])
        copy.style.setProperty(`--${name}`, style.getPropertyValue(`--${name}`));
      for (const g of copy.querySelectorAll("[data-aw-tooltip],[data-ref]")) {
        for (const attr of ["data-aw-tooltip", "data-ref", "aria-haspopup", "tabindex"]) g.removeAttribute(attr);
        g.setAttribute("role", "img");
      }
      for (const link of copy.querySelectorAll("a[href]")) {
        const g = link.parentElement;
        g.setAttribute("role", "img");
        g.setAttribute("aria-label", link.getAttribute("aria-label"));
        link.replaceWith(...link.childNodes);
      }
      return new XMLSerializer().serializeToString(copy);
    }
    seek(0);
    function follow(explorer) {
      const sync = ({ t }) => {
        followedTime = t;
        if (!cancelled) refreshCursor();
      };
      sync(explorer.state);
      const stop = explorer.on("frame", sync);
      return () => { stop(); followedTime = undefined; };
    }
    const player = { el, hooks, seek, sample, cancel, cursorAt, exportSvg, follow };
    players.set(el, player);
    return player;
  }

  // The graph owns scheduling, capture, cancellation and worker transport. DOM never enters the worker.
  function mount(host, { scene, skin }) {
    const player = scene ? create(scene, { skin }) : players.get(host);
    if (!player) throw new Error("CracktroDiagram: supply a compiled scene or the SVG of an existing player");
    if (scene) host.append(player.el);
    let last;
    return {
      enter() {
        last = undefined;
        if (scene) {
          player.el.style.visibility = "hidden";
          player.hooks.enter(1);
        }
      },
      leave() { if (scene) player.cancel(); },
      tick(t, frame) {
        if (last === frame) return;
        last = frame;
        player.sample(frame, !!scene);
        if (scene) player.el.style.visibility = "";
      },
      remaining: () => 0,
      still() { /* capture already applied the worker's final frame */ },
    };
  }

  // Register only in the Explorer for the recording that produced this scene.
  function explorerView(id, scene) {
    const mounted = new WeakMap();
    const dispose = pane => { mounted.get(pane)?.(); mounted.delete(pane); };
    return {
      id, label: scene.title, kind: /** @type {const} */ ("view"), categories: ["events"], fields: ["events.i", "events.t"],
      representations: [scene.family], interactions: ["select", "replay"], zoom: { run: "Authored time domain" },
      missing: "Only recorded events in the compiled selection", lifecycle: "Unsubscribe on pane change",
      describe: () => scene.description ?? scene.title, dispose,
      render(body, data, ctx) {
        const pane = body.parentElement;
        dispose(pane);
        const player = create(scene, { decorate(g, mark) {
          const src = Array.isArray(mark.source) ? mark.source[0] : mark.source;
          if (!Number.isInteger(src?.event) || mark.evidence || mark.url) return;
          g.setAttribute("data-ref", ctx.ref("event", src.event));
          g.setAttribute("role", "button");
          g.setAttribute("tabindex", "0");
        } });
        body.replaceChildren(player.el);
        if (scene.family === "sequence") {
          const messages = scene.pages.flatMap(p => p.marks.filter(m => m.kind === "message"));
          const sync = ({ t }) => player.seek(messages.filter(m => m.source.replayMs <= t).length);
          sync(ctx.state);
          mounted.set(pane, ctx.explorer.on("frame", sync));
        } else {
          player.hooks.still();
          mounted.set(pane, player.follow(ctx.explorer));
        }
      },
    };
  }
  root.CracktroDiagram = { create, explorerView, mount };
})(window);
