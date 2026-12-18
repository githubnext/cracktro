(() => {
  const { subject, year, mode, stories } = JSON.parse(document.getElementById("report").content.textContent);
  document.title = `${subject} · ${year} year in review`;
  const { h } = window.CracktroDeck;
  const number = n => String(n).padStart(2, "0");
  const display = value => value === null ? "Missing" : String(value);

  function chart({ chart, points, headline }) {
    const max = Math.max(...points.map(p => Math.abs(p.value ?? 0))) || 1;
    const kind = chart === "journey" ? "journey" : chart === "timeline" ? "timeline" : "bars";
    const columns = kind === "timeline" && points.every(({ label, value }) =>
      label.length <= 3 && (value === null || String(value).length <= 4));
    const classes = ["yr-chart", `yr-${kind}`];
    if (points.length > 6) classes.push("yr-dense");
    if (columns) classes.push("yr-columns");
    if (points.some(p => p.label.length > 25)) classes.push("yr-long");
    return h("ol", {
      class: classes.join(" "),
      "aria-label": headline, role: "list",
    }, points.map(({ label, value }, i) =>
      h("li", { "--delay": `${i * 55}ms`, class: value === null ? "yr-gap" : "" },
        kind === "journey" ? h("span", { class: "yr-stop", "aria-hidden": "true" }, number(i + 1)) : null,
        h("span", {}, label),
        h("strong", {}, display(value)),
        value === null || kind === "journey" ? null : h("div", { class: "yr-track", "aria-hidden": "true" },
          h("div", { class: "yr-fill", "--extent": `${Math.abs(value) / max * 100}%` })),
      )));
  }

  function slide(story, i, chapter) {
    const { id, headline, detail, limitation, points, evidence } = story;
    const source = [evidence && `Evidence ${evidence}`, limitation].filter(Boolean).join(" · ");
    const blocks = [];
    if (points.length) blocks.push({
      type: "table", caption: headline, columns: ["Label", "Value"],
      rows: points.map(({ label, value }) => [label, display(value)]),
    });
    if (source) blocks.push({ type: "text", text: source });
    return {
      id, group: `Chapter ${chapter}`,
      notes: [detail, source].filter(Boolean).join("\n\n"),
      reading: { summary: `${subject} · ${year} · ${mode} — ${detail}`, blocks },
      el: h("section", { class: `slide yr-card${points.length ? "" : " yr-title"}` },
        h("header", {},
          h("span", {}, `${year} / Year in review`),
          h("span", {}, `${subject} · ${mode}`),
          h("span", {}, `${number(i + 1)} / ${number(stories.length)}`)),
        h("div", { class: "yr-body" },
          h("div", { class: headline.length > 80 || detail.length > 200 ? "yr-copy yr-compact" : "yr-copy" },
            h("h1", {}, headline),
            h("p", {}, detail)),
          points.length ? chart(story) : null),
        h("footer", {}, source, i === 0 ? h("div", {}, "← → Navigate · F Full screen · Q Toggle motion") : null)),
    };
  }

  // Cracktro coalesces groups, so a return to an earlier band needs its own chapter.
  let chapter = 0;
  const slides = stories.map((story, i) => {
    if (!i || story.band !== stories[i - 1].band) chapter++;
    return slide(story, i, chapter);
  });
  window.CracktroDeck.create({ slides, scheme: "dark" });
})();
