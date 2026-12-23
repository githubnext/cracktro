CracktroDeck.create({
  kit: ({ h }) => ({ em: text => h("em", {}, text) }),
  css: `
    .ct { --ac: #5fed83; color: #e6edf3; font: 400 32px/1.4 var(--sans); box-sizing: border-box;
      padding: 104px 140px 150px; display: grid; grid-template-rows: auto 1fr; gap: 44px; }
    .ct *, .ct *::before, .ct *::after { box-sizing: border-box; }
    .ct h2 { margin: 0; font: 700 84px/1.04 var(--display); color: #f0f6fc; }
    .ct h2 em { font-style: normal; color: var(--ac); }
  `,
});
