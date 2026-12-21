/** All definitions are trusted source modules. Documents select names, never URLs. */
export const operators = {
  Loop: {
    name: "Loop", inputs: { host: "bool" }, defaults: { host: false },
    description: "Expose clock or track values on a container, or its existing host with host: true.",
    example: { op: "Loop", context: { "--phase": "expr:sin(t)" } },
    mount(ctx, params) {
      if (params.host) ctx.emit({ op: "styleStatic", id: ctx.container, name: "display", value: "none" });
      return ctx.container;
    },
    hostContext: params => params.host,
    remount: (prev, next) => prev.host !== next.host,
    update() {},
  },
};
