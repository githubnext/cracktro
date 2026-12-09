// Fixture deck: shared styles and the authored step descriptions (what slides.md `#### Steps` generates).
window.CracktroDeck.create({
  css: `
    .fx { padding: 120px 140px; color: #e6edf3; font: 400 40px/1.3 var(--sans); }
    .fx h2 { margin: 0 0 40px; font: 700 72px/1.1 var(--display); color: #f0f6fc; }
    .fx p { margin: 0; }
  `,
  captions: { steps: { "authored-steps": ["Alpha joins the list.", "Beta joins the list."] } },
});
