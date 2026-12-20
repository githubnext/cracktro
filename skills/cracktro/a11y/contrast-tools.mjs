import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

const AXE = "axe-core@4.11.1";
const DRIVER = "playwright-core@1.65.0";
const cache = resolve(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "cracktro", "a11y");
const stdio = ["ignore", 2, 2]; // Keep setup output out of JSON reports.

function cachedPackage(pin, file, { cacheDir = cache, run = execFileSync } = {}) {
  const dir = join(cacheDir, pin);
  const entry = join("node_modules", pin.split("@")[0], file);
  const path = join(dir, entry);
  if (existsSync(path)) return path;
  mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
  const temp = mkdtempSync(`${dir}-`);
  try {
    console.error(`Installing ${pin} in ${cacheDir}`);
    run("npm", [
      "install", "--prefix", ".", "--no-save", "--package-lock=false", "--ignore-scripts", "--no-audit", "--no-fund", pin,
    ], { cwd: temp, stdio, shell: process.platform === "win32" });
    if (!existsSync(join(temp, entry))) throw new Error(`Installing ${pin} did not provide ${file}.`);
    // Publish only a complete install; another scan may have won the race.
    try { renameSync(temp, dir); } catch (error) {
      if (!existsSync(path)) throw error;
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return path;
}

export function contrastAxePath({ modules = process.env.CRACKTRO_NODE_MODULES || ".", ...setup } = {}) {
  const require = createRequire(resolve(modules, "package.json"));
  try {
    return require.resolve("axe-core/axe.min.js");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    return cachedPackage(AXE, "axe.min.js", setup);
  }
}

export async function contrastBrowser() {
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    if (!error.message.startsWith("Playwright is not available.")) throw error;
  }
  const cachedDriver = () => createRequire(import.meta.url)(cachedPackage(DRIVER, "index.js")).chromium;
  try {
    return await launchBrowser(chromium ?? cachedDriver());
  } catch (error) {
    if (process.env.CHROME_PATH || !error.message.includes("Google Chrome fallback failed:")) throw error;
    // Install the shell matching our pin, not a CLI from the consuming project.
    execFileSync(process.execPath, [cachedPackage(DRIVER, "cli.js"), "install", "chromium", "--only-shell", "--no-remove"], { stdio });
    return launchBrowser(cachedDriver());
  }
}
