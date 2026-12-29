const result = document.getElementById("result");

async function retryExport() {
  const { h, create, image } = CracktroDeck;
  window.CracktroImages = { assets: ["generated", "ai-edited", "authentic"].map(source => ({
    id: source, source, path: "stripes.png", width: 2, height: 1, alt: "Red and green stripes",
  })) };
  const frame = image("generated", { width: 400, height: 400, focal: [1, .5] });
  frame.style.cssText += ";position:absolute;left:200px;top:200px";
  const getBadge = el => el.querySelector("[data-ct-disclosure]");
  document.head.append(h("style", {}, "[data-ct-disclosure]{display:none!important;opacity:0!important;color:transparent!important}"));
  getBadge(frame).remove();
  create({
    type: {
      sans: '"Mona Sans", sans-serif', mono: '"Monaspace Neon", monospace',
      faces: [
        { family: "Mona Sans", src: "fonts/MonaSansVF.woff2", weight: "200 900" },
        { family: "Monaspace Neon", src: "fonts/MonaspaceNeonVF.woff", weight: "200 800" },
      ],
    },
    slides: [{ id: "one", group: "one", el: h("section", { class: "slide" }, h("h1", {}, "One"), h("code", {}, "mono"), frame) }],
    captions: { reading: { one: { bibliography: [
      { ref: "paper", role: "supporting", record: { title: "An exported reference" } },
    ] } } },
  });
  await CracktroDeck.deck().whenSettled();
  const labels = [frame, image("ai-edited", { width: 400, height: 400 }), image("authentic", { width: 400, height: 400 })]
    .map(el => getBadge(el)?.textContent ?? null);
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
  const dialog = document.querySelector("dialog.cr-shr");
  dialog.querySelector('input[value="pdf"]').click();
  const download = [...dialog.querySelectorAll("button")].find(b => b.textContent === "Download PDF");
  const status = dialog.querySelector(".cr-shr-pdf-s");
  const runExport = () => new Promise(done => {
    const observer = new MutationObserver(() => {
      if (!download.disabled) {
        observer.disconnect();
        done(status.textContent);
      }
    });
    observer.observe(download, { attributes: true, attributeFilter: ["disabled"] });
    download.click();
  });
  const fetchAsset = window.fetch;
  let missing, missingFont;
  try {
    window.fetch = (url, ...args) => String(url).endsWith("/MonaSansVF.woff2") ? Promise.resolve(new Response(null, { status: 404 })) : fetchAsset(url, ...args);
    missingFont = await runExport();
    window.fetch = (url, ...args) => String(url).endsWith("/stripes.png") ? Promise.resolve(new Response(null, { status: 404 })) : fetchAsset(url, ...args);
    missing = await runExport();
  } finally {
    window.fetch = fetchAsset;
  }
  const decode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function () {
    if (!this.src.startsWith("data:image/svg+xml")) return decode.call(this);
    // The error event has already passed by the time decode rejects.
    const failed = new Promise(done => this.addEventListener("error", done, { once: true }));
    this.src = "data:image/svg+xml,broken";
    await failed;
    throw new Error("decode failed");
  };
  let failure;
  try {
    failure = await runExport();
  } finally {
    HTMLImageElement.prototype.decode = decode;
  }
  let file;
  document.addEventListener("click", event => {
    if (event.target.matches("a[download]")) {
      event.preventDefault();
      file = fetch(event.target.href).then(response => response.arrayBuffer());
    }
  });
  const retry = await runExport();
  // Inspect the JPEG actually downloaded, not just the live DOM or the SVG clone.
  const bytes = await file;
  const pdf = new TextDecoder("latin1").decode(bytes);
  const pages = await Promise.all([...pdf.matchAll(/\/DCTDecode \/Length (\d+) >>\nstream\n/g)].map(match => {
    const start = match.index + match[0].length;
    return createImageBitmap(new Blob([bytes.slice(start, start + Number(match[1]))], { type: "image/jpeg" }));
  }));
  const [page, bibliography, ontology] = pages;
  const ctx = h("canvas", { width: 400, height: 400 }).getContext("2d");
  ctx.drawImage(page, -200, -200);
  const green = ctx.getImageData(200, 200, 1, 1).data[1];
  const ink = ctx.getImageData(212, 8, 180, 40).data;
  let white = 0, dark = 0;
  for (let i = 0; i < ink.length; i += 4) {
    if (Math.min(ink[i], ink[i + 1], ink[i + 2]) > 220) white++;
    if (Math.max(ink[i], ink[i + 1], ink[i + 2]) < 45) dark++;
  }
  const fonts = new Map([...pdf.matchAll(/\/(MonaSans|MonaspaceNeon) (\d+) 0 R/g)].map(([, key, id]) => [key, id]));
  for (const [key, id] of fonts) {
    const object = n => pdf.slice(pdf.indexOf(`\n${n} 0 obj\n`) + 1);
    const descriptor = /\/FontDescriptor (\d+) 0 R/.exec(object(id))[1];
    const program = /\/FontFile2 (\d+) 0 R/.exec(object(descriptor))[1];
    const stream = object(program);
    const header = /^\d+ 0 obj\n<< \/Length (\d+) \/Length1 (\d+) \/Filter \/FlateDecode >>\nstream\n/.exec(stream);
    const offset = pdf.length - stream.length + header[0].length;
    const data = new Blob([bytes.slice(offset, offset + Number(header[1]))]);
    const ttf = await new Response(data.stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
    if (ttf.byteLength !== Number(header[2])) throw new Error(`Incorrect font length for ${key}`);
    await new FontFace(key, ttf).load();
  }
  const snapshot = h("canvas", { width: 480, height: 270 }).getContext("2d");
  function countPixels(image, top, height, predicate) {
    if (!image) return 0;
    snapshot.drawImage(image, 0, 0, 480, 270);
    const pixels = snapshot.getImageData(0, top, 480, height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) if (predicate(pixels[i], pixels[i + 1], pixels[i + 2])) count++;
    return count;
  }
  const referenceInk = countPixels(bibliography, 23, 55, (r, g, b) => Math.max(r, g, b) < 70);
  const referencePaper = countPixels(bibliography, 23, 55, (r, g, b) => Math.min(r, g, b) > 240);
  const graphInk = countPixels(ontology, 50, 170, (r, g, b) => Math.min(r, g, b) > 100);
  return { missing, missingFont, fonts: [...fonts.keys()], failure, retry, labels, green, white, dark,
    pages: pages.length, referenceInk, referencePaper, graphInk };
}

async function run() {
  // Some embedded WebKit views never navigate to about:srcdoc or fire load.
  Object.defineProperty(HTMLIFrameElement.prototype, "srcdoc", { set() {} });
  document.addEventListener("load", event => {
    if (event.target instanceof HTMLIFrameElement) event.stopImmediatePropagation();
  }, true);
  const url = new URL("/pdf-picture.svg?source=pdf-test&asset=solid", location.href).href;
  const stage = document.createElement("div");
  stage.id = "pdf-stage";
  stage.style.cssText = "position:relative;width:64px;height:64px;margin:0;background:#000";
  const pseudoStyle = document.createElement("style");
  pseudoStyle.textContent = "div{border-radius:3px} #pdf-stage::before{content:' ';position:absolute;left:48px;top:48px;width:8px;height:8px;background:#1f883d}";
  document.head.append(pseudoStyle);

  const background = document.createElement("div");
  background.id = "pdf-background";
  background.style.cssText = `width:16px;height:16px;background-image:url("${url}");background-size:16px 16px`;
  const image = document.createElement("img");
  image.id = "pdf-image";
  image.src = url;
  image.style.cssText = "position:absolute;left:24px;top:0;width:16px;height:16px;display:block";
  const literal = document.createElement("span");
  literal.id = "pdf-literal";
  literal.textContent = url;
  literal.style.cssText = "position:absolute;left:0;top:80px;color:#fff";
  const select = document.createElement("select");
  select.id = "pdf-select";
  select.style.cssText = "position:absolute;left:0;top:96px";
  for (const value of ["1", "4"]) select.append(new Option(value, value));
  select.value = "4";
  stage.append(background, image, literal, select);
  for (const type of ["checkbox", "radio"]) {
    for (const initial of [false, true]) {
      const input = document.createElement("input");
      input.type = type;
      input.defaultChecked = initial;
      input.checked = !initial;
      input.style.cssText = "position:absolute;left:0;top:120px";
      stage.append(input);
    }
  }
  document.body.append(stage);

  let compatMode;
  const computed = window.getComputedStyle;
  window.getComputedStyle = (el, pseudo) => {
    if (el.getRootNode() instanceof ShadowRoot) compatMode = el.ownerDocument.compatMode;
    return computed(el, pseudo);
  };
  const picture = await CracktroPdf.picture(stage, { width: 64, height: 64 });
  window.getComputedStyle = computed;
  const svg = decodeURIComponent(picture.src.slice(picture.src.indexOf(",") + 1));
  const output = new DOMParser().parseFromString(svg, "image/svg+xml");
  const rendered = new Image();
  rendered.src = picture.src;
  await rendered.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  context.drawImage(rendered, 0, 0);
  const pixel = (x, y) => [...context.getImageData(x, y, 1, 1).data];

  result.dataset.result = JSON.stringify({
    url,
    compatMode,
    stageStyle: output.querySelector("#pdf-stage").getAttribute("style"),
    literal: output.querySelector("#pdf-literal").textContent,
    selected: [...output.querySelectorAll("#pdf-select option[selected]")].map(option => option.getAttribute("value")),
    checked: [...output.querySelectorAll("#pdf-stage input")].map(input => input.hasAttribute("checked")),
    imageSrc: output.querySelector("#pdf-image").getAttribute("src"),
    backgroundImage: output.querySelector("#pdf-background").getAttribute("style"),
    backgroundPixel: pixel(8, 8),
    imagePixel: pixel(32, 8),
    pseudoPixel: pixel(52, 52),
    ...await retryExport(),
  });
  result.dataset.status = "done";
}

run().catch(error => {
  result.dataset.result = error.stack || error.message;
  result.dataset.status = "error";
});
