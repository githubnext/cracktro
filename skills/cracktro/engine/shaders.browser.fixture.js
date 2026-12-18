import { loadShaderLayer } from "./shaders.js";

async function exercise() {
  const host = document.querySelector("#host");
  const shader = "./test.frag";
  const layer = await loadShaderLayer(host, shader);
  const canvas = host.querySelector("canvas");
  const snapshot = document.createElement("canvas").getContext("2d");
  const pixel = source => {
    snapshot.clearRect(0, 0, 1, 1);
    snapshot.drawImage(source, 0, 0);
    return [...snapshot.getImageData(0, 0, 1, 1).data];
  };
  let color, cleared, size;
  try {
    layer.draw(0.5, { u_tint: [0.25, 1], u_time: 1 });
    const bitmap = await createImageBitmap(await new Promise(resolve => canvas.toBlob(resolve)));
    color = pixel(bitmap);
    bitmap.close();
    size = [canvas.width, canvas.height];
    layer.draw(1);
    cleared = pixel(canvas);
  } finally {
    layer.dispose();
  }
  const rejection = async (source, options) => {
    try { await loadShaderLayer(host, source, options); }
    catch (error) { return `${error.name}: ${error.message}`; }
    throw new Error("Expected shader load to reject");
  };
  const compileError = await rejection("./bad.frag");
  const originError = await rejection("https://example.invalid/test.frag");
  const abortError = await rejection(shader, { signal: AbortSignal.abort() });

  const getContext = HTMLCanvasElement.prototype.getContext;
  let unavailable;
  try {
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return type === "webgl" ? null : getContext.call(this, type, options);
    };
    unavailable = await loadShaderLayer(host, shader) === null;
  } finally {
    HTMLCanvasElement.prototype.getContext = getContext;
  }
  return { color, cleared, size, compileError, originError, abortError, unavailable,
    ariaHidden: canvas.getAttribute("aria-hidden"), children: [...host.children].map(element => element.textContent) };
}

const result = document.querySelector("#result");
exercise().then(
  value => { result.dataset.result = JSON.stringify(value); },
  error => { result.dataset.result = JSON.stringify({ error: String(error) }); },
);
