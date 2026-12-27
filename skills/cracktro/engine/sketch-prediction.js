const clamp = n => Math.min(1, Math.max(0, n));
let nextPattern = 0;

// A fixed sampling grid makes short taps, reverse drags and keyboard edits
// comparable. Never extend an unfinished stroke past its actual endpoints.
function stroke(values, from, to) {
  const n = to.index - from.index;
  for (let i = 0; i < Math.abs(n); i++) {
    values[from.index + Math.sign(n) * i] = from.y + (to.y - from.y) * i / Math.abs(n);
  }
  values[to.index] = to.y;
}

function svg(name, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

/** Draw a local estimate over an SVG plot. Normalized coordinates have y=0 at the bottom. */
export function prediction(host, {
  x = 0, y = 0, width = 640, height = 320, label = "Prediction",
  actual, fallback, missing, kind = "curve", step = .01, initial = .5, index = missing?.[0] ?? 0,
  color = "currentColor", modelColor = "currentColor",
  describe = (i, value) => `Sample ${i + 1}: ${Math.round(value * 100)}%`,
  onChange,
} = {}) {
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0)
    throw new RangeError("prediction needs finite plot bounds with positive dimensions");
  const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
  if (!Array.isArray(actual) || !actual.length || actual.length > 1024 || !Array.from(actual).every(unit))
    throw new RangeError("prediction needs 1–1024 normalized samples");
  if (!unit(initial) || !unit(step) || !step || !Number.isInteger(index) || index < 0 || index >= actual.length)
    throw new RangeError("prediction needs a normalized initial value, positive step and valid sample index");
  const authored = actual.slice();
  let model = authored;
  const last = model.length - 1;
  const [start, end] = missing ?? [0, last];
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || end > last || index < start || index > end)
    throw new RangeError("prediction needs a valid missing sample interval");
  if (!["curve", "points"].includes(kind)) throw new TypeError("prediction kind must be curve or points");
  if (fallback != null && (!Array.isArray(fallback) || fallback.length !== model.length || !Array.from(fallback).every(unit)))
    throw new RangeError("prediction fallback must match the normalized samples");
  const example = fallback?.slice();
  const defaultIndex = index;
  const values = model.map(() => null);
  const X = i => width * (last ? i / last : .5);
  const Y = value => height * (1 - value);
  const root = svg("svg", {
    x, y, width, height, viewBox: `0 0 ${width} ${height}`, overflow: "visible",
    role: "group", "aria-label": label, "data-cr-prediction": "",
  });
  const mark = (name, attrs) => svg(name, { "pointer-events": "none", fill: "none", ...attrs });
  const pattern = svg("pattern", {
    id: `cr-sketch-gap-${++nextPattern}`, patternUnits: "userSpaceOnUse", width: 10, height: 10,
  });
  pattern.append(mark("path", { d: "M-1 1L1 -1M0 10L10 0M9 11L11 9", stroke: modelColor, "stroke-width": 2 }));
  const answer = mark("path", { stroke: modelColor, "stroke-width": kind === "points" ? 14 : 5,
    "stroke-linejoin": "round", "stroke-linecap": "round", "data-result": "" });
  const gap = mark("path", { fill: `url(#${pattern.id})`, "data-gap": "" });
  const ink = mark("path", { stroke: color, "stroke-width": 4, "stroke-dasharray": "11 8" });
  const dots = mark("path", { stroke: color, "stroke-width": 10, "stroke-linecap": "round" });
  const cursor = mark("circle", { r: 11, stroke: color, "stroke-width": 3 });
  const pad = svg("rect", {
    width, height, fill: "transparent", tabindex: 0, role: "slider",
    "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 1,
    "aria-description": "Left and right select a sample. Up and down adjust it. Enter marks the current value. Delete clears it.",
  });
  pad.style.touchAction = "none";
  pad.style.cursor = "crosshair";
  root.append(pattern, gap, answer, ink, dots, cursor, pad);
  host.append(root);

  let revealed = false, committed = false, still = false, drag = null;
  const useFallback = () => !!example && revealed && (still || values.every(v => v == null));
  function snapshot() {
    const fallback = useFallback();
    const data = fallback ? example : still ? [] : values;
    return {
      index: still ? defaultIndex : index, revealed, committed, fallback,
      values: model.map((_, i) => i < start || i > end ? null : data[i] ?? null),
      actual: revealed ? (still ? authored : model).slice() : null,
    };
  }
  function render() {
    const state = snapshot(), resultValues = still ? authored : model;
    let path = "", points = "", result = "", differences = "";
    let connected = false;
    for (let i = 0; i <= last; i++) {
      const v = state.values[i];
      const known = i < start || i > end;
      if (revealed || known) {
        const point = `${X(i)} ${Y(resultValues[i])}`;
        result += kind === "points" || !connected ? `M${point}h0` : `L${point}`;
      }
      connected = revealed || known;
      if (v == null || known) continue;
      const p = `${X(i)} ${Y(v)}`;
      const prev = kind === "curve" && i > start && state.values[i - 1] != null;
      const next = kind === "curve" && i < end && state.values[i + 1] != null;
      path += `${prev ? "L" : "M"}${p}`;
      points += `M${p}h0`;
      if (!revealed) continue;
      if (prev) {
        differences += `M${X(i - 1)} ${Y(state.values[i - 1])}L${p}V${Y(resultValues[i])}L${X(i - 1)} ${Y(resultValues[i - 1])}Z`;
      } else if (!next) {
        const radius = last ? Math.min(12, width / last / 2) : kind === "points" ? 12 : width / 2;
        const left = Math.max(0, X(i) - radius), right = Math.min(width, X(i) + radius);
        differences += `M${left} ${Y(v)}H${right}V${Y(resultValues[i])}H${left}Z`;
      }
    }
    if (!last && kind === "curve") {
      if (revealed) result = `M0 ${Y(resultValues[0])}H${width}`;
      if (state.values[0] != null) path = `M0 ${Y(state.values[0])}H${width}`;
    }
    gap.setAttribute("d", differences);
    answer.setAttribute("d", result);
    ink.setAttribute("d", path);
    dots.setAttribute("d", points);
    const value = state.values[state.index] ?? initial;
    cursor.setAttribute("cx", X(state.index));
    cursor.setAttribute("cy", Y(value));
    cursor.setAttribute("visibility", committed ? "hidden" : "visible");
    pad.setAttribute("aria-valuenow", value);
    pad.setAttribute("aria-valuetext", `${describe(state.index, value)}${state.values[state.index] == null ? " (unmarked)" : ""}`);
    pad.setAttribute("display", committed ? "none" : "inline");
    onChange?.(state);
  }
  const editable = i => Math.min(end, Math.max(start, i));
  function move(event) {
    const matrix = root.getScreenCTM();
    if (!matrix || matrix.a * matrix.d === matrix.b * matrix.c) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const sample = Math.round(clamp(p.x / width) * last);
    if (!drag && sample !== editable(sample)) return;
    index = editable(sample);
    const point = { index, y: clamp(1 - p.y / height) };
    if (kind === "points") values[index] = point.y;
    else stroke(values, drag?.point ?? point, point);
    drag = { id: event.pointerId, point };
    render();
  }
  pad.addEventListener("pointerdown", event => {
    if (drag || committed || event.button !== 0) return;
    pad.setPointerCapture(event.pointerId);
    move(event);
  });
  pad.addEventListener("pointermove", event => {
    if (drag?.id === event.pointerId) move(event);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    pad.addEventListener(name, event => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }
  for (const name of ["touchstart", "touchmove", "touchend"])
    pad.addEventListener(name, event => event.stopPropagation(), { passive: true });
  pad.addEventListener("keydown", event => {
    if (committed || event.altKey || event.ctrlKey || event.metaKey) return;
    const value = values[index] ?? initial;
    switch (event.key) {
      case "ArrowLeft": index = editable(index - 1); break;
      case "ArrowRight": index = editable(index + 1); break;
      case "ArrowUp": values[index] = clamp(value + step); break;
      case "ArrowDown": values[index] = clamp(value - step); break;
      case "Home": values[index] = 0; break;
      case "End": values[index] = 1; break;
      case "Enter": case " ": values[index] = value; break;
      case "Delete": case "Backspace": values[index] = null; break;
      default: return;
    }
    event.stopPropagation();
    event.preventDefault();
    render();
  });
  function show(locked, result = false, capture = false) {
    drag = null;
    committed = locked;
    revealed = result;
    still = capture;
    render();
  }
  render();
  return {
    el: root, snapshot,
    commit: () => show(true),
    reveal(samples) {
      if (samples !== undefined) {
        if (!Array.isArray(samples) || samples.length !== authored.length || !Array.from(samples).every(unit))
          throw new RangeError("prediction result must match the normalized sample grid");
        model = samples.slice();
      }
      show(true, true);
    },
    still: () => show(true, true, true),
    revise: () => show(false),
    reset() { model = authored; index = defaultIndex; values.fill(null); show(false); },
    select(i) {
      if (!Number.isInteger(i) || i < start || i > end) throw new RangeError("Invalid prediction sample");
      index = i;
      render();
    },
    destroy() { drag = null; root.remove(); },
  };
}
