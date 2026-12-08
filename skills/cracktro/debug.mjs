// Node ESM entry for the shared Cracktro debug logger (engine/debug.js), whatever the host package's module type.
// Usage: import createDebug from "./debug.mjs"; const log = createDebug("cracktro:scaffold"); log("copied %s", file);
// Enable with DEBUG=cracktro:* (or CRACKTRO_DEBUG, which takes precedence); see engine/debug.js.
import "./engine/debug.js";

/** @type {((namespace: string) => ((...args: any[]) => void) & { enabled: boolean, namespace: string, extend(sub: string, sep?: string): any }) & { enable(patterns: string): void, disable(): string, enabled(namespace: string): boolean, log: (...args: any[]) => void }} */
const createDebug = /** @type {any} */ (globalThis).CracktroDebug;
export default createDebug;
