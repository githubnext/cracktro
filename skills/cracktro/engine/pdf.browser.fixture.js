const result = document.getElementById("result");

async function retryExport() {
  const { h, create } = CracktroDeck;
  create({ slides: [{ id: "one", group: "one", el: h("section", { class: "slide" }, h("h1", {}, "One")) }] });
  await CracktroDeck.deck().whenSettled();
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
      file = fetch(event.target.href).then(response => response.text());
    }
  });
  const retry = await runExport();
  return { failure, retry, onePage: /\/Type \/Pages .*\/Count 1\b/.test(await file) };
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
  stage.append(background, image, literal);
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
