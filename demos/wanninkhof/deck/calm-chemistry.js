window.CracktroDeck.slide({
  id: "calm-chemistry",
  scope: true,
  css: `
    .cc-cell { transform-box: fill-box; transform-origin: center bottom; animation: cc-fill .32s cubic-bezier(.2,.65,.25,1) both paused; }
    .cc-slot { fill: var(--deep); stroke: var(--rule); stroke-width: 1.5; }
    .cc-wall { fill: none; stroke: var(--mist); stroke-width: 4; stroke-linejoin: round; }
    .cc-rim { fill: none; stroke: var(--paper); stroke-width: 2.5; stroke-dasharray: 8 8; }
    .cc-surface { fill: none; stroke: var(--foam); stroke-width: 4; stroke-linecap: round; }
    .show[aria-hidden="true"] .cc-cell { animation: none; }
    @keyframes cc-fill { from { transform: scaleY(0); opacity: .2; } to { transform: scaleY(1); opacity: 1; } }
    .cr-still .cc-cell { animation: none; }
    html.motion-off .cc-cell { animation: none; }
    @media (prefers-reduced-motion: reduce) { .cc-cell { animation: none; } }
  `,
  build({ hbib, h, art, slide, label, text, line, rect, reveal, plot, plotMark, s }) {
    const temperature = 25;
    const offset = 2.5 * (.5246 + .016256 * temperature + .00049946 * temperature ** 2);
    const physical = u => .31 * u ** 2;
    const enhanced = u => offset + .30 * u ** 2;
    const pitch = 38;
    const size = 34;
    const top = 104;
    const cell = (left, i, cls, delay) => rect(left + 10 + (i % 10) * pitch, top + 10 + (9 - Math.floor(i / 10)) * pitch,
      size, size, `cc-cell ${cls}`, 4, { ...plotMark, style: `animation-delay:${delay}ms` });
    const chamber = (u, left, name) => {
      const added = Math.round(100 * (1 - physical(u) / enhanced(u)));
      const plain = 100 - added;
      const right = left + 400;
      const limeRow = top + 10 + (9 - Math.floor((plain + added / 2) / 10)) * pitch;
      return [
        label(left, 64, `${name}  ·  ${u} m/s`, "mist"),
        ...Array.from({ length: 100 }, (_, i) => rect(left + 10 + (i % 10) * pitch, top + 10 + (9 - Math.floor(i / 10)) * pitch, size, size, "cc-slot", 4)),
        plot(`calm-chemistry-${u}-physical`, Array.from({ length: plain }, (_, i) => cell(left, i, "foam", i * 7))),
        s("g", { class: "show", "data-from": 1, "aria-hidden": "true" }, [
          plot(`calm-chemistry-${u}-added`, Array.from({ length: added }, (_, i) => cell(left, plain + i, "lime", 120 + i * 7))),
        ]),
        line(`M${left} ${top}V${top + 400}H${right}V${top}`, "cc-wall"),
        line(`M${left - 14} ${top}H${right + 14}`, "cc-rim"),
        line(`M${left - 14} ${top - 12}q25 -14 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0`, "cc-surface"),
        text(right + 26, top + 392, `${plain}%`, "value foam"),
        label(right + 26, top + 326, "PHYSICAL", "foam"),
        reveal(1, [
          text(right + 26, Math.min(limeRow + 30, top + 270), `${added}%`, "value lime"),
          label(right + 26, Math.min(limeRow + 62, top + 302), "CHEMICAL SHARE", "lime"),
        ]),
      ];
    };
    const still = "Two equal chambers of 100 cells each; one cell is 1 percent of that case's modeled total transfer. At 2 meters per second, physical transfer from Eq. 3 fills 29 cells. At 8 meters per second it fills 89 cells.";
    const full = "Two equal chambers of 100 cells each; one cell is 1 percent of that case's modeled total. Chemical enhancement fills 71 of 100 cells at 2 meters per second but only 11 of 100 at 8 meters per second, at 25 degrees Celsius and Schmidt number 660. Synthetic cases; normalized shares, not molecules or absolute transfer.";
    const title = h("span", {}, "Which case leaves more room for chemistry?");
    const visual = art(still, [
      label(0, 22, "SYNTHETIC  ·  EACH CHAMBER = 100% OF ITS CASE'S MODELED TRANSFER (EQ. 8)  ·  25 °C, Sc 660", "mist"),
      text(118, top + 8, "100%", "axis-label", "end"),
      text(118, top + 406, "0", "axis-label mist", "end"),
      ...chamber(2, 150, "A LULL"),
      ...chamber(8, 790, "STRONGER WIND"),
      label(0, 538, "1 CELL = 1% OF THAT CASE'S TOTAL  ·  NORMALIZED SHARES, NOT MOLECULES OR ABSOLUTE FLUX", "mist"),
    ]);
    const built = slide({
      tag: "07 / At the calm end", title,
      lead: "Compare how much of each modeled total the physical model can supply on its own.", visual,
      source: [hbib("wanninkhof-1992", "WANNINKHOF 1992"), ", P. 7378 · SYNTHETIC FIXED-WIND CASES · EQ. 3 / EQ. 8 SHARES"],
      steps: ["Lime cells fill the rest of each chamber: chemical enhancement is 71% of the modeled total at 2 m/s and 11% at 8 m/s."],
      onStep(n) {
        title.textContent = n ? "Chemistry accounts for a larger share in a lull." : "Which case leaves more room for chemistry?";
        visual.setAttribute("aria-label", n ? full : still);
      },
    });
    return { ...built, group: "What wind leaves out" };
  },
});
