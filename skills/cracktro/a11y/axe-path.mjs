import { createRequire } from "node:module";
import { resolve } from "node:path";

export function resolveAxePath({ modules = process.env.CRACKTRO_NODE_MODULES, cwd = process.cwd() } = {}) {
  const bases = modules ? [resolve(modules, "package.json")] : [import.meta.url, resolve(cwd, "package.json")];
  for (const base of bases) {
    try {
      return createRequire(base).resolve("axe-core/axe.min.js");
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
    }
  }
  return null;
}
