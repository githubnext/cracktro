import { readFile, lstat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { loadedSlideIds } from "../../../skills/cracktro/scaffold.mjs";
import { startPreview } from "../../../skills/cracktro/serve.mjs";
import manifest from "./extension.json" with { type: "json" };

const demo = fileURLToPath(new URL("../../../demo", import.meta.url));

export function deckCanvas(CanvasError, dir = demo) {
  const previews = new Map();
  const [declaration] = manifest.canvases;
  async function slides() {
    try {
      if (!(await lstat(dir)).isDirectory() || !(await lstat(join(dir, "index.html"))).isFile())
        throw new CanvasError("invalid_deck", "Expected a demo directory with a regular index.html.");
      return loadedSlideIds(await readFile(join(dir, "index.html"), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      throw new CanvasError("missing_deck", "Run node skills/cracktro/scaffold.mjs --with statistics before opening the deck.");
    }
  }
  return {
    ...declaration,
    actions: [{ ...declaration.actions[0], handler: slides }],
    async open({ instanceId, input }) {
      const ids = await slides();
      const slide = input?.slide ?? ids[0];
      if (!ids.includes(slide)) throw new CanvasError("unknown_slide", "Choose a loaded slide ID or omit slide to start at the beginning.");
      if (!previews.has(instanceId)) {
        const pending = startPreview({ dir, serve: dir, port: 0 });
        previews.set(instanceId, pending);
        pending.catch(() => previews.delete(instanceId));
      }
      const { url } = await previews.get(instanceId);
      return { title: "Cracktro", url: `${url}#${encodeURIComponent(slide)}`, status: `${ids.length} slides` };
    },
    async onClose({ instanceId }) {
      const pending = previews.get(instanceId);
      if (!pending) return;
      previews.delete(instanceId);
      const { server } = await pending;
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    },
  };
}
