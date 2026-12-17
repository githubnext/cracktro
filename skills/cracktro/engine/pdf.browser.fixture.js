const result = document.getElementById("result");

async function run() {
  const url = new URL("/pdf-picture.svg?source=pdf-test&asset=solid", location.href).href;
  const stage = document.createElement("div");
  stage.id = "pdf-stage";
  stage.style.cssText = "position:relative;width:64px;height:64px;margin:0;background:#000";
  const pseudoStyle = document.createElement("style");
  pseudoStyle.textContent = "#pdf-stage::before{content:' ';position:absolute;left:48px;top:48px;width:8px;height:8px;background:#1f883d}";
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

  const picture = await CracktroPdf.picture(stage, { width: 64, height: 64 });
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
  const frame = [...document.querySelectorAll("iframe")].find(el => el.getAttribute("aria-hidden") === "true");

  result.dataset.result = JSON.stringify({
    url,
    compatMode: frame.contentDocument.compatMode,
    literal: output.querySelector("#pdf-literal").textContent,
    imageSrc: output.querySelector("#pdf-image").getAttribute("src"),
    backgroundImage: output.querySelector("#pdf-background").getAttribute("style"),
    backgroundPixel: pixel(8, 8),
    imagePixel: pixel(32, 8),
    pseudoPixel: pixel(52, 52),
  });
  result.dataset.status = "done";
}

run().catch(error => {
  result.dataset.result = error.stack || error.message;
  result.dataset.status = "error";
});
