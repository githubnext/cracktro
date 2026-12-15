window.CracktroDeck.slide({
  id: "override",
  build: ({ POOL, OVERRIDE, make }) =>
    make(24, {
      group: "override",
      label: "Local override",
      local: [OVERRIDE, ...POOL.slice(1)],
      notes: "Local override: a local SVG replaces the first brand's artwork. Local assets take precedence over upstream and generated artwork under the same id.",
    }),
});
