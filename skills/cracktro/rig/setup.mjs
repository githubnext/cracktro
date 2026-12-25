import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs, parseEnv } from "node:util";
import { guideFiles } from "./guides.mjs";
import { modelKey } from "./models.mjs";
import { roles } from "../story/model-routing.mjs";

export const RIG_PIN = "v0.1.13";
const RIG_ROOT = ".agents/skills/rig";
const REQUIRED = ["SKILL.md", "rig.ts", "eslint/lint.js", "node_modules/@types/node/package.json",
  "node_modules/@microsoft/copilot-sdk/package.json", "node_modules/typescript/bin/tsc"];
const READY = ["A", "B"];

class SetupError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function rigPin(root = RIG_ROOT) {
  const text = readFileSync(join(root, "SKILL.md"), "utf8").replaceAll("\r\n", "\n");
  return text.match(/^---\n[\s\S]*?^ *github-pinned: *(\S+)/m)?.[1] ?? null;
}

// Missing files are operator provisioning, never something this helper installs.
export function checkInstall(root = RIG_ROOT) {
  if (!existsSync(join(root, "SKILL.md"))) {
    throw new SetupError("missing-install", `Missing ${root}/SKILL.md. Install the pinned Rig ${RIG_PIN} first (setup-install.md).`);
  }
  const pin = rigPin(root);
  if (pin && pin !== RIG_PIN) {
    throw new SetupError("incompatible-rig", `Rig ${pin} is installed; this skill requires ${RIG_PIN}. Don't upgrade mid-run; ask the operator.`);
  }
  for (const file of REQUIRED) {
    if (!existsSync(join(root, file))) {
      throw new SetupError("missing-dependencies",
        `Missing ${root}/${file}. Complete Rig installation and provisioning first (setup-install.md).`);
    }
  }
  return pin;
}

export function createScratch(root = RIG_ROOT) {
  checkInstall(root);
  const rig = realpathSync(root);
  const modules = join(rig, "node_modules");
  const compiler = join(modules, "typescript/bin/tsc");
  const stdio = ["ignore", 2, 2];
  try {
    execFileSync(process.execPath, ["--input-type=module", "-e",
      'await import("@microsoft/copilot-sdk"); await import("./rig.ts")'], { cwd: rig, stdio });
  } catch (error) {
    throw new SetupError("missing-dependencies", `Rig or Copilot SDK imports failed: ${error.message}`);
  }

  const scratch = mkdtempSync(join(tmpdir(), "cracktro-rig-"));
  try {
    for (const dir of ["node_modules", "rig", "story", "paper"]) mkdirSync(join(scratch, dir));
    const link = process.platform === "win32" ? "junction" : "dir";
    symlinkSync(rig, join(scratch, "node_modules/rig"), link);
    symlinkSync(join(modules, "@types"), join(scratch, "node_modules/@types"), link);
    symlinkSync(join(modules, "@microsoft"), join(scratch, "node_modules/@microsoft"), link);
    copyFileSync(new URL("./readonly.mjs", import.meta.url), join(scratch, "readonly.mjs"));
    for (const file of guideFiles) copyFileSync(new URL(`../${file}`, import.meta.url), join(scratch, file));
    const skill = realpathSync(join(import.meta.dirname, ".."));
    const instructions = [];
    for (const file of globSync("**/*.md", {
      cwd: skill,
      exclude: ["**/node_modules/**", "**/fixtures/**", "**/fixture/**", "starter/**/slides.md",
        "starter/**/slides/**", "starter/content/**", "staleness/slide-freshness.md"],
    }).sort()) {
      const path = join(skill, file);
      if (realpathSync(path) !== path) continue;
      const text = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
      const front = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
      const keywords = front?.match(/^ *keywords: *(.+)$/m)?.[1].trim();
      if (keywords) instructions.push([file.replaceAll("\\", "/"), text, keywords]);
    }
    writeFileSync(join(scratch, "rig/instructions.json"), JSON.stringify(instructions));
    for (const file of readdirSync(import.meta.dirname)) {
      if (file.endsWith(".ts") || ["routes.mjs", "packets.mjs", "models.mjs", "guides.mjs", "paper-packet.mjs"].includes(file)) {
        copyFileSync(join(import.meta.dirname, file), join(scratch, "rig", file));
      }
    }
    copyFileSync(new URL("../story/model-routing.mjs", import.meta.url), join(scratch, "story/model-routing.mjs"));
    // Rig moves non-ESM inputs to a temporary .mts file, breaking sibling imports.
    writeFileSync(join(scratch, "package.json"), JSON.stringify({ private: true, type: "module" }));
    writeFileSync(join(scratch, "tsconfig.json"), JSON.stringify({
      compilerOptions: {
        target: "ESNext", module: "NodeNext", allowJs: true, allowImportingTsExtensions: true,
        noEmit: true, skipLibCheck: true, strict: true,
      },
      include: ["rig/*.ts", "story/*.mjs"],
    }));
    const checks = { cwd: scratch, stdio };
    try {
      execFileSync(process.execPath, ["readonly.mjs"], checks);
    } catch (error) {
      throw new SetupError("guard-failed", `readonly.mjs guard failed: ${error.message}`);
    }
    execFileSync(process.execPath, [join(rig, "eslint/lint.js"), "rig"], checks);
    execFileSync(process.execPath, [compiler, "--project", "tsconfig.json"], checks);
  } catch (error) {
    rmSync(scratch, { recursive: true, force: true });
    throw error instanceof SetupError ? error : new SetupError("typecheck-failed", error.message);
  }
  return scratch;
}

// Bind a bootstrap to the exact skill programs and installed Rig it validated.
export function bootstrapFingerprint(root = RIG_ROOT) {
  const hash = createHash("sha256");
  for (const file of readdirSync(import.meta.dirname).sort()) {
    if (/\.(?:ts|mjs)$/.test(file) && !file.endsWith(".test.mjs")) hash.update(file).update(readFileSync(join(import.meta.dirname, file)));
  }
  hash.update(readFileSync(new URL("../story/model-routing.mjs", import.meta.url)));
  hash.update(readFileSync(join(root, "SKILL.md")));
  return hash.digest("hex");
}

function run(command, args, options) {
  const result = spawnSync(command, args, { encoding: "utf8", ...options });
  if (result.error) throw result.error;
  return result;
}

export function checkProbe(stdout) {
  let reply;
  try {
    reply = JSON.parse(stdout.trim().split("\n").at(-1));
  } catch {
    return false;
  }
  const ready = reply?.ready;
  return Array.isArray(ready) && ready.length === READY.length && ready.every((id, i) => id === READY[i]);
}

/**
 * One supported setup path: install check, private scratch, guard, model discovery and the
 * guarded readiness probe. Reuses only a ready bootstrap of the same skill and Rig in `work`.
 */
export function bootstrap({ root = RIG_ROOT, work, env = process.env } = {}, deps = {}) {
  const exec = deps.run ?? run;
  const report = { status: "blocked", rigVersion: null, work: null, guard: "unknown", modelDiscovery: "unknown",
    probe: "unknown", attempts: 0, reused: false };
  try {
    report.rigVersion = (deps.checkInstall ?? checkInstall)(root);
    const fingerprint = (deps.fingerprint ?? bootstrapFingerprint)(root);
    if (work) {
      const stamp = join(work, "bootstrap.json");
      if (!existsSync(stamp)) throw new SetupError("probe-before-setup", `${work} has no completed bootstrap; omit --work to create scratch.`);
      const prior = JSON.parse(readFileSync(stamp, "utf8"));
      if (prior.status === "ready" && prior.fingerprint === fingerprint) {
        return { ...prior, fingerprint: undefined, work: resolve(work), attempts: 0, probeElapsedMs: 0, reused: true };
      }
      throw new SetupError("stale-bootstrap", "Skill or Rig changed since this bootstrap; omit --work to create fresh scratch.");
    }
    report.work = (deps.createScratch ?? createScratch)(root);
    report.guard = "verified";
    const options = { cwd: report.work, env };
    if (!existsSync(join(report.work, "env.sh"))) {
      const models = exec(process.execPath, ["rig/models.mjs"], options);
      if (models.status !== 0) {
        report.modelDiscovery = "failed";
        throw new SetupError("models-unavailable", (models.stderr || models.stdout || "Model discovery failed").trim().split("\n").at(-1));
      }
    }
    const routes = readFileSync(join(report.work, "env.sh"), "utf8");
    report.blockedRoles = routes.split("\n")
      .filter(line => line.startsWith("# BLOCKED:")).map(line => line.replace(/^# BLOCKED: /, ""));
    const model = parseEnv(routes)[modelKey("Layout scout")]?.split(",")[0];
    if (!model) {
      report.modelDiscovery = "failed";
      throw new SetupError("models-unavailable", "Missing Layout scout route for readiness probe.");
    }
    report.modelDiscovery = "passed";
    report.probeRoute = { model, targetEffort: roles["Layout scout"][0].split("/")[1] };
    const server = env.COPILOT_SDK_URI ? [] : ["--server"];
    report.attempts = 1;
    const started = performance.now();
    const probe = exec(process.execPath, ["--import", "./readonly.mjs", "node_modules/rig/run.ts", "rig/ready.ts", ...server],
      { ...options, input: "probe\n" });
    report.probeElapsedMs = Math.round(performance.now() - started);
    if (probe.status !== 0) {
      report.probe = "failed";
      throw new SetupError("inference-failed", (probe.stderr || "Probe failed").trim().split("\n").at(-1));
    }
    if (!checkProbe(probe.stdout)) {
      report.probe = "failed";
      throw new SetupError("probe-mismatch", "Readiness probe returned an unexpected answer.");
    }
    report.probe = "passed";
    report.status = "ready";
    writeFileSync(join(report.work, "bootstrap.json"), JSON.stringify({ ...report, fingerprint }, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  } catch (error) {
    report.status = error.status ?? "blocked";
    report.error = error.message;
  }
  return report;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { bootstrap: { type: "boolean" }, json: { type: "boolean" }, work: { type: "string" } } });
  if (values.bootstrap) {
    const report = bootstrap({ work: values.work });
    console.log(values.json ? JSON.stringify(report) : `${report.status}${report.work ? ` ${report.work}` : ""}${report.error ? `: ${report.error}` : ""}`);
    if (report.status !== "ready") process.exitCode = 1;
  } else {
    if (values.work || values.json) throw new Error("--work and --json require --bootstrap");
    console.log(createScratch());
  }
}
