window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .opening-tray { stroke: var(--lab-rule); fill: var(--lab-panel); stroke-width: 3; }
    .opening-tray-lip { stroke: var(--lab-ink); fill: none; stroke-width: 4; }
    .opening-prize { transition: transform .58s cubic-bezier(.2,.63,.23,1); }
    .opening-arrow { fill: none; stroke: var(--lab-hot); stroke-width: 8; stroke-linecap: round; }
    .opening-arrow[hidden] { display: none; }
    .opening-ink { fill: var(--lab-ink); }
    .opening-hot { fill: var(--lab-hot); }
    .opening-prize-outline { fill: var(--lab-hot); stroke: var(--lab-paper); stroke-width: 3px; }
    .opening-star { fill: var(--lab-paper); }
    .opening-name { font: 720 36px var(--sans); }
    .opening-text { font: 620 26px var(--mono); letter-spacing: .045em; }
    .still .opening-prize { transition: none; }
    @media (prefers-reduced-motion: reduce) { .opening-prize { transition: none; } }
  `,
  build: ({ h, s, frame, stepper, uid, url, mathButton, sound }) => {
    const output = h("p", { class: "lab-readout", role: "status" });
    const swap = h("button", { type: "button" }, "Pass the prize");
    const prize = s("g", { class: "opening-prize" },
      s("path", { d: "M 0 -91 L 79 -45 L 79 45 L 0 91 L -79 45 L -79 -45 Z", class: "opening-prize-outline" }),
      s("path", { d: "M0 -48 L10 -12 L44 0 L10 11 L0 48 L-10 11 L-44 0 L-10 -12Z", class: "opening-star" }));
    const caption = s("text", { x: 490, y: 525, "text-anchor": "middle", class: "opening-text opening-hot" }, "");
    const heads = ["M 723 349 Q 503 482 288 349", "M 288 349 Q 503 482 723 349"].map(d =>
      s("path", { class: "opening-arrow", d, "marker-end": url("tip") }));
    const svg = s("svg", { viewBox: "0 0 980 570", role: "img", "aria-label": "Two trays; one contains a prize" },
      s("defs", {}, s("marker", { id: uid("tip"), viewBox: "0 0 14 14", refX: 11, refY: 7, markerWidth: 3, markerHeight: 3, orient: "auto-start-reverse" },
        s("path", { d: "M1 1L13 7L1 13Z", class: "opening-hot" }))),
      ...[249, 731].map((x, i) => [
        s("rect", { x: x - 171, y: 130, width: 342, height: 201, rx: 24, class: "opening-tray" }),
        s("path", { d: `M${x - 150} 310 H${x + 150}`, class: "opening-tray-lip" }),
        s("text", { x, y: 95, "text-anchor": "middle", class: "opening-name opening-ink" }, i ? "SAM" : "JO"),
      ]).flat(), prize, ...heads, caption);
    const el = frame({
      id: "title", kicker: "01 / THE PROBLEM",
      title: "Who gets the next good?",
      lead: "One prize. Two people. Both value it at 1.",
      detail: [h("div", { class: "lab-actions" }, swap), output, mathButton("One prize makes zero envy impossible", [
        { text: "Either assignment leaves the other person one utility point behind. This is an original synthetic example of the definition in §2, printed p. 126." },
        { text: "The envier uses their own values for both bundles: the prize is worth one, and their empty bundle is worth zero.", math: "1 - 0 = 1" },
        { text: "Moving the prize swaps the envier and holder. It does not change maximum envy." },
      ])],
      visual: svg, source: "§2, p. 126", synthetic: true,
    });
    const step = stepper(1, {
      el, describe: ["The prize moves to Sam. Jo now envies Sam by one; the maximum remains one."],
      onStep(i, _, { instant }) {
        prize.style.transitionDuration = instant ? "0ms" : "";
        prize.style.transform = `translate(${i ? 731 : 249}px,230px)`;
        heads.forEach((head, k) => head.toggleAttribute("hidden", i !== k));
        caption.textContent = i ? "JO ENVIES SAM" : "SAM ENVIES JO";
        output.textContent = `${i ? "Jo" : "Sam"} envies ${i ? "Sam" : "Jo"}. The gap is still 1.`;
        svg.setAttribute("aria-label", `${i ? "Sam" : "Jo"} holds the prize. ${i ? "Jo" : "Sam"} envies the holder by one.`);
      },
    });
    swap.addEventListener("click", () => {
      const back = step.current() > 0;
      if (back) sound?.undoPlacement?.();
      else sound?.place?.();
      window.CracktroDeck.deck().step(back ? -1 : 1);
    });
    return {
      el, group: "title", stepNav: true,
      notes: "What: A synthetic one-good witness to the failure of exact envy-freeness.\nWhy: The split is impossible even when everyone agrees on the value.\nWhen: Ask the audience to predict what changes when the prize moves.",
      ...step,
    };
  },
});
