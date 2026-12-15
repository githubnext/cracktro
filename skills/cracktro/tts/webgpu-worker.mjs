import { AutoTokenizer, StyleTextToSpeech2Model, Tensor, env } from "./transformers.web.js";
import { phonemize } from "./phonemizer.js";
import { phonemizeWithPunctuation } from "./phonemes.mjs";

async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response;
}

async function run() {
  let adapter;
  try {
    adapter = await navigator.gpu?.requestAdapter();
  } catch (error) {
    return request("./finish", { method: "POST", body: JSON.stringify({ unavailable: true, error: error.message }) });
  }
  if (!adapter || adapter.info.isFallbackAdapter) {
    return request("./finish", { method: "POST", body: JSON.stringify({ unavailable: true, error: "No hardware WebGPU adapter" }) });
  }
  const { engine, clips } = await (await request("./job")).json();
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = new URL("./model/", location.href).href;
  env.useBrowserCache = false;
  env.backends.onnx.wasm.wasmPaths = new URL("./", location.href).href;
  env.backends.onnx.wasm.numThreads = 1;
  const [model, tokenizer] = await Promise.all([
    StyleTextToSpeech2Model.from_pretrained("kokoro", { device: "webgpu", dtype: engine.dtype }),
    AutoTokenizer.from_pretrained("kokoro"),
  ]);
  await request("./ready", { method: "POST" });
  const voices = new Map();
  for (const [i, clip] of clips.entries()) {
    if (!voices.has(clip.voice)) {
      const response = await request(`./model/kokoro/voices/${encodeURIComponent(clip.voice)}.bin`);
      voices.set(clip.voice, new Float32Array(await response.arrayBuffer()));
    }
    const phonemes = await phonemizeWithPunctuation(clip.text, phonemize);
    const { input_ids } = tokenizer(phonemes, { truncation: true });
    const offset = Math.min(509, Math.max(0, input_ids.dims.at(-1) - 2)) * 256;
    const style = voices.get(clip.voice).slice(offset, offset + 256);
    const { waveform } = await model({
      input_ids,
      style: new Tensor("float32", style, [1, 256]),
      speed: new Tensor("float32", [1], [1]),
    });
    const audio = waveform.data;
    if (!audio.every(Number.isFinite) || !audio.some(sample => Math.abs(sample) >= 0.002)) {
      throw new Error(`WebGPU produced invalid or silent audio for turn ${i + 1}`);
    }
    await request(`./clip/${i}`, { method: "POST", body: audio });
  }
  await request("./finish", { method: "POST", body: "{}" });
}

run().catch(async error => {
  await request("./finish", { method: "POST", body: JSON.stringify({ error: error.message }) });
});
