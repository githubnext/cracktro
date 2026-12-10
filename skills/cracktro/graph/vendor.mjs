#!/usr/bin/env node
// Vendors MSAGL (microsoft/msagljs, @msagl/core, MIT) into engine/msagl.js: one classic script that defines the global
// `msagl` in a window, a Worker (importScripts) or a Node vm context. Decks never load MSAGL from a CDN or npm at run
// time; the scaffold copies this file beside runtime.js (see graph.md).
//
// Run from the skill directory (needs npm and network access; writes engine/msagl.js and engine/msagl-LICENSE.txt):
//   node graph/vendor.mjs            rebuild the vendored files from the pinned versions
//   node graph/vendor.mjs --check    rebuild in memory and fail when the committed files differ
// To upgrade, change MSAGL_VERSION (and ESBUILD_VERSION if needed), run without --check, then run graph/graph.test.mjs.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const MSAGL_PACKAGE = "@msagl/core";
export const MSAGL_VERSION = "1.1.25";
export const ESBUILD_VERSION = "0.28.2";
// MSAGL's own dependencies use version ranges; pin them so a rebuild (and --check) stays byte-for-byte reproducible.
export const PINNED = {
  "linked-list-typescript": "1.0.15", "queue-typescript": "1.0.1", "reliable-random": "0.0.1",
  "stack-typescript": "1.0.4", "typescript-string-operations": "1.6.1",
};
// The API surface engine/graph.js uses. Keep it explicit so the vendored file stays stable across rebuilds.
export const EXPORTS = [
  "Graph", "Node", "Edge", "Label", "GeomGraph", "GeomNode", "GeomEdge", "GeomLabel", "Arrowhead",
  "CurveFactory", "Point", "Size", "Rectangle", "Curve", "LineSegment", "BezierSeg", "Ellipse", "Polyline",
  "layoutGeomGraph", "routeEdges", "pageRank", "SugiyamaLayoutSettings", "MdsLayoutSettings", "FastIncrementalLayoutSettings",
  "EdgeRoutingMode", "LayerDirectionEnum", "CancelToken",
];

const HERE = dirname(fileURLToPath(import.meta.url));
export const OUT = join(HERE, "..", "engine", "msagl.js");
export const LICENSE_OUT = join(HERE, "..", "engine", "msagl-LICENSE.txt");

/** Reads the `// msagl-vendor: {...}` provenance line from a vendored file. */
export function provenance(/** @type {string} */ text) {
  const m = /^\/\/ msagl-vendor: (\{.*\})$/m.exec(text);
  return m ? JSON.parse(m[1]) : null;
}

const findLicense = (/** @type {string} */ dir) =>
  readdirSync(dir).find(f => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));

async function build() {
  const work = mkdtempSync(join(tmpdir(), "cracktro-msagl-"));
  try {
    writeFileSync(join(work, "package.json"), JSON.stringify({
      name: "cracktro-msagl-vendor", private: true, type: "module",
      dependencies: { [MSAGL_PACKAGE]: MSAGL_VERSION, esbuild: ESBUILD_VERSION }, overrides: PINNED,
    }));
    execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: work, stdio: "inherit" });
    writeFileSync(join(work, "entry.js"), `export { ${EXPORTS.join(", ")} } from "${MSAGL_PACKAGE}";\n`);
    const esbuild = await import(pathToFileURL(join(work, "node_modules", "esbuild", "lib", "main.js")).href);
    const result = await esbuild.build({
      entryPoints: [join(work, "entry.js")], bundle: true, write: false, metafile: true, format: "iife",
      globalName: "msagl", minify: true, target: "es2018", legalComments: "none", platform: "neutral",
      mainFields: ["module", "main"], charset: "utf8",
      // MSAGL times its routers with console.time; keep worker and Node output quiet.
      pure: ["console.time", "console.timeEnd", "console.log"],
    });
    const body = result.outputFiles[0].text;

    // Every package that contributed code, with its license text.
    const packages = new Map();
    for (const input of Object.keys(result.metafile.inputs)) {
      const m = /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(input);
      if (m && !packages.has(m[1])) packages.set(m[1], join(work, "node_modules", m[1]));
    }
    const lock = JSON.parse(readFileSync(join(work, "package-lock.json"), "utf8"));
    const sections = [];
    const list = [];
    for (const [name, dir] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      const file = findLicense(dir);
      let text = file ? readFileSync(join(dir, file), "utf8") : "";
      // @msagl/core ships without a LICENSE file; take the repository's LICENSE at the published commit.
      if (!text && pkg.gitHead && /microsoft\/msagljs/.test(JSON.stringify(pkg.repository))) {
        text = execFileSync("curl", ["-fsSL", `https://raw.githubusercontent.com/microsoft/msagljs/${pkg.gitHead}/LICENSE`], { encoding: "utf8" });
      }
      if (!text.trim()) throw new Error(`no license text for ${name}`);
      const license = pkg.license || (/Apache License/.test(text) ? "Apache-2.0" : /MIT License/.test(text) ? "MIT" : "");
      if (!license) throw new Error(`unknown license for ${name}`);
      const integrity = lock.packages?.[`node_modules/${name}`]?.integrity || "";
      if (name !== MSAGL_PACKAGE && PINNED[name] !== pkg.version) throw new Error(`pin ${name}@${pkg.version} in PINNED`);
      list.push({ name, version: pkg.version, license, integrity });
      const lines = text.replace(/^\s*\n|\s+$/g, "").split("\n");
      const indent = Math.min(...lines.filter(l => l.trim()).map(l => /^ */.exec(l)[0].length));
      const commit = pkg.gitHead ? `, commit ${pkg.gitHead}` : "";
      sections.push(`${"=".repeat(78)}\n${name}@${pkg.version} (${license})${commit}\n${integrity}\n${"=".repeat(78)}\n\n${lines.map(l => l.slice(indent)).join("\n")}\n`);
    }
    const core = list.find(p => p.name === MSAGL_PACKAGE);
    if (!core || core.version !== MSAGL_VERSION) throw new Error(`expected ${MSAGL_PACKAGE}@${MSAGL_VERSION} in the bundle`);

    const license = `Third-party code vendored into engine/msagl.js by graph/vendor.mjs (do not edit).\n\n${sections.join("\n")}`;
    const meta = {
      package: MSAGL_PACKAGE, version: MSAGL_VERSION, esbuild: ESBUILD_VERSION,
      bundled: list.map(p => `${p.name}@${p.version} ${p.license}`), sha256: createHash("sha256").update(body).digest("hex"),
    };
    const header = [
      `// ${MSAGL_PACKAGE} ${MSAGL_VERSION} (MSAGL, https://github.com/microsoft/msagljs), vendored for Cracktro graphs (graph.md).`,
      "// Generated by graph/vendor.mjs; do not edit. Licenses and notices: msagl-LICENSE.txt.",
      "// Defines the global `msagl` (window, Worker or Node vm); never load MSAGL from a CDN.",
      `// msagl-vendor: ${JSON.stringify(meta)}`,
      "/* eslint-disable */",
      "",
    ].join("\n");
    return { script: header + body, license, meta };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes("--check");
  const { script, license, meta } = await build();
  if (check) {
    const same = existsSync(OUT) && readFileSync(OUT, "utf8") === script
      && existsSync(LICENSE_OUT) && readFileSync(LICENSE_OUT, "utf8") === license;
    if (!same) {
      console.error("cracktro: engine/msagl.js or engine/msagl-LICENSE.txt differs from a fresh vendor build; run node graph/vendor.mjs");
      process.exit(1);
    }
    console.log(`cracktro: vendored ${MSAGL_PACKAGE}@${MSAGL_VERSION} is reproducible`);
  } else {
    writeFileSync(OUT, script);
    writeFileSync(LICENSE_OUT, license);
    console.log(JSON.stringify({ ...meta, bytes: script.length }));
  }
}
