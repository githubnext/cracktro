import { decodeVox, packCells, packDense } from "./voxel-bricks.js";

async function pack({ layout, source, maxMaterial }) {
  if (source.type === "cells") return packCells(layout, maxMaterial, source.data);
  if (source.type === "dense") return packDense(layout, maxMaterial, source.data);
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
    self.postMessage({ result }, [result.pages.buffer, result.macros.buffer, result.data.buffer]);
  } catch (error) {
    self.postMessage({ error: `${data.id}: ${error.message}` });
  }
};
