import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { guideFiles } from "./guides.mjs";

const root = ".agents/skills/rig";
for (const file of ["SKILL.md", "rig.ts", "eslint/lint.js", "node_modules/@types/node/package.json",
  "node_modules/@microsoft/copilot-sdk/package.json", "node_modules/typescript/bin/tsc"]) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing ${root}/${file}. Complete Rig installation and provisioning first (setup-install.md).`);
  }
}
const rig = realpathSync(root);
const modules = join(rig, "node_modules");
const compiler = join(modules, "typescript/bin/tsc");
const stdio = ["ignore", 2, 2];
execFileSync(process.execPath, ["--input-type=module", "-e",
  'await import("@microsoft/copilot-sdk"); await import("./rig.ts")'], { cwd: rig, stdio });

const scratch = mkdtempSync(join(tmpdir(), "cracktro-rig-"));
try {
  for (const dir of ["node_modules", "rig", "story"]) mkdirSync(join(scratch, dir));
  const link = process.platform === "win32" ? "junction" : "dir";
  symlinkSync(rig, join(scratch, "node_modules/rig"), link);
  symlinkSync(join(modules, "@types"), join(scratch, "node_modules/@types"), link);
  symlinkSync(join(modules, "@microsoft"), join(scratch, "node_modules/@microsoft"), link);
  copyFileSync(new URL("./readonly.mjs", import.meta.url), join(scratch, "readonly.mjs"));
  for (const file of guideFiles) copyFileSync(new URL(`../${file}`, import.meta.url), join(scratch, file));
  for (const file of readdirSync(import.meta.dirname)) {
    if (file.endsWith(".ts") || ["routes.mjs", "packets.mjs", "models.mjs", "guides.mjs"].includes(file)) {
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
  execFileSync(process.execPath, ["readonly.mjs"], checks);
  execFileSync(process.execPath, [join(rig, "eslint/lint.js"), "rig"], checks);
  execFileSync(process.execPath, [compiler, "--project", "tsconfig.json"], checks);
} catch (error) {
  rmSync(scratch, { recursive: true, force: true });
  throw error;
}
console.log(scratch);
