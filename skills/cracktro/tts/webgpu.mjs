import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, rename, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";

export class WebGpuUnavailable extends Error {}

const source = name => fileURLToPath(new URL(name, import.meta.url));
const wasm = "ort-wasm-simd-threaded.jsep";
const modelRoute = "model/kokoro/";

async function cacheAsset(url, file) {
  try {
    await access(file);
    return file;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomUUID()}.part`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(600_000) });
    if (!response.ok || !response.body) throw new Error(`Cannot fetch ${url}: HTTP ${response.status}`);
    await pipeline(response.body, createWriteStream(tmp, { flags: "wx", mode: 0o600 }));
    await rename(tmp, file);
    return file;
  } finally {
    await rm(tmp, { force: true });
  }
}

async function readBody(req, max) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > max) throw new Error("WebGPU response exceeded the size limit");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, bytes);
}

export async function synthesizeWebGpu({ engine, clips, deps, modelCache, chromePath, onReady, onClip }) {
  const chrome = findChrome(chromePath);
  if (!chrome) throw new WebGpuUnavailable("No Chrome/Chromium found; pass --chrome or set CHROME_PATH.");
  const transformerDist = join(deps, "node_modules", "@huggingface", "transformers", "dist");
  const files = new Map([
    ["", [source("webgpu.html"), "text/html"]],
    ["webgpu-worker.mjs", [source("webgpu-worker.mjs"), "text/javascript"]],
    ["phonemes.mjs", [source("phonemes.mjs"), "text/javascript"]],
    ["transformers.web.js", [join(deps, "transformers.web.js"), "text/javascript"]],
    ["phonemizer.js", [join(deps, "node_modules", "phonemizer", "dist", "phonemizer.js"), "text/javascript"]],
    [`${wasm}.mjs`, [join(transformerDist, `${wasm}.mjs`), "text/javascript"]],
    [`${wasm}.wasm`, [join(transformerDist, `${wasm}.wasm`), "application/wasm"]],
  ]);
  const assets = new Set([
    "config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model.onnx",
    ...clips.map(c => `voices/${c.voice}.bin`),
  ]);
  for (const [file] of files.values()) await access(file);

  const token = `/${randomUUID()}/`;
  const completed = new Set();
  const result = Promise.withResolvers();
  // The result may arrive while the CDP navigation command is still finishing.
  result.promise.catch(() => {});
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.host !== `127.0.0.1:${server.address().port}` || !req.url?.startsWith(token)) {
        return res.writeHead(404).end();
      }
      const path = req.url.slice(token.length);
      if (req.method === "GET") {
        if (path === "job") return res.setHeader("Content-Type", "application/json").end(JSON.stringify({ engine, clips }));
        let file = files.get(path);
        const asset = path.startsWith(modelRoute) && path.slice(modelRoute.length);
        if (!file && assets.has(asset)) {
          const url = `https://huggingface.co/${engine.model}/resolve/${engine.revision}/${asset}`;
          file = [await cacheAsset(url, join(modelCache, engine.revision, asset)), "application/octet-stream"];
        }
        if (!file) return res.writeHead(404).end();
        res.writeHead(200, {
          "Content-Type": file[1],
          "Content-Security-Policy": "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'",
        });
        await pipeline(createReadStream(file[0]), res);
      } else if (req.method === "POST") {
        const match = /^clip\/(\d+)$/.exec(path);
        const index = match ? Number(match[1]) : -1;
        if (path === "ready") {
          onReady();
          res.writeHead(204).end();
        } else if (clips[index] && !completed.has(index)) {
          const samples = await readBody(req, 60 * engine.sampleRate * 4);
          if (!samples.length || samples.length % 4) throw new Error("WebGPU produced invalid float32 audio");
          onClip(clips[index], samples);
          completed.add(index);
          res.writeHead(204).end();
        } else if (path === "finish") {
          const status = JSON.parse(await readBody(req, 4096));
          res.writeHead(204).end();
          if (status.unavailable) result.reject(new WebGpuUnavailable(status.error));
          else if (status.error) result.reject(new Error(status.error));
          else if (completed.size !== clips.length) result.reject(new Error("WebGPU finished without all audio clips"));
          else result.resolve();
        } else res.writeHead(404).end();
      } else res.writeHead(405).end();
    } catch (error) {
      if (!res.headersSent) res.writeHead(500).end();
      else res.destroy();
      result.reject(error);
    }
  });
  await new Promise((ok, fail) => {
    server.once("error", fail);
    server.listen(0, "127.0.0.1", ok);
  });
  const timeout = setTimeout(() => result.reject(new Error("WebGPU voice generation timed out")), 15 * 60_000);
  let browser;
  try {
    browser = launch(chrome, []);
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    browser.on(event => {
      if (event.sessionId !== sessionId || event.method !== "Runtime.exceptionThrown") return;
      const { exception, text } = event.params.exceptionDetails;
      result.reject(new Error(exception?.description || text));
    });
    await browser.send("Runtime.enable", {}, sessionId);
    await browser.send("Page.enable", {}, sessionId);
    const { errorText } = await browser.send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${token}` }, sessionId);
    if (errorText) throw new Error(errorText);
    await result.promise;
  } finally {
    clearTimeout(timeout);
    await browser?.close();
    server.close();
    server.closeAllConnections();
  }
}
