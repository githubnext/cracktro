window.CracktroDeck.create({
  width: 1600, height: 900, scheme: "light",
  css: `
    .shift {
      --paper: #f8f1e2; --ink: #282621; --stamp: #b4351e;
      background: var(--paper); color: var(--ink);
      font: 34px/1.35 system-ui, sans-serif; padding: 80px 90px;
    }
    .shift h1 { margin: 32px 0; font: bold 88px/1 Georgia, serif; letter-spacing: -.045em; }
    .shift p { margin: 0; max-width: 615px; }
    .shift header {
      font: bold 22px/1.3 ui-monospace, monospace; color: var(--stamp);
      text-transform: uppercase; letter-spacing: .12em;
    }
    .shift strong { color: var(--stamp); }
  `,
});
