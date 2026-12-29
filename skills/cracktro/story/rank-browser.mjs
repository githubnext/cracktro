import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { findChrome, launch } from "../perf/perf.mjs";

const exec = promisify(execFile);

export function rankBrowser(value, env = process.env) {
  value ??= env.ADC_SANDBOX_ID || env.PLAYWRIGHT_MCP_SANDBOX === "true" ? "mcp" : "playwright";
  if (!["playwright", "playwright-cli", "mcp", "chrome"].includes(value))
    throw new Error("--browser must be playwright, playwright-cli, mcp or chrome.");
  return value;
}

async function withCLI(bridge, timeout, run = exec) {
  const entry = [
    process.env.CRACKTRO_NODE_MODULES && resolve(process.env.CRACKTRO_NODE_MODULES, "@playwright/cli/playwright-cli.js"),
    fileURLToPath(new URL("../node_modules/@playwright/cli/playwright-cli.js", import.meta.url)),
    resolve("node_modules/@playwright/cli/playwright-cli.js"),
  ].find(path => path && existsSync(path));
  const cwd = await mkdtemp(join(tmpdir(), "cracktro-rank-cli-"));
  const session = `-s=rank-${randomUUID()}`;
  const command = async (...args) => {
    const argv = [session, ...args];
    const { stdout } = await run(entry ? process.execPath : "playwright-cli", entry ? [entry, ...argv] : argv, { cwd, timeout });
    if (/^### Error/m.test(stdout)) throw new Error(`playwright-cli ${args[0]}: ${stdout.trim()}`);
  };
  try {
    await command("open", "about:blank");
    try {
      await command("resize", "1280", "720");
      await command("goto", bridge.url);
      return await bridge.done;
    } finally {
      await command("close");
    }
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

async function withChrome(bridge, timeout, { findChrome, launch }) {
  const chrome = findChrome();
  if (!chrome) throw new Error("Chrome or Chromium is unavailable. Set CHROME_PATH to an installed browser.");
  const cdp = launch(chrome, [], timeout);
  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [
      { name: "prefers-reduced-motion", value: "no-preference" },
      { name: "prefers-color-scheme", value: "light" },
    ] });
    const { errorText } = await send("Page.navigate", { url: bridge.url });
    if (errorText) throw new Error(`Chrome navigation failed: ${errorText}`);
    return await bridge.done;
  } finally {
    await cdp.close();
  }
}

export async function captureRank(driver, options, notify = console.error, deps = {}) {
  if (!["chrome", "playwright-cli", "mcp"].includes(driver)) throw new Error(`Unsupported Rank bridge driver: ${driver}`);
  const { startBridge } = await import("./mcp-rank.mjs");
  const bridge = await startBridge(options, { log: notify });
  try {
    if (driver === "mcp") {
      notify(`Open in Playwright MCP (1280x720): ${bridge.url}`);
      return await bridge.done;
    }
    const run = driver === "chrome"
      ? withChrome(bridge, options.timeout, deps.chrome ?? { findChrome, launch })
      : withCLI(bridge, options.timeout, deps.exec);
    const [evidence] = await Promise.all([bridge.done, run]);
    return evidence;
  } finally {
    bridge.close();
  }
}
