import { decodeVox, generatedPages, packCells, packDense } from "./voxel-bricks.js";

async function pack({ layout, source, maxMaterial }) {
  if (source.type === "cells") return packCells(layout, maxMaterial, source.data);
  if (source.type === "dense") return packDense(layout, maxMaterial, source.data);
  if (source.type === "generator") return generatedPages(layout, source.data);
  if (source.type !== "asset") throw new TypeError("Unknown voxel source");
  const url = new URL(source.url);
  if (url.origin !== self.location.origin || !/^https?:$/.test(url.protocol)) throw new Error("Expected same-origin .vox");
  const response = await fetch(url, { mode: "same-origin", redirect: "error" });
  if (!response.ok) throw new Error(`Cannot load ${url.pathname}: HTTP ${response.status}`);
  return decodeVox(await response.arrayBuffer(), layout, maxMaterial);
}

self.onmessage = async ({ data }) => {
  try {
    const result = await pack(data);
    const buffers = [result.pages.buffer, result.macros.buffer, result.data.buffer];
    if (result.keys) buffers.push(result.keys.buffer);
    self.postMessage({ result }, buffers);
  } catch (error) {
    self.postMessage({ error: `${data.id}: ${error.message}` });
  }
};
