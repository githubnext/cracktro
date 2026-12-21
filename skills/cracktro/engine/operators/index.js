/** All definitions are trusted source modules. Documents select names, never URLs. */
export const operators = {
  Loop: {
    name: "Loop", inputs: {}, defaults: {},
    description: "Expose expressions or track values as cascading CSS variables on a container.",
    example: { op: "Loop", context: { "--phase": "expr:sin(t)" } },
    mount(ctx) { return ctx.container; },
    update() {},
  },
};
