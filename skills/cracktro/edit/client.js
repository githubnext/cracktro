// Loaded only by the loopback --edit preview. The live map stays intact until Save reloads the deck.
(() => {
  const el = (tag, attrs = {}, text = "") => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.textContent = text;
    return node;
  };
  const button = (text, click, attrs) => {
    const node = el("button", { type: "button", ...attrs }, text);
    node.addEventListener("click", click);
    return node;
  };

  function init(deck) {
    const map = document.querySelector("dialog.cr-smp");
    if (!map || document.body.matches(".embed, .presenter")) return;
    const style = el("style");
    style.textContent = `
      .cr-smp.design .cr-smp-bar .cr-edit-open, .cr-smp.arranging > :not(.cr-edit), .cr-edit[hidden] { display: none; }
      .cr-edit { display: flex; flex-direction: column; min-height: 0; height: 100%; font: 500 15px/1.4 var(--sans); }
      .cr-edit header, .cr-edit form, .cr-edit h3, .cr-edit-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .cr-edit header { padding: 16px 24px; border-bottom: 1px solid #80889066; }
      .cr-edit h2 { font: inherit; font-size: 20px; font-weight: 700; margin: 0 auto 0 0; }
      .cr-edit output { flex-basis: 100%; }
      .cr-edit main { overflow: auto; padding: 0 24px 24px; }
      .cr-edit h3 { margin: 18px 0 8px; color: var(--c); font-size: 16px; }
      .cr-edit :is(button,input) { padding: 6px 10px; color: inherit; font: inherit; background: #80889016;
        border: 1px solid #80889099; border-radius: 7px; }
      .cr-edit button { cursor: pointer; }
      .cr-edit button:disabled { opacity: .5; cursor: default; }
      .cr-edit .save { background: #1f7535; color: white; }
      .cr-edit-row { align-items: stretch; gap: 4px; }
      .cr-edit-col { display: flex; flex-direction: column; gap: 5px; width: 176px; }
      .cr-edit .tile { text-align: left; cursor: grab; min-height: 58px; border-left: 4px solid var(--c); overflow-wrap: anywhere; }
      .cr-edit .child { margin-left: 18px; min-height: 40px; }
      .cr-edit .slot { border-style: dashed; padding: 4px; min-width: 28px; min-height: 36px; font-size: 13px; }
      .cr-edit :is(button:hover,button:focus-visible,[aria-pressed=true],.over) { outline: 2px solid var(--c, currentColor); outline-offset: 1px; }
      .cr-edit .over, .cr-edit [aria-pressed=true] { background: color-mix(in srgb, var(--c) 24%, transparent); }
    `;
    document.head.append(style);
    const panel = el("div", { class: "cr-edit", hidden: "" });
    const bar = el("header");
    const body = el("main");
    const form = el("form");
    const name = el("input", { placeholder: "Band title", "aria-label": "Band title", required: "", maxlength: 80 });
    const status = el("output", { "aria-live": "polite" });
    const hint = "Drag or select a slide. Use + to move it on the main line, or drop on a slide to nest it.";
    const original = deck.rows.map(r => ({
      group: r.group, header: r.header?.id,
      columns: r.items.filter(s => !s.parent).map(s => [s.id, ...(s.kids || []).map(k => k.id)]),
    }));
    const labels = new Map();
    let rows, selected, dragging, busy = false;
    const open = button("Edit layout", () => {
      const tiles = map.querySelectorAll(".cr-smp-t");
      deck.slides.forEach((s, i) => labels.set(s.id, tiles[i]?.querySelector("span")?.textContent || s.id));
      rows = structuredClone(original);
      selected = null;
      name.value = "";
      map.classList.add("arranging");
      panel.hidden = false;
      render(hint);
      cancel.focus();
    }, { class: "cr-smp-a11y cr-edit-open" });
    const close = () => {
      if (busy) return;
      panel.hidden = true;
      map.classList.remove("arranging");
      if (map.open) open.focus();
    };
    const cancel = button("Cancel", close);
    const save = button("Save", async () => {
      if (busy || save.disabled) return;
      busy = panel.inert = true;
      status.textContent = "Saving…";
      try {
        const res = await fetch("/.cracktro/edit/move", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ original, rows }),
        });
        if (!res.ok) throw new Error((await res.text()).trim() || `HTTP ${res.status}`);
        location.reload();
      } catch (error) {
        busy = panel.inert = false;
        status.textContent = `Not saved: ${error.message}`;
        save.focus();
      }
    }, { class: "save" });
    form.append(name, el("button", { type: "submit" }, "Add band"));
    form.addEventListener("submit", e => {
      e.preventDefault();
      const title = name.value.trim();
      if (!title || /[{}]/.test(title)) {
        status.textContent = "Enter a band title without braces.";
        return;
      }
      const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "band";
      let group = base;
      for (let n = 2; labels.has(group) || rows.some(r => r.group === group) || Object.hasOwn(Object.prototype, group); n++)
        group = `${base}-${n}`;
      const at = map.querySelector('.cr-smp-row[data-last="true"]') ? rows.length - 1 : rows.length;
      rows.splice(at, 0, { group, header: group, title, columns: [] });
      name.value = "";
      render(`Drop a slide in ${title} before saving.`);
      body.querySelector(`[data-new="${group}"]`).scrollIntoView({ block: "nearest" });
    });
    bar.append(el("h2", {}, "Edit layout"), form, cancel, save, status);
    panel.append(bar, body);
    map.querySelector(".cr-smp-bar .cr-fz-x").before(open);
    map.append(panel);
    map.addEventListener("close", close);
    map.addEventListener("keydown", e => {
      if (panel.hidden) return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    }, true);

    function move(id, row, parent, before) {
      if (!id) {
        status.textContent = "Select a slide to move first.";
        return;
      }
      if (id === parent || id === before) return;
      const from = rows.find(r => r.columns.some(c => c.includes(id)));
      const column = from.columns.find(c => c.includes(id));
      const head = column[0] === id;
      if (parent && head && column.length > 1) {
        status.textContent = "Move this slide's examples out first. Only one level of nesting is supported.";
        return;
      }
      if (head) from.columns.splice(from.columns.indexOf(column), 1);
      else column.splice(column.indexOf(id), 1);
      if (parent) {
        const target = row.columns.find(c => c[0] === parent);
        target.splice(before ? target.indexOf(before) : target.length, 0, id);
      } else {
        const index = before ? row.columns.findIndex(c => c[0] === before) : row.columns.length;
        row.columns.splice(index, 0, head ? column : [id]);
      }
      selected = dragging = null;
      render(`Moved ${labels.get(id)}. Save to apply changes.`);
      body.querySelector(`[data-slide="${CSS.escape(id)}"]`).focus();
    }

    function target(node, row, parent, before) {
      node.addEventListener("dragover", e => {
        if (!dragging) return;
        e.preventDefault();
        node.classList.add("over");
        e.dataTransfer.dropEffect = "move";
      });
      node.addEventListener("dragleave", () => node.classList.remove("over"));
      node.addEventListener("drop", e => {
        e.preventDefault();
        node.classList.remove("over");
        move(dragging, row, parent, before);
      });
      return node;
    }

    function render(message) {
      const empty = rows.find(r => r.header && !r.columns.length);
      status.textContent = empty ? `Add a slide to ${empty.title || empty.group} before saving.` : message;
      save.disabled = !!empty || JSON.stringify(original) === JSON.stringify(rows);
      body.replaceChildren();
      const bands = map.querySelectorAll(".cr-smp-row");
      for (const row of rows) {
        const index = original.findIndex(r => r.group === row.group);
        const section = el("section");
        const label = row.title || labels.get(row.header) || row.group;
        section.style.setProperty("--c", bands[index]?.style.getPropertyValue("--c") || "currentColor");
        const heading = el("h3", {}, label);
        if (row.title) {
          section.dataset.new = row.group;
          if (!row.columns.length) heading.append(button("Remove", () => {
            rows.splice(rows.indexOf(row), 1);
            render(hint);
            name.focus();
          }));
        }
        const line = el("div", { class: "cr-edit-row" });
        const slot = before => target(button(before ? "+" : `+ End of ${label}`, () => move(selected, row, null, before),
          { class: "slot", "aria-label": before ? `Move before ${labels.get(before)}` : `Move to end of ${label}` }), row, null, before);
        for (const column of row.columns) {
          const [head] = column;
          const stack = el("div", { class: "cr-edit-col" });
          line.append(slot(head), stack);
          for (const id of column) {
            const child = id !== head;
            const tile = button(labels.get(id), () => {
              if (selected && selected !== id) return move(selected, row, head, child ? id : null);
              selected = selected ? null : id;
              body.querySelectorAll(".tile").forEach(t => t.setAttribute("aria-pressed", String(t.dataset.slide === selected)));
              status.textContent = selected ? `Selected ${labels.get(id)}. Choose +, a parent, or an example to insert before.` : hint;
            }, { class: child ? "tile child" : "tile", draggable: true, "data-slide": id, "aria-pressed": id === selected,
              title: child ? "Drop before this example" : "Drop here to nest as the last example" });
            tile.addEventListener("dragstart", e => {
              dragging = id;
              e.dataTransfer.setData("text/plain", id);
              e.dataTransfer.effectAllowed = "move";
            });
            tile.addEventListener("dragend", () => { dragging = null; });
            stack.append(target(tile, row, head, child ? id : null));
          }
        }
        line.append(slot());
        section.append(heading, line);
        body.append(section);
      }
    }
  }

  let started = false;
  const start = () => {
    const deck = window.CracktroDeck?.deck?.();
    if (started || !deck) return started;
    started = true;
    init(deck);
    return true;
  };
  // A deck built by CracktroDeck.load() exists only later; its first slide event fires before create() returns.
  if (!start()) {
    const retry = () => setTimeout(() => {
      if (start()) removeEventListener("cracktro:slide", retry);
    });
    addEventListener("cracktro:slide", retry);
  }
})();
