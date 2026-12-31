---
keywords: reactive UI, CracktroReactive, signals, state, derived, effect, DOM reconciliation, render, keyed, createScope
---

# Reactive UI (`CracktroReactive`)

Build Cracktro chrome, interactive controls, dialogs, live-room widgets, and stateful slide panels as structured reactive views rather than imperative HTML soup. Adapted from the dependency-free reactive core in `githubnext/gh-cao`.

## Decision order

1. **Prefer declarative Cracktro mechanics and engines first.** Use [presenter steps](mechanics-steps.md) (`reveal`, `data-step`, `stepper`), [animation graphs](animation-graph.md), [`CracktroViz`](visualization-engines.md), [`CracktroDiagram`](technical-diagrams.md), [`CracktroSketch`](sketch.md), [`Cracktro3D`](cracktro3d.md), [`CracktroSim`](simulator.md), and [`CracktroKinetic`](kinetic.md) whenever they express the story directly.
2. **Keep heavy computation out of views.** Run simulations, graph layouts, statistics, and data transforms in Web Workers or build-time snapshots; reactive views only project state into DOM/SVG.
3. **Use `CracktroReactive` for stateful DOM.** Whenever an engine overlay, dialog, toolbar, filterable list, inspector, or multi-state slide panel depends on changing state, model state with `state`/`derived` and mount pure view functions with `render` instead of scattering `replaceChildren`, `classList.toggle`, `.hidden = ...`, and manual listener rebinding.
4. **Keep 60 fps frame loops off full-tree reconciliation.** Drive continuous per-frame motion (`tick(t, frame)`, `<canvas>`, WebGL2, CSS custom properties) directly from the slide animation graph or `slot()`-preserved surfaces; reserve `render()` for discrete state transitions.

## Where `CracktroReactive` lives

One singleton kernel (`globalThis[Symbol.for("cracktro.reactive")]`) backs both `engine/runtime.js` and `engine/reactive.js`, so signals, derived values, batches, and effects interoperate across the core runtime, optional engine modules, and slides.

| Context | How to access |
|---|---|
| Slide module (`deck/<id>.js`) or `kit` | Destructure `reactive` from `build: ({ reactive, uid }) => ...` or `kit({ reactive })` |
| Engine ES module (`engine/room.js`, etc.) | `import { state, derived, effect, batch, render, h, svg, fragment, keyed, slot, createScope, onCleanup } from "./reactive.js";` |
| Global / console / browser tests | `CracktroDeck.reactive` or `window.CracktroReactive` |
| Runtime-internal chrome (`engine/runtime.js`) | `Reactive` plus `rx = Reactive.createDomBuilder({ transformClass: chromeClasses })` so `.cr-*` isolation applies automatically |

Note the difference between builders in slide modules:
- `services.h` and `services.s` are Cracktro's static one-shot builders (`h(tag, attrs, ...kids)`).
- `reactive.h`, `reactive.svg`, `reactive.button`, `reactive.span`, and `reactive.fragment` attach reconciler metadata (`key`, `ref`, array/object `class`, object `style` including `--custom` variables, `dataset`, and stable delegated `on*` listeners) for `reactive.render()`.

## Reactive state primitives

- **`state(initialValue)`** — Mutable signal with `{ get(), peek(), set(nextOrFn), update(fn), subscribe(fn) }`. Uses `Object.is` equality so identical writes skip downstream work. Use `count.update(n => n + 1)` (or `count.set(n => n + 1)`) when the next value depends on the current value.
- **`derived(compute, { signal }?)`** — Memoized read-only signal `{ get(), peek(), subscribe(fn), dispose() }`. Evaluated in a priority computed queue before regular effects so diamond dependency graphs never observe torn intermediate state. Dispose when an un-scoped owner unmounts, or create via `scope.derived(...)`.
- **`effect(fn, { signal }?)`** — Runs immediately and re-runs when accessed dependencies change. Automatically prunes subscriptions from inactive conditional branches. Register teardown via a returned cleanup function or **`onCleanup(fn)`** (runs before each re-execution and when stopped). Throws if synchronous cyclic writes exceed 1,000 flush turns.
- **`batch(fn)`** — Coalesces multiple `set`/`update` writes so derived values and DOM renders flush once with the consistent final state.
- **`untracked(fn)`** / **`sig.peek()`** — Reads state without subscribing the enclosing effect or derived computation. Use for event handlers and incidental bookkeeping, never to hide dependencies a view actually renders.
- **`createScope({ signal }?)`** — Returns `{ signal, effect, derived, render, dispose }`. Disposing the scope aborts its `AbortSignal` and stops every effect, derived computation, and `render` mount registered through it.

## Structured views and DOM reconciliation

Prefer `render(root, update, { signal }?)` (or `scope.render(root, update)`) over raw `effect` + `replaceChildren`:

```js
// deck/queue-inspector.js
window.CracktroDeck.slide({
  id: "queue-inspector",
  scope: true,
  css: `.qi-bar { display: flex; gap: 12px; } .qi-item[aria-selected="true"] { font-weight: 700; }`,
  build: ({ h, reactive }) => {
    const { state, derived, createScope, keyed, slot } = reactive;
    const rh = reactive.h;

    const filter = state("all");
    const selectedId = state("worker-1");
    const chartCanvas = h("canvas", { width: 640, height: 240, "aria-label": "Queue depth plot" });
    const host = h("section", { class: "slide" });

    const items = [
      { id: "worker-1", role: "io", label: "Ingest worker" },
      { id: "worker-2", role: "cpu", label: "Layout solver" },
    ];
    const visible = derived(() =>
      items.filter(item => filter.get() === "all" || item.role === filter.get())
    );

    function InspectorView() {
      const currentFilter = filter.get();
      const active = selectedId.get();
      return reactive.fragment(
        rh("div", { class: "qi-bar", role: "toolbar", "aria-label": "Role filter" },
          ...["all", "io", "cpu"].map(role =>
            reactive.button({
              key: role,
              "aria-pressed": String(currentFilter === role),
              onClick: () => filter.set(role),
            }, role.toUpperCase())
          )
        ),
        rh("ul", { class: "qi-list" },
          ...keyed(visible.get(), item =>
            rh("li", {
              class: ["qi-item", { active: item.id === active }],
              "aria-selected": String(item.id === active),
              onClick: () => selectedId.set(item.id),
            }, item.label),
            item => item.id
          )
        ),
        slot(chartCanvas)
      );
    }

    let slideScope = null;
    function mount() {
      slideScope?.dispose();
      slideScope = createScope();
      slideScope.render(host, InspectorView);
    }

    return {
      group: "architecture",
      el: host,
      enter() { mount(); },
      leave() { slideScope?.dispose(); slideScope = null; },
      still() {
        filter.set("all");
        if (!slideScope) mount();
      },
    };
  },
});
```

### Reconciliation guarantees

- **Isolated staging, minimal mutations:** `render()` builds the desired tree in a detached closed shadow root and morphs `root` in linear time (`reconcileChildren`), preserving keyboard focus, scroll offsets, CSS animations/View Transitions, and live control properties (`input.value`, `checked`, `indeterminate`, and `select.value` after `<option>` children mount).
- **Stable keyed collections:** Pass `key` (`rh("li", { key: row.id }, ...)` -> `data-key`) or `keyed(items, renderItem, keyFn)` for dynamic lists so insertions, filters, and reorders move existing DOM nodes in place instead of recreating them or losing focus.
- **Persistent live islands (`slot` and `data-reactive-ignore`):**
  - `slot(liveNode)` mounts and preserves an existing DOM node (`<canvas>`, `<video>`, WebGL stage, WAAPI-animated readout, or third-party widget) at any nesting depth across re-renders and wrapper changes without cloning or detaching its state.
  - `data-reactive-ignore` syncs an element's own attributes/properties while leaving its child subtree under external imperative ownership.
  - Unmanaged `open` attributes on `<dialog>` and `<details>` are preserved across reconciles so native `showModal()` and user disclosure state are never clobbered.
- **Zero-churn event delegation:** `onClick`, `onInput`, `onKeydown`, etc. install one stable wrapper listener per `(element, type, capture)` and swap the latest closure reference on update. Pass `{ handleEvent, capture, passive, once }` when listener options are needed.

## Lifetimes, performance and security

- **Zero off-stage cost ([perf.md](perf.md)):** Slides that are not active must hold no running effects, timers, or document listeners. Bind slide-level reactive work to a `createScope()` created on `enter()` and disposed on `leave()`. For persistent runtime dialogs, short-circuit closed views (`if (!isOpen.get()) return null`) so background slide changes do not rebuild hidden dialog trees.
- **Deterministic exports (`still()`):** Signal writes flush synchronously. Updating signals inside `still()` updates reconciled DOM immediately before screenshot or PDF capture reads the stage.
- **DOM and script safety:** Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, string timers, `eval`, or `new Function` — all markup goes through DOM builders and text nodes, enforced by `sh .github/scripts/dom-lint/check.sh`.
- **Styles and accessibility:** Keep styles in slide `css` (`scope: true`), `deck.js`, engine stylesheets, or `injectStyleOnce(id, cssText, target)` using theme tokens (`var(--ink)`, `var(--panel)`, `light-dark(...)`). Maintain semantic roles, accessible names, keyboard operation, and reduced-motion behavior ([a11y.md](a11y.md)).

## Diagnostics and validation

1. Enable `?debug=cracktro:reactive` in the browser or `DEBUG=cracktro:reactive` in Node to trace `render()` mounts ([debug.md](debug.md)).
2. Run the unit, 10,000-seed reconciler fuzz, and `runtime.js` kernel-parity suite:
   ```bash
   node --test skills/cracktro/engine/reactive.test.mjs
   ```
3. Check static DOM/eval safety and TypeScript declarations (`engine/reactive.d.ts` and `engine/runtime.d.ts`):
   ```bash
   sh .github/scripts/dom-lint/check.sh
   npx --yes --package=typescript@7.1.2 tsc --ignoreConfig --strict false --noEmit --allowJs --checkJs --target ES2022 --lib ES2022,DOM,DOM.Iterable skills/cracktro/engine/runtime.js skills/cracktro/engine/reactive.js
   ```
4. Exercise browser interaction, focus preservation, View Transitions, and modal accessibility in Playwright (`skills/cracktro/room/room.browser.test.mjs`, `skills/cracktro/engine/runtime.browser.test.mjs`, `skills/cracktro/a11y/lint-axe.test.mjs`).
