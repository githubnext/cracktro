// Chrome waits for load before --dump-dom. Keep only the histogram in the output.
window.addEventListener("load", () => {
  const bins = new Map();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const output = document.querySelector("output");
  const images = Array.from(document.images);
  for (const image of images) image.remove();
  for (const [index, image] of images.entries()) {
    const { naturalWidth: w, naturalHeight: h } = image;
    if (!w || !h) {
      output.textContent = JSON.stringify({ failed: index });
      return;
    }
    const scale = Math.min(1, 512 / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      // Group JPEG noise by high nibbles, but keep the exact RGB for solid fills.
      const key = ((data[i] >> 4) << 8) | (data[i + 1] & 240) | (data[i + 2] >> 4);
      if (!bins.has(key)) bins.set(key, { sum: [0, 0, 0], n: 0 });
      const bin = bins.get(key);
      for (let c = 0; c < 3; c++) bin.sum[c] += data[i + c];
      bin.n++;
    }
  }
  const pixels = Array.from(bins.values(), ({ sum, n }) => [
    "#" + sum.map(v => Math.round(v / n).toString(16).padStart(2, "0")).join(""), n,
  ]);
  output.textContent = JSON.stringify({ pixels });
});
