/* global engineeringLab */
(() => {
  const { s } = window.CracktroDeck;
  // One rolling trace per scenario and metric. Keep the exact formatted reading alongside it.
  function trend() {
    const series = new Map();
    return (name, value, step) => {
      if (!step) series.delete(name);
      const formatted = String(value).trim();
      const number = Number(formatted.replace(/(?:%| pp| h)$/, ""));
      if (!formatted || !Number.isFinite(number)) return null;
      const history = series.get(name) ?? [];
      if (history.at(-1)?.step === step) history.pop();
      history.push({ step, number, formatted });
      if (history.length > 16) history.shift();
      series.set(name, history);
      const values = history.map(point => point.number);
      const low = Math.min(...values), high = Math.max(...values);
      const points = values.map((v, i) => [
        values.length === 1 ? 60 : 4 + 112 * i / (values.length - 1),
        low === high ? 15 : 26 - 22 * (v - low) / (high - low),
      ]);
      const [cx, cy] = points.at(-1);
      return s("svg", { viewBox: "0 0 120 30", width: 120, height: 30, role: "img",
        "aria-label": `${name} by step: ${history.map(p => `${p.step}: ${p.formatted}`).join("; ")}` },
        s("polyline", { points: points.join(" "), stroke: "currentColor", "stroke-width": 3, fill: "none" }),
        s("circle", { cx, cy, r: 4, fill: "currentColor" }));
    };
  }
  window.CracktroDeck.create({
    width: 1600, height: 900, scheme: "dark",
    css: engineeringLab.css + `
      .ct-lab { padding: 52px 80px; font-size: 26px; }
      .ct-lab main { margin: 26px 0; }
      .ct-lab article { padding: 18px 24px; }
      .ct-lab dt { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .ct-lab dt svg { flex: 0 1 120px; min-width: 48px; margin-right: 20px; }
      .ct-lab dl { font-size: 24px; }
      .ct-lab dt, .ct-lab dd { padding: 5px 0; }
    `,
    kit: services => ({ simLab: engineeringLab.kit(services, false, { title: "Statistics lab", trend }) }),
  });
})();
