// Run with a scratch directory containing the two STEP exports and occt-import-js.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const scratch = resolve(process.argv[2]);
const occt = await createRequire(resolve(scratch, "import.cjs"))("occt-import-js")();
const revision = "beb02fb2ae1896c27720bb116d2c19c4faeaf682";
const source = `https://github.com/jacdac/jacdac-ddk/tree/${revision}/electronics/deprecated_form_factor/altium_deprecated/module-reference-designs`;
const geometries = {}, objects = [];

async function board(id, name, digest, center, position, scale) {
  const bytes = await readFile(resolve(scratch, `${name}.step`));
  if (createHash("sha256").update(bytes).digest("hex") !== digest) throw Error(`Unexpected export: ${name}`);
  const model = occt.ReadStepFile(bytes, { linearDeflectionType: "absolute_value", linearDeflection: .1, angularDeflection: .75 });
  if (!model.success) throw Error(`Cannot mesh ${name}`);
  const colors = new Map();
  for (const mesh of model.meshes) {
    const points = mesh.attributes.position.array;
    // U2 centre from the button's Pick Place CSV, in millimetres on the underside.
    const u2 = id === "button" && points.every((n, i) => Math.abs(n - [2.3951, 10.2, -2.275][i % 3]) < [1.5, 1.5, .8][i % 3]);
    const [r, g, b] = mesh.color ?? [.78, .78, .78];
    const color = u2 ? "#ffda99" : g > r && g > b ? "#51b884" : b > r ? "#86b3d7" :
      r < .2 ? "#26333c" : r > b ? "#d8b875" : "#deebe7";
    if (!colors.has(color)) {
      const geometry = `${id}-${u2 ? "U2" : colors.size}`;
      colors.set(color, { id: geometry, geometry, color });
      geometries[geometry] = { positions: [], normals: [], indices: [] };
    }
    const group = geometries[colors.get(color).geometry];
    const offset = group.positions.length / 3;
    points.forEach((v, i) => group.positions.push(+(v - center[i % 3]).toFixed(3)));
    mesh.attributes.normal.array.forEach(v => group.normals.push(+v.toFixed(3)));
    mesh.index.array.forEach(i => group.indices.push(i + offset));
  }
  objects.push({ id, position, scale: [scale, scale, scale], children: [...colors.values()] });
}

await board("shield", "JacdacMicroBitShieldLP 29-0.6", "e1a652c13bc685c1b6f86ae365a1cce078727dabfb4b961dcac3e8e37f6a85eb",
  [-31.84, 14.14, 0], [-21, 0, 0], .79);
await board("button", "JacdacButton 10-1.4", "57714353b8e06421992bb43ba73ff389fc26632073ba71f36bd4c53004f3723e",
  [0, 8.25, 0], [24, 0, 0], 1.1);
if (!geometries["button-U2"]) throw Error("Missing PMS150C");
const notice = "Jacdac DDK contributors, CERN-OHL-P-2.0 (see LICENSE-HARDWARE). Modified 2026-12-31 by Cracktro contributors: tessellated, centred, quantized and recolored for display at independent scales.";
await writeFile(new URL("../public/third-party/boards.json", import.meta.url),
  JSON.stringify({ notice, source, geometries, objects }) + "\n");
