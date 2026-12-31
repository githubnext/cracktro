import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { captureSlides, launchBrowser, loadPlaywright, screenshotURL } from "../verify/shoot.mjs";
import { serve, TEST_STORAGE_ARGS } from "../perf/perf.mjs";
import { focusOrderFindings } from "../a11y/lint-axe.mjs";
import { starterDeck, starterSlideFiles } from "../scaffold.mjs";
import { renderImages } from "../build/images.js";
import { stampRuntime } from "../release.mjs";
import { startPreview } from "../serve.mjs";
import { miningScript } from "../live-data.mjs";

const runtime = readFileSync(new URL("./runtime.js", import.meta.url), "utf8");
const pdf = readFileSync(new URL("./pdf.js", import.meta.url), "utf8");
const html = `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
<div id="cracktro-loader">Loading</div>
<script type="module">window.errors=[];addEventListener("error",e=>errors.push(e.message));window.settledEvents=[];addEventListener("cracktro:settled",e=>settledEvents.push(e.detail));window.warns=[];window.frameEvents=[];window.frameDisposals=[];const warn=console.warn;console.warn=(...a)=>{warns.push(a.join(" "));warn(...a)};</script>
<script type="module">
const mockWebMcp = new URLSearchParams(location.search).get("webmcp");
if (mockWebMcp) {
  window.webMcpTools = new Map();
  Object.defineProperty(document, "modelContext", {
    value: mockWebMcp === "unavailable" ? undefined : {
      async registerTool(tool) {
        if (mockWebMcp === "reject" && tool.name === "cracktro_get_state") throw new Error("Registration denied");
        webMcpTools.set(tool.name, tool);
      },
    },
  });
}
</script>
<script type="module" src="/runtime.js"></script><script type="module">
const {h,s,aw,evidence}=CracktroDeck;
window.step=0;
let until=0;
const first=window.first={
  id:"first",group:"dark",el:h("section",{class:"slide fixture"},
    h("h1",{},location.search.includes("band=")?"A long slide heading tells you what the slide demonstrates":"Fixture"),
    h("div",{class:"kicker",style:{color:"var(--ink)"}},"Generic topic"),h("div",{class:"dots"},"Deck dots"),
    h("div",{class:"notes"},"Deck notes"),h("div",{class:"progress"},"Deck progress"),
    h("div",{class:"snapshot-patch",style:{position:"absolute",left:"1200px",top:"650px",width:"150px",height:"150px",background:"rgb(0, 0, 255)"}}),
    h("div",{class:"viewport-probe"},"Viewport"),
    h("b",{class:"keep"},"Kept"),h("b",{class:"inl",style:{color:"#79c0ff",border:"1px solid rgba(240, 246, 252, 0.5)"}},"Inline"),
    h("div",{class:"mix-bg",style:{background:"color-mix(in srgb, var(--tan), #0d1117)"}}),
    h("div",{class:"gradient-bg"}),
    s("svg",{class:"fm-svg",viewBox:"0 0 4 4",stroke:"var(--plot)"},
      s("rect",{class:"svgfill",width:4,height:4,fill:"#f0f6fc"}),
      s("circle",{class:"svgpoint",cx:2,cy:2,r:1,fill:"var(--missing, var(--plot))",stroke:"light-dark(#123456, #abcdef)"})),
    aw.svg({viewBox:"0 0 520 150"},aw.pill({x:100,y:75,w:160,label:"Helper"}),aw.box({id:"tipBox",x:320,y:75,icon:"pr",tooltip:{title:"Pull request <draft>",text:"Line one\\nLine two"}}),aw.box({id:"evBox",x:450,y:75,icon:"issue",evidence:{kind:"issue",title:"Node evidence",href:"https://github.com/acme/demo/issues/2",first:1,lines:["Node excerpt"]}})),
    evidence({kind:"issue",title:"Fixture evidence",href:"https://github.com/acme/demo/issues/1",first:1,lines:["A bundled excerpt"]})),
  enter(dir){step=dir<0?2:0;until=0;this.el.querySelector(".snapshot-patch").style.background="blue"},onNext(){if(this!==first)throw Error("Lost slide receiver");if(step>=2)return false;step++;this.el.querySelector(".snapshot-patch").style.background=step===1?"red":"lime";until=performance.now()+80;return true},
  onPrev(){if(!step)return false;step--;return true},steps:()=>[step,2],
  remaining:()=>Math.max(0,until-performance.now()),
  still(){step=2;until=0}
};
if(new URLSearchParams(location.search).has("worker")) window.compute=CracktroDeck.registerWorker(first,"counter");
if(new URLSearchParams(location.search).has("traffic")) {
  const enter=first.enter;
  first.enter=function(dir) { enter.call(this,dir); window.initial=simulate({type:"init"}); };
  first.still=async () => { window.frameResult=await simulate({type:"seek",t:25}); };
  const simulate=window.simulate=CracktroDeck.registerWorker(first,"traffic");
}
const code=h("pre",{class:"loop-code"}),example="imports:\\n  - connectors/linear.md\\ntools: [get-issue, list-comments]\\nsafe-outputs: [add-comment]";
const light={
  id:"light",group:"light",el:h("section",{class:"slide"},h("h1",{},"Light"),code),
  enter(){code.textContent=example},tick(){code.textContent="imports:"},still(){code.textContent=example}
};
const frameMode=new URLSearchParams(location.search).has("frame");
const frameHost=h("div",{class:"frame-host"});
const frameController=frameMode?CracktroDeck.interactiveFrame(frameHost,{src:new URLSearchParams(location.search).has("slowFrame")?"/frame-child.html?slow":"/frame-child.html",title:"Interactive frame"}):null;
window.frameController=frameController;
const frameSlide=frameMode?{
  id:"frame",group:"dark",el:h("section",{class:"slide"},h("h1",{},"Interactive frame"),frameHost),
  enter(){frameController.enter()},leave(){frameController.leave()},
  onNext:()=>frameController.send("next-step"),onPrev:()=>frameController.send("previous-step")
}:null;
window.uiSounds=[];
const revealSlides = ({h,reveal}) => {
  if(reveal!==CracktroDeck.reveal)throw Error("Missing reveal service");
  const el=h("section",{class:"slide"},
    h("h1",{},"Reveal"),...[0,1,2].map(n=>h("div",{"data-step":n,class:"reveal-card"},"Idea "+n)),
    h("div",{"data-at":1,class:"legacy on"},"Unchanged"));
  const controller=reveal(el,2);
  const zeroEl=h("section",{class:"slide"},h("h1",{},"No steps"),h("div",{"data-step":9},"Always visible"));
  window.revealFixture={controller,el,zeroEl};
  return [{id:"reveal",group:"dark",el,...controller},
    {id:"zero",group:"dark",el:zeroEl,...reveal(zeroEl)}];
};
const scheme=new URLSearchParams(location.search).get("scheme")||"dark",picked=new URLSearchParams(location.search).has("scheme");
const lockFixture=new URLSearchParams(location.search).has("locks");
const lockedSlides = lockFixture ? [
  {id:"bonus",group:"light",lock:{tour:"short",notBefore:"2027-06-01"},
    el:h("section",{class:"slide"},h("h2",{},"Bonus material")),enter(){window.bonusEnters=(window.bonusEnters||0)+1}},
  {id:"date-only",group:"light",lock:{notBefore:"2027-06-01"},el:h("section",{class:"slide"},h("h2",{},"Dated material"))},
  {id:"tour-only",group:"light",lock:{tour:"short"},el:h("section",{class:"slide"},h("h2",{},"Tour reward"))}
] : [];
if(lockFixture) Date.now=()=>Number(sessionStorage.getItem("lock-clock")||Date.parse("2027-05-31T23:59:59.999Z"));
if(new URLSearchParams(location.search).has("progress")) lockedSlides.push(
  {id:"progress",group:"light",lock:{afterSlides:["first","light"]},el:h("section",{class:"slide"},h("h2",{},"Progress reward"))}
);
const withTools=new URLSearchParams(location.search).has("tools");
const agendaFixture=new URLSearchParams(location.search).has("agenda");
const agendaSlides=Array.from({length:18},(_,i)=>({
  id:"agenda-"+i,group:"dark",el:h("section",{class:"slide"},h("h1",{},"Slide "+i+" with a descriptive heading"))
}));
if(withTools) {
  CracktroDeck.registerToolbarButton({id:"edit",label:"Edit workflow",icon:["M3 16L16 3L21 8L8 21H3Z"],
    onClick({deck,button,mode}){
      const editor=h("dialog",{"aria-label":button.title,style:{inset:0,width:"100%",height:"100%",maxWidth:"none",maxHeight:"none",margin:0}},
        h("textarea",{autofocus:true,value:mode+":"+deck.state().id}));
      document.body.append(editor);
      editor.showModal();
    }});
  CracktroDeck.registerToolbarButton({id:"pause",label:"Pause",icon:"stopwatch",visibility:"kiosk",onClick(){}});
  CracktroDeck.registerToolbarButton({id:"help",label:"Help",icon:"comment",visibility:"both",onClick(){}});
}
CracktroDeck.create({
  tokens:{"--ink":"#eef1f4","--plot":"#88bbff"},lightTokens:{"--ink":"#182532","--plot":"#154899"},
  wizard:withTools?{title:"Wizard",isOpen:()=>false,open(){}}:undefined,
  kit(services){window.connectorKit=services;window.drawn=aw.pickEngine()("codex");return {}},
  scheme,skins:scheme==="auto"?{plain:{},paper:{scheme:"light"}}:picked?{flip:{band:{light:false,base:[1,2,3]},light:{base:[255,255,255],glow:0,pattern:"none"}}}:undefined,
  width:1600,height:900,kioskInterval:Number(new URLSearchParams(location.search).get("ki"))||undefined,animationLoops:Number(new URLSearchParams(location.search).get("loops"))||undefined,
  sound:{muted:true,played:0,cut(){},techno(){},slide(){},touch(){},step(){},toggle(){return this.muted=!this.muted},ui(k){this.played++;uiSounds.push(k)}},forceDesktop:new URLSearchParams(location.search).has("force"),
  slides:agendaFixture?agendaSlides:new URLSearchParams(location.search).has("reveal")?revealSlides:[first,...(frameSlide?[frameSlide]:[]),light,{id:"red",group:"light",red:true,el:h("section",{class:"slide"},"Red"),evidence:{kind:"issue",title:"Slide evidence",href:"https://github.com/acme/demo/issues/4",first:1,lines:["Deprecated placement"]}},...lockedSlides],
  captions:lockFixture?{scripts:{bonus:["Bonus caption"]},reading:{bonus:{heading:"Bonus reading",summary:"Bonus summary"}}}:
    new URLSearchParams(location.search).has("learning")?{reading:{
      first:{heading:"Fixture",learning:{teaches:["basics"]}},
      light:{heading:"Light",learning:{kind:"quiz",completion:"passed",assesses:["safety"],requires:["basics"]}},
      red:{heading:"Red",learning:{kind:"exercise",teaches:["safety"],requires:["basics"]}}
    }}:undefined,
  themes:{light:{light:true}},bands:agendaFixture?{dark:{title:"Slides can answer back",subtitle:"Watch an idea take shape, then try a scene that responds to you.",id:"agenda-band",chapters:[["agenda-0","Browse the demos"],["agenda-3","Look closer at the evidence"],["agenda-10","Choose a simulation engine"]]}}:new URLSearchParams(location.search).has("band")?{dark:{title:"Agents behind a remarkably careful boundary",subtitle:"Design every workflow as if the agent is already compromised, then prove the walls hold",id:"dark-band",kicker:"Threat model",question:"What can a compromised agent still reach?",icon:"pr"},light:["Light","Tuple form"]}:undefined,tours:agendaFixture?{}:{short:{slides:["first","light"]},fixed:{slides:["light","red"],engine:"claude"}},
  css:".fixture{--tan:#151b23}.fixture .dots{position:absolute;width:37px}.fixture .notes{position:absolute}.fixture .progress{height:13px}.viewport-probe{--mobile:0;--portrait:0}.fixture h1{color:#f0f6fc;text-shadow:0 0 2px #79c0ff}.fixture .keep{color:#ffffff}body.light .fixture .keep{color:rgb(1, 2, 3)}.gradient-bg{background:linear-gradient(var(--tan),#0d1117) no-repeat}@media(max-width:640px){.viewport-probe{--mobile:1}}@media(orientation:portrait){.viewport-probe{--portrait:1}}"
});
</script>`;

// Small CDP test driver reusing the browser protocol already used by perf/, without a browser package.
function launch(workspace) {
  const proc = spawn(process.env.CHROME_PATH, [
    "--headless=new", "--remote-debugging-pipe", "--enable-automation", "--no-first-run", "--no-default-browser-check",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    `--user-data-dir=${join(workspace, "profile")}`, `--crash-dumps-dir=${join(workspace, "crashes")}`,
    ...(process.env.CRACKTRO_TEST_CHROME_ARGS || "").split(/\s+/).filter(Boolean), ...TEST_STORAGE_ARGS, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"], env: { ...process.env, TMPDIR: workspace } });
  let serial = 0, buffer = "", stderr = "", dead = null;
  const pending = new Map(), listeners = new Set();
  proc.stderr.on("data", data => stderr = (stderr + data).slice(-2000));
  proc.stdio[3].on("error", () => {});
  proc.stdio[4].on("data", data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id) {
        const request = pending.get(message.id);
        if (request) {
          pending.delete(message.id);
          clearTimeout(request.timer);
          message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
        }
      } else for (const listener of listeners) listener(message);
    }
  });
  const exited = new Promise(done => proc.once("close", done));
  const fail = error => {
    dead = error;
    for (const request of pending.values()) { clearTimeout(request.timer); request.reject(error); }
    pending.clear();
  };
  proc.on("error", fail);
  proc.on("exit", () => fail(new Error(`Chromium exited: ${stderr}`)));
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    const id = ++serial;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}; ${stderr}`)); }, 30000);
    pending.set(id, { resolve, reject, timer });
    proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
  return {
    send, listeners,
    async close() {
      await send("Browser.close").catch(() => {});
      proc.kill();
      await exited;
    },
  };
}

test("Pages deck links to its hosting repository without adding chrome to previews", { timeout: 30000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const project = "https://acme.github.io/project/demos/talk/";
  const custom = "https://talk.example.test/deck/";
  const account = "https://acme.github.io/";
  const repo = "https://github.com/acme/project";
  const accountRepo = "https://github.com/acme/acme.github.io";
  const metadata = (canonical, slug) => `<link rel="canonical" href="${canonical}"><meta name="cracktro-pages-repo" content="${slug}">`;
  let head = "";
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/runtime.js") return route.fulfill({ contentType: "text/javascript", body: runtime });
    if (route.request().isNavigationRequest()) return route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: url.hostname === "github.com" ? "<title>Hosting repository</title>" : html.replace("<!doctype html>", `<!doctype html>${head}`),
    });
    return route.abort();
  });
  const open = async (url, meta = "") => {
    head = meta;
    await page.goto(url);
    await page.waitForFunction(() => window.CracktroDeck?.deck());
  };
  const link = page.getByRole("link", { name: /view hosting repository on GitHub/i });
  await open(`${project}#first&tour=short`);
  assert.equal(await link.getAttribute("href", { timeout: 2000 }), repo);
  const box = await link.boundingBox();
  assert.ok(box && box.y < 24 && box.x + box.width > 350 && box.x + box.width <= 390 && box.width >= 24);
  const tour = await page.locator(".cr-tourp").boundingBox();
  assert.ok(tour && tour.x + tour.width <= box.x, "tour and repository controls do not overlap");
  await link.focus();
  assert.equal(await link.evaluate(el => el.matches(":focus-visible")), true);
  const [popup] = await Promise.all([page.waitForEvent("popup"), link.press("Enter")]);
  await popup.waitForURL(repo);
  assert.equal(await popup.evaluate(() => window.opener), null);
  assert.equal(page.url(), `${project}#first&tour=short`);
  await popup.close();
  await page.emulateMedia({ media: "print" });
  assert.equal(await link.isVisible(), false);
  await page.emulateMedia({ media: "screen" });

  await open(`${account}index.html`);
  assert.equal(await link.getAttribute("href"), accountRepo);
  await open(`${account}talks/slides/`, metadata(`${account}talks/slides/`, "acme/acme.github.io"));
  assert.equal(await link.getAttribute("href"), accountRepo);
  await open(custom, metadata(custom, "acme/project"));
  assert.equal(await link.getAttribute("href"), repo);

  for (const [url, meta] of [
    [`${project}?embed=1&slide=first`],
    [custom],
    [custom, metadata(custom, "acme/project/extra")],
    ["http://localhost:4329/deck/", metadata(custom, "acme/project")],
  ]) {
    await open(url, meta);
    assert.equal(await link.count(), 0, url);
  }
});

test("runtime Chromium smoke: chrome isolation, steps, settled transitions and forced desktop", {
  skip: !process.env.CHROME_PATH && "Set CHROME_PATH to run the optional real-browser checks",
  timeout: 120000,
}, async t => {
  const workspace = resolve(tmpdir(), `.crb-${randomBytes(4).toString("hex")}`);
  mkdirSync(workspace);
  const starter = new Map([
    ["/starter.js", starterDeck("Reveal tutorial")],
    ["/images.js", renderImages(JSON.parse(readFileSync(new URL("../images/examples/images.json", import.meta.url), "utf8")))],
    ["/plot.js", readFileSync(new URL("./plot.js", import.meta.url), "utf8")],
    ...starterSlideFiles().map(([id, source]) => [`/starter/${id}.js`, source]),
  ]);
  const monaAssets = new Map(["universe-mona.webp", "mona-full.png"].map(file => [
    `/mona-engine/assets/github-skin/${file}`, readFileSync(new URL(`./assets/github-skin/${file}`, import.meta.url)),
  ]));
  const splitFixture = new Map([
    ["split-slide.browser.fixture.html", "text/html"],
    ["split-slide.browser.fixture.js", "text/javascript"],
    ["split-slide-actions.svg", "image/svg+xml"],
  ].map(([file, type]) => [`/${file}`, { type, body: readFileSync(new URL(`./${file}`, import.meta.url)) }]));
  splitFixture.set("/starter/favicon.svg", {
    type: "image/svg+xml", body: readFileSync(new URL("../starter/favicon.svg", import.meta.url)),
  });
  splitFixture.set("/sticker.svg", {
    type: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520"><circle cx="260" cy="260" r="240" fill="#42bafe"/></svg>',
  });
  const definitions = [];
  const workerScripts = new Map([
    ["/syntax-worker.js", readFileSync(new URL("./syntax-worker.js", import.meta.url), "utf8")
      .replace(/https:\/\/raw\.githubusercontent\.com\/microsoft\/monaco-editor\/\w+\/src\/languages\/definitions/, "/definitions")],
    ["/slide-worker.js", readFileSync(new URL("./slide-worker.js", import.meta.url), "utf8")],
    ["/workers/traffic.js", `
      let t, previous;
      CracktroWorker.register(async m => {
        if (m.type === "init") t = 0;
        if (m.type === "advance") t += m.dt;
        if (m.type === "seek") {
          await new Promise(resolve => setTimeout(resolve, 200));
          t = m.t;
        }
        const detached = previous?.byteLength === 0;
        const roads = [0, 1].map(i => ({cars: new Float32Array([t,i]), ramps: new Float32Array([i])}));
        previous = roads[0].cars.buffer;
        return CracktroWorker.transfer({t, roads, detached}, roads.flatMap(r => [r.cars.buffer, r.ramps.buffer]));
      });`],
    ["/workers/counter.js", `
      let count = 0;
      CracktroWorker.register(async (amount, delay) => {
        if (delay) await new Promise(resolve => setTimeout(resolve, delay));
        if (amount < 0) throw new RangeError("negative");
        if (!amount) return () => {};
        return count += amount;
      });`],
  ]);
  const server = createServer((req, res) => {
    if (req.url.startsWith("/definitions/")) {
      const first = !definitions.includes(req.url);
      definitions.push(req.url);
      if (first && req.url === "/definitions/python/python.ts") return res.writeHead(404).end();
      return res.end("export const language = { tokenizer: { root: [[/select|def/, 'keyword']] } };");
    }
    if (workerScripts.has(req.url)) return res.setHeader("Content-Type", "text/javascript"), res.end(workerScripts.get(req.url));
    const splitFile = splitFixture.get(req.url);
    if (splitFile) return res.setHeader("Content-Type", splitFile.type), res.end(splitFile.body);
    if (monaAssets.has(req.url)) {
      res.setHeader("Content-Type", req.url.endsWith(".webp") ? "image/webp" : "image/png");
      return res.end(monaAssets.get(req.url));
    }
    if (req.url === "/mona-engine/runtime.js") return res.setHeader("Content-Type", "text/javascript"), res.end(runtime);
    if (req.url.startsWith("/interactive?worker")) return res.setHeader("Content-Type", "text/html"), res.end(html.replace('src="/runtime.js"', 'src="/mona-engine/runtime.js"'));
    if (req.url.startsWith("/mona-fixture/")) return res.setHeader("Content-Type", "text/html"), res.end(`<!doctype html>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <body>
      <script type="module">window.errors=[];addEventListener("error",e=>errors.push(e.message));</script>
      <script type="module" src="/mona-engine/runtime.js"></script>
      <script type="module">
        const { github } = CracktroDeck.skins;
        CracktroDeck.slide({ id: "opening", build: () => github.slideTemplates.mona({
          group: "intro", kicker: "Engineering", title: "Build a better loop",
        }) });
        CracktroDeck.slide({ id: "concept", build: ({ h }) => github.slideTemplates.floatingMona({
          group: "intro", kicker: "Feedback", problem: "Slow checks delay every change.",
          answer: "Shorten the loop.", visual: h("p", {}, "A worked example"),
        }) });
        CracktroDeck.create({ skins: { github }, skin: "github" });
      </script>`);
    if (req.url.startsWith("/dracula-fixture/")) return res.setHeader("Content-Type", "text/html"), res.end(`<!doctype html>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <body>
      <script type="module">window.errors=[];addEventListener("error",e=>errors.push(e.message));</script>
      <script type="module" src="/mona-engine/runtime.js"></script>
      <script type="module">
        const { dracula } = CracktroDeck.skins;
        const E = String.fromCharCode(27), K = E + "[35m", R = E + "[0m";
        CracktroDeck.slide({ id: "tour", build: () => dracula.slideTemplates.codeTour({
          group: "code", kicker: "Code tour", title: "Read the handler", file: "src/handler.js", first: 10,
          code: [K + "export" + R + " function handle(req) {", "  const user = auth(req);", "  if (!user) return deny();", "  return reply(user);", "}"],
          stops: [{ lines: [10], note: "Export one handler." }, { lines: [11, 12], note: "Authenticate first." }, { lines: [], note: "The whole flow." }],
        }) });
        CracktroDeck.slide({ id: "phone", build: () => dracula.slideTemplates.device({
          group: "code", title: "On a phone", kind: "phone", src: "/mona-engine/assets/github-skin/mona-full.png", alt: "Mona", caption: "The app",
        }) });
        CracktroDeck.create({ skins: { dracula }, skin: "dracula" });
      </script>`);
    if (req.url === "/stamped") return res.setHeader("Content-Type", "text/html"), res.end(html.replace('src="/runtime.js"', 'src="/stamped.js"'));
    if (req.url === "/frame-child.html" || req.url === "/frame-child.html?slow") {
      res.setHeader("Content-Type", "text/html");
      const body = `<!doctype html><meta charset="utf-8"><input id="autofocus" autofocus>
        <script type="module">
          let visible=true;
          window.counter=0;
          window.step=0;
          const timer=setInterval(()=>{if(visible)window.counter++},20);
          addEventListener("cracktro:stage-visibility",e=>{visible=e.detail.visible;parent.frameEvents.push(e.detail)});
          addEventListener("cracktro:frame-command",e=>{
            if(e.detail.source!=="cracktro")return;
            const next=step+(e.detail.command==="next-step"?1:-1);
            if(next<0||next>1)return;
            step=next;
            e.preventDefault();
          });
          window.cracktroDispose=reason=>{parent.frameDisposals.push({connected:frameElement.isConnected,reason});clearInterval(timer)};
        </script>`;
      return req.url.endsWith("?slow") ? setTimeout(() => res.end(body), 150) : res.end(body);
    }
    const script = req.url === "/runtime.js" ? runtime : req.url === "/stamped.js" ? stampRuntime(runtime, "v1.2.3") : req.url === "/pdf.js" ? pdf : starter.get(req.url);
    res.setHeader("Content-Type", script ? "text/javascript" : "text/html");
    res.end(script || (req.url.startsWith("/tutorial?") ? `<!doctype html><meta charset="utf-8">
      <div id="cracktro-loader">Loading</div>
      <script type="module">window.errors=[];addEventListener("error",e=>errors.push(e.message));</script>
      <script type="module" src="/runtime.js"></script>
      ${[...starter.keys()].slice(1).map(path => `<script type="module" src="${path}"></script>`).join("\n")}
      <script type="module" src="/starter.js"></script>` : html));
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const browser = launch(workspace);
  async function page(query, width = 533, height = 861, media = []) {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    if (media.length) await send("Emulation.setEmulatedMedia", { features: media });
    const loaded = new Promise((done, reject) => {
      const timer = setTimeout(() => { browser.listeners.delete(listener); reject(new Error("Page did not load")); }, 10000);
      const listener = event => {
        if (event.sessionId === sessionId && event.method === "Page.loadEventFired") {
          clearTimeout(timer); browser.listeners.delete(listener); done();
        }
      };
      browser.listeners.add(listener);
    });
    await send("Page.navigate", { url: new URL(query, `http://127.0.0.1:${server.address().port}/`).href });
    await loaded;
    const evaluate = async (fn, arg) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", {
        expression: `(${fn})(${JSON.stringify(arg) ?? ""})`, awaitPromise: true, returnByValue: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    await evaluate(() => {
      if (!window.CracktroDeck?.deck()) throw new Error(`Runtime did not start: ${window.errors.join("; ")}`);
      window.preference = name => `${name}@/${document.documentElement.dataset.cracktroStorageScope}/`;
      return window.CracktroDeck.deck().whenSettled();
    });
    return {
      evaluate, send,
      async screenshot({ path }) {
        const { data } = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(path, Buffer.from(data, "base64"));
      },
    };
  }
  async function waitForHeading(p, id, expected) {
    let heading;
    for (let i = 0; i < 40; i++) {
      heading = await p.evaluate(id => window.CracktroDeck?.deck()?.list().find(s => s.id === id)?.heading, id).catch(() => null);
      if (heading === expected) return;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.equal(heading, expected);
  }
  const luminance = color => color.match(/[\d.]+/g).slice(0, 3).reduce((y, v, i) => {
    const c = v / 255;
    return y + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0);
  try {
    await t.test("mobile taps reveal one step at a time without leaving the slide or hijacking controls", async () => {
      const p = await page("#first", 844, 390);
      await p.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      const tap = async () => {
        const point = await p.evaluate(() => {
          const { x, y, width, height } = document.querySelector(".snapshot-patch").getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        });
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
        await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        return p.evaluate(() => [CracktroDeck.deck().state().id, step]);
      };
      assert.deepEqual(await tap(), ["first", 1]);
      await p.evaluate(() => {
        const button = document.createElement("button");
        button.style.cssText = "position:absolute;inset:0";
        button.onclick = () => button.remove();
        document.querySelector(".snapshot-patch").append(button);
      });
      assert.deepEqual(await tap(), ["first", 1]);
      assert.deepEqual(await tap(), ["first", 2]);
      assert.deepEqual(await tap(), ["first", 2]);
    });

    await t.test("auto-step plays a slide left alone to its last step and stops at the first move within it", async () => {
      const wait = ms => new Promise(done => setTimeout(done, ms));
      const p = await page("?autostep=500#first");
      const at = () => p.evaluate(() => [CracktroDeck.deck().state().id, step]);
      let seen = await at();
      for (let i = 0; i < 40 && seen[1] < 2; i++) await wait(100), seen = await at();
      assert.deepEqual(seen, ["first", 2], "auto-step stops at the last step without leaving the slide");
      for (const type of ["keyDown", "keyUp"])
        await p.send("Input.dispatchKeyEvent", { type, key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
      assert.deepEqual(await at(), ["first", 1]);
      await wait(1200);
      assert.deepEqual(await at(), ["first", 1], "a manual step stops auto-step");
      await p.send("Page.close");
    });

    await t.test("slide map stages drops and saved organization survives a reload", async () => {
      const dir = join(workspace, "organized");
      mkdirSync(join(dir, "deck"), { recursive: true });
      const ids = ["one", "two", "three", "last"];
      const index = join(dir, "index.html");
      const tags = ids.map(id => `<script type="module" src="./deck/${id}.js"></script>`).join("\n");
      const original = `<!doctype html><html><head><title>Organizer</title></head><body>
<script type="module" src="./runtime.js"></script>
${tags}
<script type="module" src="./deck.js"></script>
</body></html>`;
      writeFileSync(index, original);
      writeFileSync(join(dir, "runtime.js"), runtime);
      writeFileSync(join(dir, "deck.js"), 'CracktroDeck.create({ bands: { core: { title: "Core", id: "core-header", chapters: [["one", "First"], ["two", "Later"]] } }, last: "close", loader: false });');
      writeFileSync(join(dir, "slides.md"), ids.map(id => `### ${id} {#${id}}\n\n#### Summary\n\nAbout ${id}.\n\n#### Keywords\n\n${id}\n\n#### Captions\n\n- One ${id}.\n- Two ${id}.\n`).join("\n"));
      for (const id of ids) writeFileSync(join(dir, "deck", `${id}.js`),
        `CracktroDeck.slide({ id: "${id}", build: ({ h }) => ({ group: "${id === "last" ? "close" : "core"}", el: h("section", { class: "slide" }, h("h2", {}, "${id}")) }) });`);
      const { server: previewServer, url } = await startPreview({ dir, port: 0, edit: true });
      try {
        const p = await page(url, 1000, 900);
        assert.deepEqual(await p.evaluate(() => {
          const q = selector => document.querySelector(selector);
          const drop = (id, selector) => {
            const dataTransfer = new DataTransfer();
            q(`[data-slide="${id}"]`).dispatchEvent(new DragEvent("dragstart", { dataTransfer }));
            const target = q(selector);
            const accepted = !target.dispatchEvent(new DragEvent("dragover", { dataTransfer, cancelable: true }));
            target.dispatchEvent(new DragEvent("drop", { dataTransfer, cancelable: true }));
            return accepted;
          };
          q(".cr-smb").click();
          q(".cr-smp-bar [aria-pressed=false]").click();
          const mapHidden = getComputedStyle(q(".cr-smp-body")).display === "none";
          const reorder = drop("three", '[aria-label="Place before one"]');
          const nest = drop("three", '[data-slide="one"]');
          const newBand = drop("two", '[aria-label="Create a new band before close"]');
          return [mapHidden, reorder, nest, newBand, q(".cr-edit-save").disabled, q(".cr-edit-controls output").textContent];
        }), [true, true, true, true, false, "Unsaved changes"]);
        assert.equal(readFileSync(index, "utf8"), original);
        await p.evaluate(() => document.querySelector(".cr-edit-save").click());
        for (let i = 0; i < 50 && !readFileSync(index, "utf8").includes("cracktro-slide-placement"); i++)
          await new Promise(done => setTimeout(done, 20));
        assert.match(readFileSync(index, "utf8"), /cracktro-slide-placement/);
        await p.send("Page.close");
        const reopened = await page(url, 1000, 900);
        assert.deepEqual(await reopened.evaluate(() => CracktroDeck.deck().rows.map(row =>
          [row.group, row.items.map(s => [s.id, s.parent?.id ?? null])])), [
          ["core", [["one", null], ["three", "one"]]],
          ["new-band-1", [["two", null]]],
          ["close", [["last", null]]],
        ]);
        await reopened.send("Page.close");
      } finally {
        await new Promise(done => previewServer.close(done));
      }
    });
    await t.test("traffic snapshots transfer buffers, report queued work and finish a seek before capture", async () => {
      const p = await page("interactive?traffic&motion=0#first");
      assert.deepEqual(await p.evaluate(async () => {
        await window.initial;
        const a = simulate({type:"advance",dt:1}), b = simulate({type:"advance",dt:2});
        const pending = simulate.pending();
        const [first, second] = await Promise.all([a,b]);
        await CracktroDeck.deck().capture("first", {image:false});
        await window.initial; // capture restores the original slide with a fresh entry
        return [pending, first.t, second.detached, ...second.roads[1].cars, window.frameResult?.t, simulate.pending()];
      }), [2, 1, true, 3, 1, 25, 0]);
      await p.send("Page.close");
    });
    await t.test("slide worker serializes async calls, isolates errors and resets on leave", async () => {
      const p = await page("interactive?worker&motion=0#first");
      assert.deepEqual(await p.evaluate(async () => {
        const run = (...args) => window.compute(...args).catch(error => error.name);
        const calls = [run(2, 40), run(-1), run(0), run(3), run(() => {})];
        first.enter(1);
        return Promise.all(calls);
      }), [2, "RangeError", "DataCloneError", 5, "DataCloneError"]);
      assert.deepEqual(await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const run = (...args) => window.compute(...args).catch(error => error.name);
        const calls = [run(1, 10000), run(2)];
        deck.go("light");
        await deck.whenSettled();
        calls.push(run(3));
        deck.go("first");
        await deck.whenSettled();
        calls.push(run(4));
        return Promise.all(calls);
      }), ["AbortError", "AbortError", "InvalidStateError", 4]);
      await p.send("Page.close");
    });
    await t.test("interactive frames pause with stage visibility and survive repeated entry without duplication", async () => {
      const p = await page("interactive?frame&motion=0#first");
      assert.deepEqual(await p.evaluate(() => ["https://example.com/frame.html", `blob:${location.origin}/frame`].map(src => {
        try {
          CracktroDeck.interactiveFrame(document.createElement("div"), { src, title: "Rejected frame" });
          return false;
        } catch {
          return true;
        }
      })), [true, true], "interactive frames reject remote and non-HTTP sources");
      assert.equal(await p.evaluate(() => document.querySelectorAll(".cr-interactive-frame-window").length), 0);
      await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.go("frame");
        await deck.whenSettled();
      });
      const repeated = await p.evaluate(() => {
        const frame = document.querySelector(".cr-interactive-frame-window");
        window.frameController.enter();
        return { count: document.querySelectorAll(".cr-interactive-frame-window").length, focused: document.activeElement === frame,
          consumed: window.frameController.send("next-step") };
      });
      assert.deepEqual(repeated, { count: 1, focused: false, consumed: false }, "re-entry neither duplicates nor activates the child");
      await p.evaluate(() => document.querySelector(".cr-interactive-frame-activate").click());
      await p.evaluate(() => new Promise(resolve => {
        const frame = document.querySelector(".cr-interactive-frame-window");
        if (frame.contentWindow.counter !== undefined) resolve();
        else frame.addEventListener("load", resolve, { once: true });
      }));

      await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.go("frame", { restart: true });
        await deck.whenSettled();
      });
      assert.deepEqual(await p.evaluate(() => ({
        count: document.querySelectorAll(".cr-interactive-frame-window").length,
        disposals: window.frameDisposals,
      })), {
        count: 1,
        disposals: [{ connected: true, reason: "leave" }],
      }, "restart disposes the connected frame once and mounts one fresh instance");
      await p.evaluate(() => document.querySelector(".cr-interactive-frame-activate").click());
      await p.evaluate(() => new Promise(resolve => {
        const frame = document.querySelector(".cr-interactive-frame-window");
        if (frame.contentWindow.counter !== undefined) resolve();
        else frame.addEventListener("load", resolve, { once: true });
      }));

      const visibility = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const child = document.querySelector(".cr-interactive-frame-window").contentWindow;
        const before = child.counter;
        deck.setView("reading");
        const hiddenCommand = window.frameController.send("next-step");
        await new Promise(resolve => setTimeout(resolve, 120));
        const hidden = child.counter;
        deck.setView("stage");
        await new Promise(resolve => setTimeout(resolve, 100));
        return { before, hidden, after: child.counter, events: window.frameEvents, hiddenCommand };
      });
      assert.ok(visibility.hidden - visibility.before <= 1, "child clock pauses when the stage is hidden");
      assert.ok(visibility.after > visibility.hidden, "child clock resumes from its saved state");
      assert.deepEqual(visibility.events.slice(-2), [
        { source: "cracktro", visible: false },
        { source: "cracktro", visible: true },
      ]);
      assert.equal(visibility.hiddenCommand, false);
      assert.equal(await p.evaluate(() => document.querySelectorAll(".cr-interactive-frame-window").length), 1);

      const focus = await p.evaluate(() => {
        const frame = document.querySelector(".cr-interactive-frame-window");
        const button = document.querySelector(".cr-interactive-frame-activate");
        button.click();
        const entered = document.activeElement === frame;
        frame.contentDocument.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", shiftKey: true, bubbles: true, cancelable: true }));
        return { entered, returned: document.activeElement === button, inert: frame.inert };
      });
      assert.deepEqual(focus, { entered: true, returned: true, inert: true });
      assert.deepEqual(await p.evaluate(() => {
        const deck = CracktroDeck.deck(), child = document.querySelector(".cr-interactive-frame-window").contentWindow;
        return [child.step, deck.step(1), child.step, window.frameController.send("next-step"),
          deck.step(-1), child.step, deck.step(1), child.step, document.activeElement.className];
      }), [0, true, 1, false, true, 0, true, 1, "cr-interactive-frame-activate"],
      "commands consume both directions, respect step limits, and leave deck focus alone");
      for (let i = 0; i < 2; i++) {
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
        await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
      }
      assert.equal(await p.evaluate(() => CracktroDeck.deck().state().id), "light", "deck arrow navigation works after Shift+Esc");
      assert.deepEqual(await p.evaluate(() => ({
        count: document.querySelectorAll(".cr-interactive-frame-window").length,
        disposals: window.frameDisposals,
      })), {
        count: 0,
        disposals: [{ connected: true, reason: "leave" }, { connected: true, reason: "leave" }],
      });

      const slow = await page("interactive?frame&slowFrame&motion=0#first");
      await slow.evaluate(() => {
        const deck = CracktroDeck.deck();
        deck.go("frame");
        document.querySelector(".cr-interactive-frame-activate").click();
        deck.go("light");
      });
      await new Promise(resolve => setTimeout(resolve, 220));
      assert.equal(await slow.evaluate(() => document.querySelectorAll(".cr-interactive-frame-window").length), 0,
        "a late child load cannot remount or refocus a frame after leaving");
    });
    await t.test("learner progress follows real slide visits and persists separately from outcomes", async () => {
      const p = await page("learn?learning&motion=off#first");
      assert.deepEqual(await p.evaluate(() => CracktroDeck.deck().learning.state()), { visited: ["first"], completed: [], competencies: [] });
      const result = await p.evaluate(async () => {
        const d = CracktroDeck.deck();
        const display = localStorage.getItem(preference("cracktro-display-mode"));
        const before = d.learning.activities("safety");
        d.setView("reading");
        d.go("light");
        await d.whenSettled();
        d.learning.complete("light", "passed");
        const afterCompletion = d.learning.state();
        d.learning.demonstrate("basics");
        d.setView("stage");
        if (display === null) localStorage.removeItem(preference("cracktro-display-mode"));
        else localStorage.setItem(preference("cracktro-display-mode"), display);
        return { before, afterCompletion, ready: d.learning.activities("safety") };
      });
      assert.deepEqual(result.before.map(a => a.ready), [false, false]);
      assert.deepEqual(result.afterCompletion, { visited: ["first", "light"], completed: ["light"], competencies: [] });
      assert.deepEqual(result.ready.map(a => a.ready), [true, true]);
      const restored = await page("learn?learning&motion=off#first");
      assert.deepEqual(await restored.evaluate(() => CracktroDeck.deck().learning.state()), { visited: ["first", "light"], completed: ["light"], competencies: ["basics"] });
    });
    await t.test("slide locks gate stage, reading and captures until every requirement is met", async () => {
      const p = await page("calendar/?locks&motion=off#bonus");
      const locked = await p.evaluate(async () => {
        const d = CracktroDeck.deck();
        const card = document.querySelector(".active .cr-lock-card");
        const stage = [card.querySelector("h2").textContent, card.querySelector("time").dateTime,
          getComputedStyle(card).visibility, !!card.querySelector("svg"), !!window.bonusEnters];
        const capture = await d.capture("bonus", { image: false });
        d.setView("reading");
        const reader = document.querySelector(".cracktro-reader");
        const reading = [reader.querySelector("article").textContent, reader.querySelector("select option[value='3']").textContent];
        d.setView("stage");
        return { stage, capture, reading };
      });
      assert.deepEqual(locked.stage, ["Slide locked", "2027-06-01", "visible", true, false]);
      assert.match(locked.capture.text, /Slide locked/);
      assert.match(locked.reading[0], /Visit every stop/);
      assert.equal(locked.reading[1], "Slide locked");
      assert.doesNotMatch(locked.capture.text + locked.reading[0], /Bonus/);

      const jumped = await page("calendar/?locks&motion=off#light&tour=short");
      assert.equal(await jumped.evaluate(() => {
        const d = CracktroDeck.deck();
        d.go("tour-only");
        return d.list().find(s => s.id === "tour-only").heading;
      }), "Slide locked", "deep-linking to the last stop does not complete the tour");

      await p.send("Page.bringToFront");
      const enteredTour = await p.evaluate(async () => {
        document.querySelector(".active .cr-lock-action").click();
        const d = CracktroDeck.deck();
        await d.whenSettled();
        await d.capture("light", { image: false });
        return [new URLSearchParams(location.hash.split("&").slice(1).join("&")).get("tour"), d.state().id, d.list().find(s => s.id === "tour-only").heading,
          localStorage.getItem(`cracktro-tour:@/${document.documentElement.dataset.cracktroStorageScope}/:short`)];
      });
      assert.deepEqual(enteredTour, ["short", "first", "Slide locked", null], "exporting a stop does not complete it");
      await p.evaluate(() => { setTimeout(() => CracktroDeck.deck().next(), 0); });
      await waitForHeading(p, "tour-only", "Tour reward");
      const persisted = await page("calendar/?locks&motion=off#tour-only");
      assert.deepEqual(await persisted.evaluate(() => {
        const d = CracktroDeck.deck();
        return d.list().slice(-3).map(s => s.heading);
      }), ["Slide locked", "Slide locked", "Tour reward"]);

      await persisted.evaluate(() => {
        sessionStorage.setItem("lock-clock", String(Date.parse("2027-06-01T00:00:00Z")));
        setTimeout(() => { location.hash = "#bonus"; }, 0);
      });
      await waitForHeading(persisted, "bonus", "Bonus material");
      assert.equal(await persisted.evaluate(() => CracktroDeck.deck().list().find(s => s.id === "date-only").heading), "Dated material");
      assert.equal(await persisted.evaluate(() => window.bonusEnters), 1);
    });
    await t.test("slide prerequisites work outside tours and persist across reloads", async () => {
      const p = await page("reward?progress&motion=off#progress");
      assert.match(await p.evaluate(() => document.querySelector(".active .cr-lock-progress").textContent), /1, 2/);
      const halfway = await p.evaluate(() => {
        const d = CracktroDeck.deck();
        d.go("first");
        d.go("progress");
        return document.querySelector(".active .cr-lock-progress").textContent;
      });
      assert.equal(halfway, "Visit these slides first: 2.");
      const resumed = await page("reward?progress&motion=off#progress");
      assert.equal(await resumed.evaluate(() => document.querySelector(".active .cr-lock-progress").textContent), halfway);
      await resumed.evaluate(() => { setTimeout(() => CracktroDeck.deck().go("light"), 0); });
      await waitForHeading(resumed, "progress", "Progress reward");
      assert.deepEqual(await resumed.evaluate(() => {
        const d = CracktroDeck.deck();
        d.go("progress");
        return [location.hash, document.querySelector(".active h2").textContent];
      }), ["#progress", "Progress reward"]);
    });
    await t.test("default starter uses reveal while preserving its chart and live map steps", async () => {
      const p = await page("tutorial?motion=off", 1600, 900, [{ name: "prefers-color-scheme", value: "dark" }]);
      const go = id => p.evaluate(async id => {
        const deck = CracktroDeck.deck();
        deck.go(deck.list().find(slide => slide.id === id).index, { restart: true });
        await deck.whenSettled();
      }, id);
      const step = direction => p.evaluate(async direction => {
        const deck = CracktroDeck.deck();
        if (!deck.step(direction)) throw new Error("Expected the slide to consume a step");
        return (await deck.whenSettled()).steps;
      }, direction);
      const metrics = () => p.evaluate(() => [...document.querySelectorAll(".ct-data-metric")].map(el => {
        const css = getComputedStyle(el);
        return [css.opacity, css.outlineStyle, css.transform];
      }));
      await go("feature-data-story");
      // Reduced motion removes animation, not steps: entering forward starts at the first frame.
      assert.deepEqual(await p.evaluate(() => CracktroDeck.deck().state().steps), [0, 3]);
      assert.deepEqual((await metrics()).slice(0, 2), [["1", "solid", "none"], ["0.16", "none", "none"]]);
      assert.deepEqual(await step(1), [1, 3]);
      assert.deepEqual((await metrics()).slice(0, 2), [["1", "none", "none"], ["1", "solid", "none"]]);
      await go("bands-lines-and-columns");
      const arrow = () => p.evaluate(() => {
        const group = document.querySelector(".ct-blc-svg .r");
        return [getComputedStyle(group).opacity, getComputedStyle(group.querySelector(".ln")).strokeDashoffset];
      });
      assert.deepEqual(await arrow(), ["0", "1px"]);
      assert.deepEqual(await step(1), [1, 4]);
      assert.deepEqual(await arrow(), ["1", "0px"]);
      assert.deepEqual(await step(-1), [0, 4]);
      assert.deepEqual(await arrow(), ["0", "1px"]);
      assert.deepEqual(await p.evaluate(() => window.errors), []);
    });
    await t.test("starter title reveals a copyable install command and restores its steps", async () => {
      const p = await page("tutorial?motion=off", 1600, 900);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const button = document.querySelector(".ct-title-copy");
        const shown = () => [...document.querySelectorAll(".ct-title-shown dt")].map(e => e.textContent);
        let copied;
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { copied = text; } } });
        const initial = getComputedStyle(button).visibility;
        deck.step(1);
        const first = shown();
        button.click();
        await Promise.resolve();
        const feedback = button.textContent;
        deck.step(1);
        deck.step(1);
        const last = shown(), steps = deck.state().steps;
        deck.step(-1);
        return { initial, first, copied, feedback, last, steps, back: shown() };
      });
      assert.deepEqual(result, {
        initial: "hidden", first: ["01 / Install"], copied: "gh skill install githubnext/cracktro skills/cracktro --agent universal",
        feedback: "Copied", last: ["01 / Install", "02 / Generate", "03 / Present"], steps: [3, 3], back: ["01 / Install", "02 / Generate"],
      });
    });
    await t.test("a slide redraws from its server-side mining script without replaying its reveal", async () => {
      const deck = join(workspace, "mining");
      mkdirSync(deck);
      writeFileSync(join(deck, "runtime.js"), runtime);
      writeFileSync(join(deck, "index.html"), html.replace('const code=h("pre"', `
        const metric = h("p", { id: "metric" }, "Bundled: 1 run");
        first.el.append(metric);
        first.liveData = {
          query: "sample-runs",
          render(data) { metric.textContent = "Live: " + data.count + " runs"; },
          reset() { metric.textContent = "Bundled: 1 run"; },
        };
        const code=h("pre"`));
      const script = join(workspace, "mine-runs.mjs");
      const source = join(workspace, "runs.json");
      writeFileSync(script, `
import { existsSync, readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
while (!existsSync(process.argv[2])) await setTimeout(20);
console.log(JSON.stringify({ count: JSON.parse(readFileSync(process.argv[2], "utf8")).length }));
`);
      const { server: previewServer, liveUrl } = await startPreview({
        dir: deck, serve: deck, port: 0,
        liveQueries: { "sample-runs": miningScript(pathToFileURL(script), { args: [source] }) },
      });
      try {
        const p = await page(liveUrl, 1600, 900);
        const initial = await p.evaluate(() => {
          CracktroDeck.deck().step(1);
          return document.querySelector("#metric").textContent;
        });
        assert.equal(initial, "Bundled: 1 run");
        writeFileSync(source, "[1,2,3]");
        const result = await p.evaluate(async () => {
          const deck = CracktroDeck.deck();
          const metric = document.querySelector("#metric");
          const until = performance.now() + 3000;
          while (metric.textContent === "Bundled: 1 run" && performance.now() < until) {
            await new Promise(resolve => setTimeout(resolve, 20));
          }
          const visible = metric.textContent, steps = deck.state().steps;
          const captured = await deck.capture("first", { image: false });
          return { visible, steps, captured: captured.text.includes("Bundled: 1 run"), hash: location.hash };
        });
        assert.deepEqual(result, { visible: "Live: 3 runs", steps: [1, 2], captured: true, hash: "#first" });
      } finally {
        previewServer.closeAllConnections();
        await new Promise(resolve => previewServer.close(resolve));
      }
    });
    await t.test("an opt-in band agenda reveals chapters and restores them when walking backwards", async () => {
      const p = await page("tutorial?motion=off", 1600, 900);
      const r = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.go("navigate", { restart: true });
        await deck.whenSettled();
        const read = () => [...document.querySelectorAll(".active .bh-chapter")].map(e =>
          getComputedStyle(e.querySelector("ol")).display !== "none");
        const first = read();
        deck.step(1);
        const second = read();
        deck.step(1);
        const last = read(), steps = deck.state().steps;
        deck.step(-1);
        return { first, second, last, steps, back: read() };
      });
      assert.deepEqual(r, {
        first: [true, false, false], second: [true, true, false], last: [true, true, true],
        steps: [2, 2], back: [true, true, false],
      });
    });
    await t.test("long revealed chapters stay below the band title and remain scrollable", async () => {
      const p = await page("?agenda&motion=off", 1600, 900);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.go("agenda-band", { restart: true });
        await deck.whenSettled();
        await document.fonts.ready;
        const head = document.querySelector(".active .bh-head");
        const row = document.querySelector(".active .bh-row");
        const chapters = [...row.querySelectorAll(".bh-chapter")];
        const positions = [];
        for (let i = 0; i < chapters.length; i++) {
          if (i) deck.step(1);
          positions.push({ head: head.getBoundingClientRect().bottom, row: row.getBoundingClientRect().top });
        }
        const chapter = chapters[2], last = chapter.querySelector("li:last-child");
        const overflowing = chapter.scrollHeight > chapter.clientHeight;
        chapter.focus({ focusVisible: true });
        const focusVisible = chapter.matches(":focus-visible"), outline = getComputedStyle(chapter).outlineStyle;
        const key = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
        chapter.dispatchEvent(key);
        const steps = deck.state().steps;
        const touch = (type, y, active) => {
          const point = new Touch({ identifier: 1, target: chapter, clientX: 100, clientY: y });
          chapter.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: active ? [point] : [], changedTouches: [point] }));
        };
        touch("touchstart", 200, true);
        touch("touchend", 100, false);
        const afterSwipe = deck.state().id;
        chapter.scrollTop = chapter.scrollHeight;
        const visible = last.getBoundingClientRect().bottom <= chapter.getBoundingClientRect().bottom + 1;
        last.click();
        return { positions, overflowing, focusVisible, outline, keyPrevented: key.defaultPrevented, steps, afterSwipe, visible, target: deck.state().id };
      });
      assert.ok(result.positions.every(({ head, row }) => head + 23 <= row), JSON.stringify(result.positions));
      assert.equal(result.overflowing, true);
      assert.equal(result.focusVisible, true);
      assert.equal(result.outline, "solid");
      assert.equal(result.keyPrevented, false);
      assert.deepEqual(result.steps, [2, 2]);
      assert.equal(result.afterSwipe, "agenda-band");
      assert.equal(result.visible, true);
      assert.equal(result.target, "agenda-17");
    });
    await t.test("the starter Features agenda stays below its title at every reveal", async () => {
      const p = await page("tutorial?motion=off", 1600, 900);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.go("features", { restart: true });
        await deck.whenSettled();
        await document.fonts.ready;
        const slide = deck.slides[deck.current()].el;
        const head = slide.querySelector(".bh-head"), row = slide.querySelector(".bh-row");
        const positions = [];
        for (let i = 0; i < 5; i++) {
          if (i) deck.step(1);
          positions.push({ head: head.getBoundingClientRect().bottom, row: row.getBoundingClientRect().top });
        }
        return { positions, steps: deck.state().steps, labels: [...row.querySelectorAll("h3")].map(h => h.textContent) };
      });
      assert.deepEqual(result.steps, [4, 4]);
      assert.ok(result.labels.includes("Choose a simulation engine"));
      assert.ok(result.positions.every(({ head, row }) => head + 19 <= row), JSON.stringify(result.positions));
    });
    await t.test("↓ on a column's last example wiggles the dock button once before leaving the band", async () => {
      const p = await page("tutorial?motion=off", 1600, 900);
      const r = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), list = deck.list();
        const kids = list.filter(s => s.parent);
        const last = kids.filter(s => !kids.some(k => k.parent === s.parent && k.index > s.index))[0];
        const vnb = document.querySelector(".cr-vnb");
        const down = repeat => document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", repeat, bubbles: true, cancelable: true }));
        const band = () => deck.slides[deck.current()].band;
        deck.go(last.index, { restart: true });
        await deck.whenSettled();
        const from = band();
        down(false);
        const first = { at: deck.current(), wiggle: vnb.classList.contains("wiggle") };
        down(true);
        const held = deck.current();
        down(false);
        await deck.whenSettled();
        const left = band();
        deck.go(last.index, { restart: true });
        await deck.whenSettled();
        down(false);
        return { last: last.index, first, held, from, left, rewarned: deck.current() === last.index };
      });
      assert.deepEqual(r.first, { at: r.last, wiggle: true }, "the first ↓ stays and wiggles the column button");
      assert.equal(r.held, r.last, "a held ↓ does not skip the warning");
      assert.equal(r.left, r.from + 1, "the next ↓ moves to the next band");
      assert.ok(r.rewarned, "coming back to the last example warns again");
    });
    await t.test("←/→ across a band edge wiggle the dock arrow once before leaving the band", async () => {
      const p = await page("tutorial?motion=off", 1600, 900);
      const r = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), head = deck.list().find(s => s.header && deck.slides[s.index].band > 0);
        document.body.classList.add("compact-nav");
        const key = (k, repeat = false) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, repeat, bubbles: true, cancelable: true }));
        const wig = label => document.querySelector(`.cr-arrows button[aria-label="${label}"]`).classList.contains("wiggle");
        const band = () => deck.slides[deck.current()].band;
        deck.go(head.index, { restart: true });
        await deck.whenSettled();
        const from = band();
        key("ArrowLeft");
        const left1 = { at: deck.current(), wiggle: wig("Previous slide") };
        key("ArrowLeft", true);
        const held = deck.current();
        key("ArrowLeft");
        await deck.whenSettled();
        const left2 = { band: band(), at: deck.current() };
        key("ArrowRight");
        const right1 = { at: deck.current(), wiggle: wig("Next slide") };
        key("ArrowRight");
        await deck.whenSettled();
        return { head: head.index, from, left1, held, left2, right1, right2: deck.current() };
      });
      assert.deepEqual(r.left1, { at: r.head, wiggle: true }, "the first ← on a band header stays and wiggles the previous arrow");
      assert.equal(r.held, r.head, "a held ← does not skip the warning");
      assert.equal(r.left2.band, r.from - 1, "the next ← enters the band above");
      assert.deepEqual(r.right1, { at: r.left2.at, wiggle: true }, "the first → at the band's end stays and wiggles the next arrow");
      assert.equal(r.right2, r.head, "the next → enters the band below");
    });
    await t.test("opt-in reveal states follow deck steps, resets and reduced motion", async () => {
      for (const reduced of [false, true]) {
        const p = await page("?reveal=1&motion=on", 1600, 900,
          [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }]);
        const snapshot = () => p.evaluate(async () => {
          await CracktroDeck.deck().whenSettled();
          return {
            steps: CracktroDeck.deck().state().steps,
            items: [...revealFixture.el.querySelectorAll("[data-step]")].map(el => {
              const css = getComputedStyle(el);
              return {
                states: ["future", "current", "previous"].filter(s => el.classList.contains("cr-reveal-"+s)),
                opacity: css.opacity, transform: css.transform, transition: css.transitionDuration,
              };
            }),
            legacy: revealFixture.el.querySelector(".legacy").className,
          };
        });
        let state = await snapshot();
        assert.deepEqual(state.steps, [0, 2]);
        assert.deepEqual(state.items.map(x => x.states), [["current"], ["future"], ["future"]]);
        assert.equal(state.items[0].opacity, "1");
        assert.equal(state.items[1].opacity, "0.16");
        assert.equal(state.legacy, "legacy on");
        if (reduced) {
          assert.ok(state.items.every(x => x.transform === "none" && x.transition === "0s"));
        } else assert.notEqual(state.items[0].transform, "none");
        assert.equal(await p.evaluate(() => CracktroDeck.deck().step()), true);
        state = await snapshot();
        assert.deepEqual(state.steps, [1, 2]);
        assert.deepEqual(state.items.map(x => x.states), [["previous"], ["current"], ["future"]]);
        assert.equal(state.items[0].opacity, "1", "previous items remain readable");
        assert.equal(state.items[0].transform, "none");
        assert.equal(await p.evaluate(() => CracktroDeck.deck().step(-1)), true);
        assert.deepEqual((await snapshot()).steps, [0, 2]);
        await p.evaluate(() => revealFixture.controller.reset(-1));
        assert.deepEqual((await snapshot()).items.map(x => x.states), [["previous"], ["previous"], ["current"]]);
        await p.evaluate(() => revealFixture.controller.reset());
        assert.deepEqual((await snapshot()).steps, [0, 2]);
        await p.evaluate(() => CracktroDeck.deck().motion(false));
        state = await snapshot();
        assert.ok(state.items.every(x => x.transform === "none" && x.transition === "0s"), "Q disables lift/transitions too");
        await p.evaluate(() => CracktroDeck.deck().go(1));
        assert.deepEqual(await p.evaluate(async () => {
          await CracktroDeck.deck().whenSettled();
          const el = revealFixture.zeroEl.querySelector("[data-step]");
          return [getComputedStyle(el).opacity, el.classList.contains("cr-reveal-current"), CracktroDeck.deck().step()];
        }), ["1", true, false]);
        await p.evaluate(() => CracktroDeck.deck().go(0));
        assert.deepEqual((await snapshot()).steps, [2, 2], "backward slide entry starts at the end");
        await p.evaluate(() => CracktroDeck.deck().go(0, { restart: true }));
        assert.deepEqual((await snapshot()).steps, [0, 2], "navigation restart resets forward");
        assert.deepEqual(await p.evaluate(() => {
          const deck = CracktroDeck.deck();
          deck.go("zero");
          const byId = deck.current();
          deck.go("#reveal");
          const errors = ["missing", NaN].map(t => { try { deck.go(t); } catch (e) { return e.message; } });
          return [byId, deck.current(), errors];
        }), [1, 0, ['CracktroDeck: unknown slide id "missing"; use an id or index from deck().list()', "CracktroDeck: go() needs a slide id or a 0-based integer index, got NaN"]]);
        assert.deepEqual((await snapshot()).steps, [2, 2], "going back by id keeps backward entry at the end");
        assert.deepEqual(await p.evaluate(() => window.errors), []);
      }
    });
    await t.test("opt-in HTML connectors anchor scaled grid/flex cards and preserve steps through lifecycle redraws", async () => {
      const p = await page("?motion=on", 800, 450);
      assert.equal(await p.evaluate(() => document.querySelectorAll(".cr-connect").length), 0);
      await p.evaluate(() => {
        window.connectorFrames = async () => {
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        };
        const { h, connect } = window.connectorKit;
        const a = h("div", { style: { width: "120px", height: "80px" } }, "A");
        const b = h("div", { style: { width: "120px", height: "80px", marginTop: "24px" } }, "B");
        const c = h("div", { style: { width: "120px", height: "80px" } }, "C");
        const nest = el => h("div", { style: { padding: "12px", position: "relative" } }, el);
        const host = h("div", { style: { width: "700px", height: "300px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "35px", border: "6px solid", padding: "20px" } }, nest(a), nest(b), nest(c));
        const handle = connect(host, [[a, b], [a, c]], { step: 1 });
        window.connectorFixture = { a, b, c, host, handle };
        document.querySelector(".fixture").append(host);
        window.connectorProbe = () => {
          const { a, b, c, handle } = window.connectorFixture;
          const paths = [...handle.el.querySelectorAll("path")];
          const point = (path, distance) => {
            const p = path.getPointAtLength(distance);
            const screen = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM());
            return [screen.x, screen.y];
          };
          const rect = el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
          return {
            a: rect(a), b: rect(b), c: rect(c),
            paths: paths.map(path => ({
              d: path.getAttribute("d"), visible: getComputedStyle(path).visibility,
              animation: getComputedStyle(path).animationName,
              ends: path.hasAttribute("d") ? [point(path, 0), point(path, path.getTotalLength())] : null,
            })),
            pointer: getComputedStyle(handle.el).pointerEvents,
            hidden: handle.el.getAttribute("aria-hidden"), errors: window.errors,
          };
        };
        return window.connectorFrames();
      });
      const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < .1, `${actual} should equal ${expected}`);
      let state = await p.evaluate(() => window.connectorProbe());
      assert.deepEqual(state.errors, []);
      assert.equal(state.pointer, "none");
      assert.equal(state.hidden, "true");
      assert.match(state.paths[0].d, / L /, "straight is the default");
      close(state.paths[0].ends[0][0], state.a.right);
      close(state.paths[0].ends[0][1], state.a.cy);
      close(state.paths[0].ends[1][0], state.b.left);
      close(state.paths[0].ends[1][1], state.b.cy);
      assert.equal(state.paths[1].visible, "hidden");
      assert.equal(state.paths[0].animation, "cr-connect-flow");

      await p.evaluate(async () => {
        const { host } = window.connectorFixture;
        Object.assign(host.style, { display: "flex", flexDirection: "column", height: "650px", width: "350px" });
        await window.connectorFrames();
      });
      state = await p.evaluate(() => window.connectorProbe());
      close(state.paths[0].ends[0][0], state.a.cx);
      close(state.paths[0].ends[0][1], state.a.bottom);
      close(state.paths[0].ends[1][0], state.b.cx);
      close(state.paths[0].ends[1][1], state.b.top);
      assert.equal(state.paths[1].visible, "hidden", "ResizeObserver does not reset step");
      await p.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 675, deviceScaleFactor: 1, mobile: false });
      await p.evaluate(() => window.connectorFrames());
      state = await p.evaluate(() => window.connectorProbe());
      close(state.paths[0].ends[1][1], state.b.top);
      assert.equal(state.paths[1].visible, "hidden", "viewport resize retains step");
      await p.evaluate(() => {
        const { b, handle } = window.connectorFixture;
        b.style.transform = "translateX(20px)";
        handle.redraw();
      });
      state = await p.evaluate(() => window.connectorProbe());
      close(state.paths[0].ends[1][0], state.b.cx);

      await p.evaluate(async () => { CracktroDeck.deck().motion(false); window.connectorFixture.handle.step(2); await window.connectorFrames(); });
      state = await p.evaluate(() => window.connectorProbe());
      assert.equal(state.paths[0].animation, "none");
      assert.equal(state.paths[1].visible, "visible", JSON.stringify(state));
      await p.evaluate(() => CracktroDeck.deck().motion(true));
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      await p.evaluate(() => window.connectorFrames());
      assert.equal((await p.evaluate(() => window.connectorProbe())).paths[0].animation, "none");
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
      await p.evaluate(() => window.connectorFrames());
      assert.equal((await p.evaluate(() => window.connectorProbe())).paths[0].animation, "cr-connect-flow");

      const old = state.paths[0].d;
      await p.evaluate(async () => {
        const { host, handle } = window.connectorFixture;
        handle.stop();
        host.style.gap = "80px";
        await window.connectorFrames();
      });
      state = await p.evaluate(() => window.connectorProbe());
      assert.equal(state.paths[0].d, old, "stop disconnects resize observers");
      assert.equal(state.paths[0].animation, "none");
      await p.evaluate(() => window.connectorFixture.handle.start());
      state = await p.evaluate(() => window.connectorProbe());
      assert.notEqual(state.paths[0].d, old);
      assert.equal(state.paths[1].visible, "visible", "restart retains step");
      close(state.paths[0].ends[1][1], state.b.top);
      await p.evaluate(async () => {
        window.connectorFixture.host.style.display = "none";
        await window.connectorFrames();
      });
      assert.equal((await p.evaluate(() => window.connectorProbe())).paths[0].d, null);
      await p.evaluate(async () => {
        window.connectorFixture.host.style.display = "flex";
        await window.connectorFrames();
      });
      assert.equal((await p.evaluate(() => window.connectorProbe())).paths[1].visible, "visible");

      const cleanup = await p.evaluate(() => {
        const { host, a, b, handle } = window.connectorFixture;
        const second = window.connectorKit.connect(host, [[b, a]], { shape: "curve" });
        const path = second.el.querySelector("path");
        const curve = path.getAttribute("d");
        const endpoint = distance => {
          const pt = path.getPointAtLength(distance);
          const p = new DOMPoint(pt.x, pt.y).matrixTransform(path.getScreenCTM());
          return [p.x, p.y];
        };
        const ends = [endpoint(0), endpoint(path.getTotalLength())];
        const positioned = host.style.position;
        handle.destroy(); handle.destroy(); handle.start();
        const remaining = host.querySelectorAll(".cr-connect").length;
        second.destroy();
        return { curve, ends, positioned, remaining, overlays: host.querySelectorAll(".cr-connect").length, position: host.style.position };
      });
      assert.match(cleanup.curve, / C /);
      close(cleanup.ends[0][0], state.b.cx);
      close(cleanup.ends[0][1], state.b.top);
      close(cleanup.ends[1][0], state.a.cx);
      close(cleanup.ends[1][1], state.a.bottom);
      assert.equal(cleanup.positioned, "relative");
      assert.equal(cleanup.remaining, 1);
      assert.equal(cleanup.overlays, 0);
      assert.equal(cleanup.position, "");
    });
    await t.test("WebMCP drives deck playback and presentation controls", async () => {
      const p = await page("?webmcp=mock&motion=off");
      assert.equal(await p.evaluate(() => webMcpTools.size), 7, "all tools register without waitForToolsUntil");
      const savedMode = await p.evaluate(() => localStorage.getItem(preference("cracktro-display-mode")));
      const call = (name, input = {}) => p.evaluate(async ({ name, input }) => {
        const tool = webMcpTools.get("cracktro_" + name);
        return await tool.execute(input, { signal: new AbortController().signal });
      }, { name, input });
      const { slides, tours } = await call("list_slides");
      assert.deepEqual(slides.filter(s => !s.header).map(s => s.id), ["first", "light", "red"]);
      assert.deepEqual(tours.map(tour => [tour.name, tour.slideIds]), [["short", ["first", "light"]], ["fixed", ["light", "red"]]]);
      assert.deepEqual(await p.evaluate(() => [...webMcpTools.values()].filter(t => t.annotations.readOnlyHint).map(t => t.name)),
        ["cracktro_list_slides", "cracktro_get_state", "cracktro_snap_slide"]);
      const initial = await call("get_state");
      assert.equal(initial.mode, "stage");
      assert.equal(initial.captions, false);

      const { step, concurrent } = await p.evaluate(async () => {
        const navigate = webMcpTools.get("cracktro_navigate").execute;
        const first = navigate({ action: "step_forward" });
        const concurrent = await navigate({ action: "next" }).catch(e => e.message);
        return { step: await first, concurrent };
      });
      assert.match(concurrent, /Wait for the current Cracktro transition/);
      assert.equal(step.id, "first");
      assert.equal(step.stepConsumed, true);
      assert.deepEqual(step.steps, [1, 2]);
      const { content } = await call("snap_slide");
      const image = content.find(block => block.type === "image");
      assert.equal(image.mimeType, "image/png");
      assert.equal(Buffer.from(image.data, "base64").subarray(1, 4).toString(), "PNG");
      assert.deepEqual((await call("get_state")).steps, [1, 2]);
      const back = await call("navigate", { action: "step_backward" });
      assert.deepEqual(back.steps, [0, 2]);
      const next = await call("navigate", { action: "next" });
      assert.notEqual(next.id, initial.id);
      assert.equal(next.settled, true);
      assert.equal((await call("navigate", { action: "previous" })).id, "first");
      await assert.rejects(call("navigate", { action: "jump", slideId: "not-a-slide" }), /Unknown Cracktro slide ID/);
      await assert.rejects(call("navigate", { action: "next", slideId: "first" }), /Only jump/);
      await assert.rejects(call("set_tour", { name: "not-a-tour" }), /unknown or empty tour/);
      assert.equal((await call("get_state")).id, "first");

      const toured = await call("set_tour", { name: "short" });
      assert.equal(toured.id, "first");
      assert.equal(toured.tour, "short");
      assert.deepEqual((await call("list_slides")).slides.filter(s => s.inView).map(s => s.id), ["first", "light"]);
      const detour = await call("navigate", { action: "jump", slideId: "red" });
      assert.equal(detour.id, "red");
      assert.equal(detour.tour, null);
      await call("set_tour", { name: "short" });
      assert.equal((await call("set_tour", { name: null })).tour, null);

      assert.equal((await call("set_mode", { mode: "reading" })).mode, "reading");
      assert.deepEqual(await p.evaluate(() => ({
        saved: localStorage.getItem(preference("cracktro-display-mode")),
        query: new URL(location.href).searchParams.get("view"),
        reader: !document.querySelector(".cracktro-reader").hidden,
      })), { saved: savedMode, query: null, reader: true });
      await assert.rejects(call("navigate", { action: "step_forward" }), /only available in stage mode/);
      await assert.rejects(call("set_captions", { enabled: true }), /Switch to stage mode/);
      await assert.rejects(call("snap_slide"), /Switch to stage mode/);
      await call("set_tour", { name: "short" });
      assert.equal((await call("navigate", { action: "next" })).id, "light");
      assert.equal((await call("navigate", { action: "next" })).id, "light", "the end of a tour does not wrap");
      assert.equal((await call("set_mode", { mode: "stage" })).mode, "stage");
      const enabled = await call("set_captions", { enabled: true });
      assert.equal(enabled.captions, true);
      assert.equal(enabled.kiosk, true);
      assert.equal((await call("set_captions", { enabled: false })).captions, false);
      await p.evaluate(() => CracktroDeck.deck().kiosk(false));
      await p.evaluate(() => {
        const dialog = document.createElement("dialog");
        document.body.append(dialog);
        dialog.showModal();
      });
      await assert.rejects(call("navigate", { action: "previous" }), /Close the open Cracktro dialog/);
      assert.equal((await call("get_state")).id, "light");
    });
    await t.test("kiosk mode plays a slide's in-slide steps before moving on", async () => {
      const p = await page("?ki=1000&motion=off");
      const at = () => p.evaluate(() => [CracktroDeck.deck().state().id, step]);
      assert.deepEqual(await at(), ["first", 0]);
      // captions off: their dwell would hold this slide past the 1 s kiosk interval
      await p.evaluate(() => { const d = CracktroDeck.deck(); d.kiosk(true); d.captions(false); });
      const seen = [];
      for (let i = 0; i < 30; i++) {
        const now = await at();
        if (JSON.stringify(seen.at(-1)) !== JSON.stringify(now)) seen.push(now);
        if (now[0] !== "first") break;
        await new Promise(done => setTimeout(done, 100));
      }
      await p.evaluate(() => CracktroDeck.deck().kiosk(false));
      assert.deepEqual(seen.slice(0, 3), [["first", 0], ["first", 1], ["first", 2]]);
      assert.equal(seen.at(-1)[0], "light");
    });
    await t.test("kiosk mode wrapping to the first slide enters it forward, with its steps unrevealed", async () => {
      const p = await page("?ki=1000&motion=off");
      const last = await p.evaluate(() => { const d = CracktroDeck.deck(); d.go(999); return d.state().id; });
      await p.evaluate(() => { const d = CracktroDeck.deck(); d.kiosk(true); d.captions(false); });
      let now = [last, 0];
      for (let i = 0; i < 40 && now[0] !== "first"; i++) {
        await new Promise(done => setTimeout(done, 100));
        now = await p.evaluate(() => [CracktroDeck.deck().state().id, step]);
      }
      await p.evaluate(() => CracktroDeck.deck().kiosk(false));
      assert.deepEqual(now, ["first", 0]);
    });
    await t.test("WebMCP is optional and not registered in special windows", async () => {
      for (const flags of ["webmcp=mock&embed=1", "webmcp=mock&presenter=peer", "webmcp=unavailable"]) {
        const p = await page(`?motion=off&${flags}`);
        assert.equal(await p.evaluate(() => webMcpTools.size), 0);
        assert.deepEqual(await p.evaluate(() => window.errors), []);
      }
      const p = await page("?webmcp=reject&motion=off");
      assert.ok(await p.evaluate(() => warns.some(w => w.includes('could not register WebMCP tool "cracktro_get_state"'))));
      assert.ok(await p.evaluate(() => webMcpTools.has("cracktro_navigate")));
      await p.evaluate(() => CracktroDeck.deck().next());
      assert.notEqual(await p.evaluate(() => CracktroDeck.deck().whenSettled().then(s => s.id)), "first");
    });
    const native = await page("");
    const nativeWebMcp = await native.evaluate(() => typeof document.modelContext?.getTools === "function");
    await t.test("native Chrome WebMCP discovers and executes deck tools", {
      skip: !nativeWebMcp && "Enable Chrome WebMCP (--enable-features=WebMCP) to test the native API",
    }, async () => {
      const result = await native.evaluate(async () => {
        const context = document.modelContext;
        const tools = await context.getTools();
        const call = async (name, input) => {
          const result = await context.executeTool(tools.find(t => t.name === "cracktro_" + name), input);
          return typeof result === "string" ? JSON.parse(result) : result;
        };
        const state = await call("get_state", {});
        const step = await call("navigate", { action: "step_forward" });
        const snapshot = await call("snap_slide", {});
        const image = snapshot.content.find(block => block.type === "image");
        const png = new Image();
        png.src = `data:${image.mimeType};base64,${image.data}`;
        await png.decode();
        const pixels = Object.assign(document.createElement("canvas"), { width: png.width, height: png.height }).getContext("2d");
        pixels.drawImage(png, 0, 0);
        const captured = {
          type: image.mimeType,
          size: [png.width, png.height],
          color: [...pixels.getImageData(1000, 550, 1, 1).data],
          state: await call("get_state", {}),
        };
        const tour = await call("set_tour", { name: null });
        const jump = await call("navigate", { action: "jump", slideId: "red" });
        return { names: tools.map(t => t.name).filter(n => n.startsWith("cracktro_")), state, step, captured, tour, jump };
      });
      assert.equal(result.names.length, 7);
      assert.equal(result.state.id, "first");
      assert.equal(result.step.stepConsumed, true);
      assert.equal(result.step.settled, true);
      assert.deepEqual(result.captured, { type: "image/png", size: [1280, 720], color: [255, 0, 0, 255], state: {
        ...result.state, steps: [1, 2], revision: result.step.revision,
      } });
      assert.equal(result.tour.tour, null);
      assert.equal(result.jump.id, "red");
      assert.equal(result.jump.settled, true);
    });
    await t.test("public h renders deeply nested children as DOM nodes", async () => {
      const p = await page("?motion=0");
      const result = await p.evaluate(() => {
        const { h } = window.CracktroDeck;
        const grid = h("div", {}, [[h("div", {}, "name"), [h("div", {}, "value"), null, [0]]]]);
        return { text: grid.textContent, children: [...grid.children].map(el => el.textContent) };
      });
      assert.deepEqual(result, { text: "namevalue0", children: ["name", "value"] });
    });
    await t.test("public DOM helpers compose SVG children and keep markup-like labels literal", async () => {
      const p = await page("?motion=0");
      const result = await p.evaluate(() => {
        const { h, s, aw } = window.CracktroDeck;
        const label = "<tspan>hi</tspan> & bye";
        const el = h("svg", { class: "diagram", viewBox: "0 0 100 20", width: 100,
          role: "img", "aria-label": "Diagram" },
          s("text", { x: 0, y: 15 }, label), [null, [s("rect", { width: 10, height: 10 })]]);
        const host = h("div", { style: { "--probe": "1" } }, [el]);
        document.querySelector(".fixture").append(host);
        const [text, rect] = el.children;
        return {
          svg: el instanceof SVGSVGElement,
          text: text instanceof SVGTextElement && text.textContent,
          plain: !text.childElementCount && aw.pill({ x: 0, y: 0, w: 100, label }).querySelector("text").firstChild.nodeType === Node.TEXT_NODE,
          rect: rect instanceof SVGRectElement && rect.getBBox().width,
          width: el.getAttribute("width"),
          viewBox: el.getAttribute("viewBox"),
          className: el.getAttribute("class"),
          label: el.getAttribute("aria-label"),
          html: host instanceof HTMLDivElement && host.style.getPropertyValue("--probe"),
        };
      });
      assert.deepEqual(result, {
        svg: true, text: "<tspan>hi</tspan> & bye", plain: true, rect: 10, width: "100", viewBox: "0 0 100 20",
        className: "diagram", label: "Diagram", html: "1",
      });
    });
    await t.test("shared kit labels, local slider keys and opt-in still marks", async () => {
      const p = await page("?motion=1");
      const result = await p.evaluate(() => {
        const { h, svgLabel, rangeInput } = window.connectorKit;
        const label = svgLabel({ fill: "teal", "text-anchor": "middle" });
        const a = label(1, 2, "<b>literal</b>", { fill: "orange" });
        const b = label(3, 4, 0);
        const values = [], keys = [];
        const bounds = { min: 0, max: 2, value: 0, step: .5 };
        const slider = rangeInput("Penalty", bounds, value => values.push(value));
        const host = h("div", {}, slider);
        host.addEventListener("keydown", event => keys.push(event.key));
        for (const key of ["ArrowRight", "Home", "End", "PageUp", "PageDown", "Tab"])
          slider.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        slider.value = "1.5";
        slider.dispatchEvent(new Event("input"));
        const mark = h("span", { class: "cr-motion", style: { "--cr-tween": "opacity 1s", animationName: "probe" } });
        host.append(mark);
        document.querySelector(".fixture").append(host);
        const motion = () => [getComputedStyle(mark).animationName, getComputedStyle(mark).getPropertyValue("--cr-tween").trim()];
        const live = motion();
        host.classList.add("cr-still");
        const still = motion();
        host.classList.remove("cr-still");
        return {
          labels: [a instanceof SVGTextElement, a.textContent, a.childElementCount, a.getAttribute("fill"),
            b.textContent, b.getAttribute("fill"), b.getAttribute("text-anchor"), b.getAttribute("x")],
          slider: [slider.type, slider.getAttribute("aria-label"), values, keys], live, still, restored: motion(),
        };
      });
      assert.deepEqual(result, {
        labels: [true, "<b>literal</b>", 0, "orange", "0", "teal", "middle", "3"],
        slider: ["range", "Penalty", [1.5], ["Tab"]],
        live: ["probe", "opacity 1s"], still: ["none", "none"], restored: ["probe", "opacity 1s"],
      });
      const reduced = await page("?motion=0");
      assert.equal(await reduced.evaluate(() => {
        const mark = window.connectorKit.h("span", { class: "cr-motion", style: { animationName: "probe" } });
        document.querySelector(".fixture").append(mark);
        return getComputedStyle(mark).animationName;
      }), "none");
    });
    await t.test("flow fragments keep wire labels adjacent and race laps append independent SVG marks", async () => {
      const p = await page("?motion=0");
      const result = await p.evaluate(() => {
        const { s, aw } = CracktroDeck;
        const svg = aw.svg({}, s("defs", {}, aw.arrows("test")), aw.edges([
          ["edge", "M0 0L10 10", "p", ["<draft>", "A & B"], 5, 6],
        ], { prefix: "test" }));
        const edge = svg.querySelector("#edge");
        const race = aw.race({ slow: { label: "slow", ms: 100 }, fast: { label: "fast", ms: 25 }, delay: 0 });
        race.tick(1);
        race.tick(101);
        return {
          markers: [...svg.querySelectorAll("defs marker")].map(el => el.id),
          end: edge.getAttribute("marker-end"),
          lines: [...edge.nextElementSibling.children].map(el => [el.localName, el.textContent, el.getAttribute("dy")]),
          laps: [...race.el.querySelectorAll(".cn-tray")].map(tray => tray.querySelectorAll(":scope > svg > path").length),
          marks: [...race.el.querySelectorAll(".cn-tray")].map(tray => tray.querySelectorAll(":scope > svg").length),
        };
      });
      assert.deepEqual(result.markers, ["testP", "testB"]);
      assert.equal(result.end, "url(#testP)");
      assert.deepEqual(result.lines, [["tspan", "<draft>", "0"], ["tspan", "A & B", "26"]]);
      assert.deepEqual(result.marks, [1, 4]);
      assert.ok(result.laps.every((count, i) => count >= result.marks[i]));
    });
    await t.test("slide animations loop eight times per visit by default, then hold their last frame", async () => {
      const p = await page("?motion=1#first", 1280, 720);
      const helpers = await p.evaluate(() => {
        const { s, aw } = CracktroDeck;
        const flow = aw.process({ svg: aw.svg({}, s("circle", { class: "fm-dot" }), s("rect", { id: "n1" })), seq: [[null, "n1"]], start: 100, step: 100, hold: 100 });
        flow.tick(1);
        flow.tick(2551); // 8.5 cycles of 300 ms
        const race = aw.race({ slow: { label: "slow", ms: 100 }, fast: { label: "fast", ms: 50 }, rest: 0, delay: 0 });
        race.tick(1);
        race.tick(851); // 8.5 laps of 100 ms
        return { loops: CracktroDeck.animationLoops(), cycle: flow.cycleIndex, slow: race.el.querySelector(".cn-slow .cn-pill > i").style.width };
      });
      assert.deepEqual(helpers, { loops: 8, cycle: 7, slow: "99%" });
      const css = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), wait = ms => new Promise(done => setTimeout(done, ms));
        document.head.append(Object.assign(document.createElement("style"), { textContent: "@keyframes cr-loop-test { to { opacity: .5 } }" }));
        const probe = document.createElement("i");
        probe.style.animation = "cr-loop-test 2s linear infinite";
        document.querySelector(".slide.active").append(probe);
        await wait(600);
        const [a] = probe.getAnimations();
        const { iterations, fill } = a.effect.getTiming();
        a.currentTime = 15999;
        await wait(100);
        const done = a.playState;
        deck.go(1);
        await deck.whenSettled();
        deck.go(0);
        await deck.whenSettled();
        return { iterations, fill, done, again: a.playState, same: probe.getAnimations()[0] === a, errors: window.errors };
      });
      assert.deepEqual(css, { iterations: 8, fill: "forwards", done: "finished", again: "running", same: true, errors: [] });
      const endless = await page("?motion=1&loops=Infinity#first", 1280, 720);
      const forever = await endless.evaluate(async () => {
        const { s, aw } = CracktroDeck, wait = ms => new Promise(done => setTimeout(done, ms));
        const flow = aw.process({ svg: aw.svg({}, s("circle", { class: "fm-dot" }), s("rect", { id: "n1" })), seq: [[null, "n1"]], start: 100, step: 100, hold: 100 });
        flow.tick(1);
        flow.tick(30151); // 100.5 cycles of 300 ms
        document.head.append(Object.assign(document.createElement("style"), { textContent: "@keyframes cr-loop-test { to { opacity: .5 } }" }));
        const probe = document.createElement("i");
        probe.style.animation = "cr-loop-test 2s linear infinite";
        document.querySelector(".slide.active").append(probe);
        await wait(600);
        const invalid = [0, 2.5, -1, "8", NaN].map(animationLoops => {
          try { CracktroDeck.create({ animationLoops, slides: [] }); } catch (error) { return error.message; }
        });
        return { loops: String(CracktroDeck.animationLoops()), cycle: flow.cycleIndex, iterations: String(probe.getAnimations()[0].effect.getTiming().iterations), invalid };
      });
      assert.deepEqual(forever, {
        loops: "Infinity", cycle: 100, iterations: "Infinity",
        invalid: ["0", "2.5", "-1", '"8"', "NaN"].map(v => `CracktroDeck.create: animationLoops must be a positive integer or Infinity, not ${v}`),
      });
    });
    await t.test("narrow default keeps mobile media behavior and authored helper classes", async () => {
      const p = await page("?motion=0");
      const result = await p.evaluate(() => {
        const style = selector => getComputedStyle(document.querySelector(selector));
        return {
          mobile: style(".viewport-probe").getPropertyValue("--mobile").trim(),
          portrait: style(".viewport-probe").getPropertyValue("--portrait").trim(),
          dotsPosition: style(".fixture .dots").position, dotsWidth: style(".fixture .dots").width,
          runtimeDots: style(".cr-dots").position, progress: style(".fixture .progress").height,
          notes: !!document.querySelector(".cr-notes"), timerArc: !!document.querySelector(".cr-tmr-arc"),
          evidence: style(".fixture .cr-evb").display, helper: style(".fm-pill rect").stroke,
          stage: style(".stage").width, errors: window.errors, events: window.settledEvents.length,
        };
      });
      assert.deepEqual(result.errors, []);
      assert.equal(result.mobile, "1");
      assert.equal(result.portrait, "1");
      assert.equal(result.dotsPosition, "absolute");
      assert.equal(result.dotsWidth, "37px");
      assert.equal(result.runtimeDots, "fixed");
      assert.equal(result.progress, "13px");
      assert.ok(result.notes && result.timerArc && result.events);
      assert.equal(result.evidence, "inline-grid");
      assert.equal(result.helper, "rgb(171, 125, 248)");
      assert.equal(result.stage, "1600px");
      const steps = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const initial = deck.state();
        const start = performance.now();
        const consumed = deck.step();
        const invalidated = deck.state().settled;
        const next = await deck.whenSettled();
        return { initial, consumed, invalidated, next, elapsed: performance.now() - start };
      });
      assert.equal(steps.consumed, true);
      assert.equal(steps.invalidated, false);
      assert.deepEqual(steps.initial.steps, [0, 2]);
      assert.deepEqual(steps.next.steps, [1, 2]);
      assert.equal(steps.next.index, 0);
      assert.ok(steps.elapsed >= 75, `timed remaining() completed too early: ${steps.elapsed}ms`);
    });
    await t.test("query and config force desktop CSS in narrow desktop panes without changing design size", async () => {
      for (const query of ["?motion=0&viewport=1920x1080", "?motion=0&force=1"]) {
        const p = await page(query);
        const result = await p.evaluate(async () => {
          const extra = document.createElement("style");
          extra.textContent = "@media(max-width:640px){.viewport-probe{--mobile:9}}";
          document.head.append(extra);
          await new Promise(requestAnimationFrame);
          const style = getComputedStyle(document.querySelector(".viewport-probe"));
          return {
            mobile: style.getPropertyValue("--mobile").trim(), portrait: style.getPropertyValue("--portrait").trim(),
            width: getComputedStyle(document.querySelector(".stage")).width,
            scaledWidth: document.querySelector(".stage").getBoundingClientRect().width, innerWidth,
          };
        });
        assert.equal(result.mobile, "0");
        assert.equal(result.portrait, "0");
        assert.equal(result.width, "1600px");
        assert.ok(Math.abs(result.scaledWidth - result.innerWidth) < 1);
      }
    });
    await t.test("the pointing dock is arrow, box and zoom side by side, and Ctrl+4 is left to the browser", async () => {
      const p = await page("?motion=0", 1280, 720);
      const result = await p.evaluate(() => {
        const ctrl = (key, code) => !document.dispatchEvent(new KeyboardEvent("keydown", { key, code, ctrlKey: true, bubbles: true, cancelable: true }));
        const tools = [...document.querySelectorAll(".cr-drb:not(.cl)")].map(b => [b.getAttribute("aria-label"), Math.round(b.getBoundingClientRect().left)]).sort((a, b) => a[1] - b[1]);
        const zoomed = ctrl("1", "Digit1");
        ctrl("1", "Digit1");
        return { tools, zoomed, ctrl4: ctrl("4", "Digit4"), spot: !!document.querySelector(".cr-spot, .spotting") };
      });
      assert.deepEqual(result.tools.map(([label]) => label), ["Zoom", "Draw boxes", "Draw arrows"]);
      assert.deepEqual(result.tools.slice(1).map(([, x], i) => x - result.tools[i][1]), [40, 40]);
      assert.equal(result.zoomed, true);
      assert.equal(result.ctrl4, false);
      assert.equal(result.spot, false);
    });
    await t.test("drawing controls change ink without recoloring deck text", async () => {
      for (const presenter of [false, true]) {
        const p = await page(`?motion=0&scheme=auto${presenter ? "&presenter=peer" : ""}`, 1280, 720,
          [{ name: "prefers-color-scheme", value: presenter ? "dark" : "light" }]);
        const paint = await p.evaluate(async presenter => {
          const text = () => getComputedStyle(document.querySelector(".fixture .kicker")).color;
          const tool = document.querySelector(presenter ? '.cr-prv-ctl [data-ink="box"]' : ".cr-drb.ar");
          const color = async () => {
            await Promise.all(tool.getAnimations().map(a => a.finished));
            return getComputedStyle(tool).color;
          };
          const initial = text();
          tool.click();
          const yellow = await color();
          document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
          return { initial, yellow, blue: await color(), text: text(), pressed: tool.ariaPressed };
        }, presenter);
        const ink = presenter ? "rgb(238, 241, 244)" : "rgb(24, 37, 50)";
        assert.deepEqual(paint, { initial: ink, yellow: "rgb(255, 225, 53)", blue: "rgb(68, 147, 248)", text: ink, pressed: "true" });
        await p.send("Page.close");
      }
    });
    await t.test("classic starter skins render solid canvases and temporarily override auto mode", async () => {
      const p = await page("tutorial?motion=off&skin=all-white", 960, 540, [{ name: "prefers-color-scheme", value: "dark" }]);
      const probe = () => p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        await deck.whenSettled();
        const pixels = selector => {
          const canvas = document.querySelector(selector);
          return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        };
        const bg = pixels("canvas.cr-bg");
        const pixel = [...bg.slice(0, 4)];
        return {
          skin: deck.skin(), scheme: deck.scheme(), pixel,
          solid: bg.every((channel, i) => channel === pixel[i % 4]),
          gridless: pixels("canvas.cr-gridc").every(channel => channel === 0),
          switchDisabled: document.querySelector(".cr-smp-scheme").disabled,
        };
      });
      assert.deepEqual(await probe(), {
        skin: "all-white", scheme: "light", pixel: [255, 255, 255, 255], solid: true, gridless: true, switchDisabled: true,
      });
      await p.evaluate(() => {
        const deck = CracktroDeck.deck();
        deck.scheme("light");
        deck.skin("all-dark");
        deck.go(deck.list().find(slide => slide.id === "design-a-theme").index);
      });
      assert.deepEqual(await probe(), {
        skin: "all-dark", scheme: "dark", pixel: [13, 17, 23, 255], solid: true, gridless: true, switchDisabled: true,
      });
      await p.evaluate(() => CracktroDeck.deck().skin("night"));
      assert.equal(await p.evaluate(() => CracktroDeck.deck().scheme()), "light", "leaving the classic skin restores the viewer's pick");
      await p.evaluate(() => {
        CracktroDeck.deck().scheme(null);
        localStorage.removeItem(preference("aw-skin"));
      });
    });
    await t.test("the tutorial defaults to the GitHub skin in both color schemes", async () => {
      const p = await page("tutorial?motion=off", 960, 540, [{ name: "prefers-color-scheme", value: "dark" }]);
      const probe = () => p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        await deck.whenSettled();
        const bg = document.querySelector("canvas.cr-bg");
        const data = bg.getContext("2d").getImageData(0, 0, bg.width, bg.height).data;
        const pixel = [...data.slice(0, 4)];
        const root = getComputedStyle(document.documentElement);
        return {
          skin: deck.skin(), scheme: deck.scheme(), pixel,
          solid: data.every((channel, i) => channel === pixel[i % 4]),
          accent: root.getPropertyValue("--ui-accent").trim(), canvas: root.getPropertyValue("--gh-canvas").trim(),
          surface: root.getPropertyValue("--surface").trim(),
          css: document.getElementById("cracktro-skin").textContent.includes(".bh-row li"),
          frozen: Object.isFrozen(CracktroDeck.skins.github.light),
        };
      });
      assert.deepEqual(await probe(), {
        skin: "github", scheme: "dark", pixel: [13, 17, 23, 255], solid: true,
        accent: "#3fb950", canvas: "#0d1117", surface: "#0d1117", css: true, frozen: true,
      });
      await p.evaluate(() => CracktroDeck.deck().skin("night"));
      assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--surface").trim()), "#151b23");
      await p.evaluate(() => CracktroDeck.deck().skin("github"));
      await p.evaluate(() => CracktroDeck.deck().scheme("light"));
      assert.deepEqual(await probe(), {
        skin: "github", scheme: "light", pixel: [241, 245, 242, 255], solid: true,
        accent: "#08872b", canvas: "#f1f5f2", surface: "#f1f5f2", css: true, frozen: true,
      });
      await p.evaluate(() => CracktroDeck.deck().skin("night"));
      assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--surface").trim()), "#ffffff");
      await p.evaluate(() => {
        const deck = CracktroDeck.deck();
        deck.scheme(null);
        deck.skin("night");
      });
      const after = await probe();
      assert.equal(after.scheme, "dark", "leaving the skin restores the viewer's preference");
      assert.equal(after.canvas, "", "the skin's tokens are removed");
      assert.equal(after.css, false, "the skin's css is removed");
      await p.evaluate(() => localStorage.removeItem(preference("aw-skin")));
    });
    await t.test("presentation skins switch typography and release their scheme and styling on exit", async () => {
      const p = await page("tutorial?motion=off&skin=academic", 960, 540, [{ name: "prefers-color-scheme", value: "dark" }]);
      const probe = () => p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        await deck.whenSettled();
        const root = getComputedStyle(document.documentElement);
        const canvas = document.querySelector("canvas.cr-bg");
        const slide = document.querySelector(".stage .slide.active") || document.querySelector(".stage");
        const table = slide.appendChild(document.createElement("table"));
        const formula = slide.appendChild(CracktroDeck.math('"H"_2"O"'));
        const result = {
          skin: deck.skin(), scheme: deck.scheme(),
          pixel: [...canvas.getContext("2d").getImageData(0, 0, 1, 1).data],
          heading: root.getPropertyValue("--display").trim(),
          citation: root.getPropertyValue("--academic-navy").trim(),
          blue: root.getPropertyValue("--sci-blue").trim(),
          tableTop: getComputedStyle(table).borderTopWidth,
          mathFont: getComputedStyle(formula).fontFamily,
          up: root.getPropertyValue("--biz-up").trim(),
          numerals: getComputedStyle(document.querySelector(".stage")).fontVariantNumeric,
        };
        table.remove();
        formula.remove();
        return result;
      });
      const academic = await probe();
      assert.equal(academic.skin, "academic");
      assert.equal(academic.scheme, "light");
      assert.deepEqual(academic.pixel, [255, 255, 255, 255]);
      assert.match(academic.heading, /Georgia/);
      assert.equal(academic.citation, "#18365f");
      await p.evaluate(() => CracktroDeck.deck().skin("science"));
      const science = await probe();
      assert.equal(science.skin, "science");
      assert.equal(science.scheme, "light");
      assert.deepEqual(science.pixel, [255, 255, 255, 255]);
      assert.match(science.heading, /Helvetica/);
      assert.equal(science.citation, "");
      assert.equal(science.blue, "#0072b2");
      assert.equal(science.tableTop, "2px", "booktabs rules");
      assert.match(science.mathFont, /STIX Two Math/);
      await p.evaluate(() => CracktroDeck.deck().skin("business"));
      const business = await probe();
      assert.equal(business.skin, "business");
      assert.equal(business.scheme, "light");
      assert.deepEqual(business.pixel, [255, 255, 255, 255]);
      assert.match(business.heading, /^"Segoe UI"/);
      assert.equal(business.citation, "", "Academic tokens are removed");
      assert.equal(business.up, "#067647");
      assert.match(business.numerals, /tabular-nums/);
      for (const [name, family, scheme = "light"] of [
        ["editorial", /Bodoni/], ["fieldbook", /Courier/], ["workshop", /ui-rounded/],
        ["poster", /Impact/], ["gallery", /Helvetica Neue/, "dark"],
        ["circuit", /Monaspace Neon/, "dark"], ["folio", /Palatino/], ["tempo", /Mona Sans/, "dark"],
        ["transit", /Frutiger/], ["storybook", /Cooper Black/],
        ["broadcast", /Impact/, "dark"], ["courtroom", /Palatino/], ["weather", /Avenir Next/, "dark"],
        ["flightdeck", /Roboto Condensed/, "dark"], ["playbill", /Bodoni/, "dark"],
        ["tabletop", /Garamond/], ["comics", /Arial Black/], ["recipe", /Book Antiqua/],
        ["pattern", /Century Gothic/], ["chalkboard", /Comic Sans MS/, "dark"],
      ]) {
        for (const type of ["keyDown", "keyUp"]) {
          await p.send("Input.dispatchKeyEvent", { type, key: "t", code: "KeyT", windowsVirtualKeyCode: 84 });
        }
        const current = await probe();
        assert.equal(current.skin, name);
        assert.equal(current.scheme, scheme);
        assert.match(current.heading, family);
        assert.equal(current.up, "");
        if (name === "chalkboard") assert.deepEqual(current.pixel, [21, 37, 34, 255]);
      }
      await p.evaluate(() => CracktroDeck.deck().skin("github"));
      const github = await probe();
      assert.equal(github.scheme, "dark");
      assert.equal(github.citation, "");
      assert.equal(github.blue, "");
      assert.notEqual(github.tableTop, "2px");
      assert.doesNotMatch(github.mathFont, /STIX Two Math/);
      assert.doesNotMatch(github.heading, /Georgia|Helvetica|^"Segoe UI"/);
      assert.equal(github.up, "");
      assert.doesNotMatch(github.numerals, /tabular-nums/);
      await p.evaluate(() => localStorage.removeItem(preference("aw-skin")));
    });
    await t.test("Lab Paper renders scientific figures and code on a light canvas, then releases its styles", async () => {
      const p = await page("tutorial?motion=off&skin=labpaper", 960, 540, [{ name: "prefers-color-scheme", value: "dark" }]);
      const probe = () => p.evaluate(async () => {
        const { h, ansi, deck: activeDeck } = CracktroDeck;
        const deck = activeDeck();
        await deck.whenSettled();
        const label = h("strong", {}, "FIG. 01");
        const grid = h("div", { class: "labpaper-grid" }, "Plot");
        const figure = h("figure", { class: "labpaper-figure" }, h("figcaption", {}, label), grid);
        const panel = ansi("Sample output");
        document.querySelector(".stage").append(figure, panel);
        const canvas = document.querySelector("canvas.cr-bg");
        const result = {
          scheme: deck.scheme(),
          pixel: [...canvas.getContext("2d").getImageData(0, 0, 1, 1).data],
          figure: getComputedStyle(figure).backgroundColor,
          label: getComputedStyle(label).color,
          grid: getComputedStyle(grid).backgroundSize,
          panel: getComputedStyle(panel).backgroundColor,
        };
        figure.remove();
        panel.remove();
        return result;
      });
      assert.deepEqual(await probe(), {
        scheme: "light", pixel: [247, 248, 245, 255], figure: "rgb(255, 255, 255)",
        label: "rgb(23, 76, 222)", grid: "22px 22px", panel: "rgb(18, 36, 62)",
      });
      await p.evaluate(() => CracktroDeck.deck().skin("night"));
      const night = await probe();
      assert.equal(night.scheme, "dark");
      assert.equal(night.figure, "rgba(0, 0, 0, 0)");
      assert.equal(night.grid, "auto");
      assert.notEqual(night.panel, "rgb(18, 36, 62)");
      await p.evaluate(() => localStorage.removeItem(preference("aw-skin")));
    });
    await t.test("Koka styles the stage and ANSI code and releases the viewer's dark preference on exit", async () => {
      const p = await page("tutorial?motion=off&skin=koka", 960, 540, [{ name: "prefers-color-scheme", value: "dark" }]);
      const probe = () => p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        await deck.whenSettled();
        const stage = document.querySelector(".stage");
        const panel = stage.appendChild(CracktroDeck.ansi("\x1b[34mfun\x1b[0m greet()"));
        const heading = stage.appendChild(CracktroDeck.h("h2", {}, "Koka"));
        const canvas = document.querySelector("canvas.cr-bg");
        const result = {
          skin: deck.skin(), scheme: deck.scheme(),
          pixel: [...canvas.getContext("2d").getImageData(0, 0, 1, 1).data],
          margin: getComputedStyle(stage, "::before").backgroundImage,
          heading: getComputedStyle(heading).color,
          font: getComputedStyle(heading).fontFamily,
          panel: getComputedStyle(panel).backgroundColor,
          border: getComputedStyle(panel).borderTopColor,
          keyword: getComputedStyle(panel.querySelector(".cr-ansi-fg")).color,
        };
        panel.remove();
        heading.remove();
        return result;
      });
      const koka = await probe();
      assert.equal(koka.skin, "koka");
      assert.equal(koka.scheme, "light");
      assert.deepEqual(koka.pixel, [255, 250, 205, 255]);
      assert.match(koka.margin, /radial-gradient.*rgb\(180, 40, 40\)/);
      assert.equal(koka.heading, "rgb(180, 40, 40)");
      assert.match(koka.font, /^Calibri/);
      assert.equal(koka.panel, "rgb(255, 255, 255)");
      assert.equal(koka.border, koka.heading);
      assert.equal(koka.keyword, "rgb(32, 32, 173)");
      for (const type of ["keyDown", "keyUp"]) {
        await p.send("Input.dispatchKeyEvent", { type, key: "t", code: "KeyT", windowsVirtualKeyCode: 84 });
      }
      const night = await probe();
      assert.equal(night.skin, "night");
      assert.equal(night.scheme, "dark");
      assert.equal(night.margin, "none");
      assert.notEqual(night.panel, koka.panel);
      await p.evaluate(() => localStorage.removeItem(preference("aw-skin")));
    });
    await t.test("Dracula code tour steps through stops and device frames keep their shape in both schemes", async () => {
      const p = await page("dracula-fixture/?motion=off#tour", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }]);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        await deck.whenSettled();
        const [tour, phone] = deck.slides;
        const lit = () => [...tour.el.querySelectorAll(".cr-ansi-l.dr-on")].map(l => +l.dataset.line);
        const pre = tour.el.querySelector(".cr-ansi");
        const state = () => ({ lit: lit(), steps: tour.steps(), note: tour.el.querySelector(".dr-tour-note").textContent,
          where: tour.el.querySelector(".dr-tour-where").textContent, focus: pre.classList.contains("dr-focus") });
        const visited = [state()];
        while (tour.onNext()) visited.push(state());
        const back = tour.onPrev() && state();
        const keyword = getComputedStyle(pre.querySelector(".cr-ansi-fg")).color;
        const light = { canvas: getComputedStyle(document.body).backgroundColor, panel: getComputedStyle(pre).backgroundColor,
          ink: getComputedStyle(document.documentElement).getPropertyValue("--dracula-pink").trim() };
        deck.scheme("dark");
        await deck.whenSettled();
        const dark = { canvas: getComputedStyle(document.body).backgroundColor, panel: getComputedStyle(pre).backgroundColor,
          ink: getComputedStyle(document.documentElement).getPropertyValue("--dracula-pink").trim() };
        deck.go(1);
        await deck.whenSettled();
        const frame = phone.el.querySelector(".dr-frame-phone"), img = frame.querySelector("img");
        await img.decode();
        const box = frame.getBoundingClientRect(), slide = phone.el.getBoundingClientRect();
        let thrown = "";
        try { CracktroDeck.skins.dracula.slideTemplates.codeTour({ group: "x", title: "x", code: "a", stops: [{ lines: [2], note: "n" }] }); } catch (e) { thrown = e.message; }
        return { visited, back, keyword, light, dark, ratio: +(box.width / box.height).toFixed(2), inside: box.bottom <= slide.bottom && box.top >= slide.top,
          alt: img.alt, caption: phone.el.querySelector("figcaption").textContent, thrown, errors };
      });
      assert.deepEqual(result.visited, [
        { lit: [10], steps: [0, 2], note: "Export one handler.", where: "Line 10", focus: true },
        { lit: [11, 12], steps: [1, 2], note: "Authenticate first.", where: "Lines 11–12", focus: true },
        { lit: [], steps: [2, 2], note: "The whole flow.", where: "Whole file", focus: false },
      ]);
      assert.deepEqual(result.back.lit, [11, 12]);
      assert.equal(result.keyword, "rgb(255, 121, 198)", "ANSI magenta is Dracula pink");
      assert.deepEqual(result.light, { canvas: "rgb(255, 255, 255)", panel: "rgb(40, 42, 54)", ink: "#a3144d" });
      assert.deepEqual(result.dark, { canvas: "rgb(40, 42, 54)", panel: "rgb(40, 42, 54)", ink: "#ff79c6" });
      assert.equal(result.ratio, 0.46);
      assert.equal(result.inside, true);
      assert.equal(result.alt, "Mona");
      assert.equal(result.caption, "The app");
      assert.match(result.thrown, /stops\[0\]\.lines must list line numbers in 1-1/);
      assert.deepEqual(result.errors, []);
      await p.send("Page.close");
    });
    await t.test("GitHub Mona templates render bundled art and settle with reduced motion", async () => {
      const p = await page("mona-fixture/?motion=off#opening", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }]);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const [opening, concept] = deck.slides;
        const art = await Promise.all([opening, concept].map(async ({ el }) => {
          const svgImage = el.querySelector("image");
          const image = new Image();
          image.src = svgImage.href.baseVal;
          await image.decode();
          return [new URL(image.src).pathname, image.naturalWidth, svgImage.closest("[aria-hidden=true]") !== null];
        }));
        const image = opening.el.querySelector("image");
        const transform = () => image.transform.baseVal.getItem(0).matrix.e;
        const title = {
          heading: opening.el.querySelector("h1").textContent, position: transform(), remaining: opening.remaining(),
          light: getComputedStyle(opening.el).backgroundColor,
        };
        deck.scheme("dark");
        await deck.whenSettled();
        title.dark = getComputedStyle(opening.el).backgroundColor;
        deck.go(1);
        await deck.whenSettled();
        const mascot = concept.el.querySelector(".cn-mascot");
        const copy = concept.el.querySelector(".cn-copy");
        const still = getComputedStyle(mascot.querySelector("svg")).animationName === "none";
        const noOverlap = copy.getBoundingClientRect().left >= mascot.getBoundingClientRect().right - 0.5;
        const capture = await deck.capture("concept", { image: false });
        deck.motion(true);
        const bobbing = getComputedStyle(mascot.querySelector("svg")).animationName.includes("cn-bob");
        deck.go(0);
        const entering = opening.remaining() > 0 && transform() < 0;
        await deck.whenSettled();
        return { art, title, still, noOverlap, capture: capture.final, bobbing, entering, finished: transform() === 0 && opening.remaining() === 0 };
      });
      assert.deepEqual(result, {
        art: [
          ["/mona-engine/assets/github-skin/universe-mona.webp", 1085, true],
          ["/mona-engine/assets/github-skin/mona-full.png", 411, true],
        ],
        title: { heading: "Build a better loop", position: 0, remaining: 0, light: "rgb(241, 245, 242)", dark: "rgb(13, 17, 23)" },
        still: true, noOverlap: true, capture: "steps", bobbing: true, entering: true, finished: true,
      });
      await p.send("Page.close");
    });
    await t.test("split workshop templates preserve course content beside SVG and stepped visualizations", async () => {
      const p = await page("/split-slide.browser.fixture.html#actions", 1280, 720, [
        { name: "prefers-reduced-motion", value: "reduce" },
      ]);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const [actions, agentic, run, plain] = ["actions", "agentic", "run", "plain"]
          .map(id => deck.slides.find(slide => slide.id === id));
        const splitContent = [...actions.el.querySelector(".course-template").childNodes];
        const plainContent = plain.el.childNodes;
        const sameContent = splitContent.length === plainContent.length &&
          splitContent.every((node, i) => node.isEqualNode(plainContent[i]));
        const fits = [];
        for (const slide of [actions, agentic, run]) {
          deck.go(slide.id);
          await deck.whenSettled();
          const [left, right] = slide.el.children;
          const l = left.getBoundingClientRect(), r = right.getBoundingClientRect();
          const visual = right.firstElementChild.getBoundingClientRect();
          const checkpoint = left.querySelector(".course-checkpoint").getBoundingClientRect();
          fits.push(l.width > r.width && r.width > 0 && Math.abs(l.right - r.left) < 1 &&
            Math.abs(r.bottom - slide.el.getBoundingClientRect().bottom) < 1 &&
            visual.width > 0 && visual.height > 0 && visual.left >= r.left && visual.right <= r.right &&
            visual.top >= r.top && visual.bottom <= r.bottom && checkpoint.bottom <= l.bottom);
        }
        const img = actions.el.querySelector("img");
        await img.decode();
        return {
          sameContent, fits, imageLoaded: img.naturalWidth > 0 && Boolean(img.alt),
          nestedSlides: actions.el.querySelectorAll(".slide").length,
          plain: plain.el.matches(".slide.course-template") && !plain.el.querySelector(".cr-split-visual"),
          headings: deck.list().filter(s => ["actions", "agentic", "run"].includes(s.id)).map(s => s.heading),
          notes: actions.notes === plain.notes,
        };
      });
      assert.deepEqual(result, {
        sameContent: true, fits: [true, true, true], imageLoaded: true, nestedSlides: 0, plain: true,
        headings: ["GitHub Actions basics", "An agentic workflow", "Watch a workflow run"], notes: true,
      });
      assert.deepEqual(await p.evaluate(async () => {
        const d = CracktroDeck.deck(), slide = d.slides.find(s => s.id === "run");
        const state = () => slide.el.querySelector('[data-step="1"]').classList.contains("cr-reveal-current");
        const before = state();
        const consumed = d.step();
        await d.whenSettled();
        return [consumed, before, state(), slide.steps()];
      }), [true, false, true, [1, 2]]);

      const starterPage = await page("tutorial?motion=off#feature-split-slide", 1280, 720);
      assert.deepEqual(await starterPage.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const slide = deck.slides[deck.current()];
        const lesson = slide.el.querySelector(".ct-split-lesson");
        const before = lesson.textContent;
        const current = () => slide.el.querySelector(".ct-split-flow .cr-reveal-current strong").textContent;
        const labels = [current()];
        for (let i = 0; i < 2; i++) {
          deck.step();
          await deck.whenSettled();
          labels.push(current());
        }
        return { id: slide.id, group: slide.group, labels, fixedLesson: before === lesson.textContent };
      }), {
        id: "feature-split-slide", group: "features",
        labels: ["Queued", "In progress", "Completed"], fixedLesson: true,
      });
    });

    await t.test("a band template renders its context as the band's title slide and fits it above the tiles", async () => {
      const p = await page("?band=1&motion=off#first", 1600, 900);
      await p.evaluate(async () => {
        await document.fonts.ready;
        const deck = CracktroDeck.deck();
        deck.go("dark-band");
        await deck.whenSettled();
      });
      const { nodes } = await p.send("Accessibility.getFullAXTree");
      assert.ok(nodes.some(n => n.role.value === "heading" && n.name?.value === "Agents behind a remarkably careful boundary"));
      const r = await p.evaluate(() => {
        const deck = CracktroDeck.deck(), list = deck.list();
        const el = deck.slides[list.find(s => s.id === "dark-band").index].el, head = el.querySelector(".bh-head"), h2 = head.querySelector("h2");
        let thrown = "";
        try { CracktroDeck.create({ slides: [], bands: { x: { title: "X", colour: "red" } } }); } catch (e) { thrown = e.message; }
        return {
          headers: list.filter(s => s.header).map(s => s.id),
          kicker: head.querySelector(".kicker").textContent,
          icon: !!head.querySelector(".bh-ic svg path"),
          sub: head.querySelector(".bh-sub").textContent,
          question: head.querySelector(".bh-q").textContent,
          shrunk: parseFloat(h2.style.fontSize) < 150,
          fitsWidth: h2.scrollWidth <= head.clientWidth + 1,
          aboveTiles: head.offsetTop + head.offsetHeight <= el.querySelector(".bh-row").offsetTop,
          tile: el.querySelector(".bh-t").textContent,
          tuple: [...document.querySelectorAll(".bh .bh-q")].length,
          notes: deck.slides[list.find(s => s.id === "dark-band").index].notes,
          thrown,
        };
      });
      assert.deepEqual(r.headers, ["dark-band", "light"]);
      assert.equal(r.kicker, "Part 01 / 02Threat model");
      assert.equal(r.icon, true);
      assert.equal(r.sub, "Design every workflow as if the agent is already compromised, then prove the walls hold");
      assert.equal(r.question, "What can a compromised agent still reach?");
      assert.ok(r.shrunk && r.fitsWidth && r.aboveTiles, JSON.stringify(r));
      assert.equal(r.tile, "A long slide heading tells you what the slide demonstrates");
      assert.equal(r.tuple, 1, "the tuple form renders no question");
      assert.match(r.notes, /Why: Design every workflow .* walls hold\. What can a compromised agent still reach\?\n/);
      assert.match(r.thrown, /bands\.x has unknown key\(s\) colour/);
    });

    await t.test("flow output boxes pair their default icon and surface in both schemes", async () => {
      const fills = async scheme => (await page(`?scheme=${scheme}&motion=off`, 1280, 720)).evaluate(() => {
        const box = document.querySelector("#tipBox");
        return [...new Set([...box.querySelectorAll(":scope > rect:not(.fm-halo), :scope > g path")].map(el => getComputedStyle(el).fill))];
      });
      assert.deepEqual(await fills("dark"), ["rgb(13, 17, 23)", "rgb(240, 246, 252)"]);
      assert.deepEqual(await fills("light"), ["rgb(246, 248, 250)", "rgb(31, 35, 40)"]);
    });

    await t.test("the author's scheme picks light or dark bands; the viewer's preference and skins never switch it", async () => {
      const probe = () => {
        const bg = document.querySelector("canvas.cr-bg");
        return {
          scheme: document.documentElement.dataset.scheme, light: document.body.classList.contains("light"),
          html: getComputedStyle(document.documentElement).backgroundColor,
          pixel: [...bg.getContext("2d").getImageData(1, 1, 1, 1).data.slice(0, 3)],
          errors: window.errors,
        };
      };
      const dark = await (await page("?motion=0", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }])).evaluate(probe);
      assert.deepEqual(dark.errors, []);
      assert.equal(dark.scheme, "dark");
      assert.equal(dark.light, false, "prefers-color-scheme: light does not lighten a dark deck");
      assert.ok(dark.pixel.every(v => v < 40), `dark canvas ${dark.pixel}`);
      const p = await page("?motion=0&scheme=light", 1280, 720, [{ name: "prefers-color-scheme", value: "dark" }]);
      const light = await p.evaluate(probe);
      assert.deepEqual(light.errors, []);
      assert.equal(light.scheme, "light");
      assert.equal(light.light, true, "an untyped band is light under scheme light, whatever the viewer prefers");
      assert.equal(light.html, "rgb(246, 248, 250)");
      assert.deepEqual(light.pixel, [255, 255, 255], "the skin's light layer applies and its band.light: false is ignored");
      const invalid = await p.evaluate(() => {
        try {
          CracktroDeck.create({ scheme: "sepia", slides: [] });
        } catch (error) {
          return { message: error.message, scheme: document.documentElement.dataset.scheme };
        }
      });
      assert.deepEqual(invalid, { message: 'CracktroDeck.create: scheme must be "dark", "light" or "auto", not "sepia"', scheme: "light" });
      assert.equal(await p.evaluate(() => document.getElementById("cracktro-auto-light")), null, "authored-light bands derive nothing");
    });
    await t.test("Search result numbers retain AA contrast when keyboard selection leaves the hovered row", async () => {
      for (const scheme of ["light", "dark"]) {
        const p = await page(`?scheme=${scheme}`, 1440, 900);
        const press = async key => {
          for (const type of ["keyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key });
        };
        await press("/");
        const point = await p.evaluate(() => {
          const { x, y, width, height } = document.querySelector("#fz-o-1 .cr-fz-n").getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        });
        await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
        await press("ArrowDown");
        const paint = await p.evaluate(async () => {
          const row = document.querySelector("#fz-o-1");
          await Promise.all(row.getAnimations({ subtree: true }).map(a => a.finished));
          return {
            hovered: row.matches(":hover"), selected: row.ariaSelected, active: document.activeElement.getAttribute("aria-activedescendant"),
            fg: getComputedStyle(row.querySelector(".cr-fz-n")).color, bg: getComputedStyle(row).backgroundColor,
          };
        });
        assert.deepEqual([paint.hovered, paint.selected, paint.active], [true, "false", "fz-o-2"]);
        assert.match(paint.bg, /^rgb\(/, "the hover background is opaque");
        const a = luminance(paint.fg), b = luminance(paint.bg);
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        assert.ok(ratio >= 4.5, `${scheme}: ${paint.fg} on ${paint.bg} has contrast ${ratio}:1`);
        await p.send("Page.close");
      }
    });
    await t.test("scheme auto follows the viewer's preference live, deriving light colours; a light skin forces light", async () => {
      const probe = () => {
        const q = sel => getComputedStyle(document.querySelector(sel));
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.fillStyle = q(".mix-bg").backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        return {
          scheme: document.documentElement.dataset.scheme, api: CracktroDeck.deck().scheme(),
          light: document.body.classList.contains("light"), derived: document.body.classList.contains("cr-auto-light"),
          html: getComputedStyle(document.documentElement).backgroundColor,
          h1: q(".fixture h1").color, shadow: q(".fixture h1").textShadow, keep: q(".fixture .keep").color,
          inline: q(".fixture .inl").color, inlineStyle: document.querySelector(".fixture .inl").style.color,
          border: q(".fixture .inl").borderTopColor, svg: q(".fixture .svgfill").fill,
          plot: [q(".svgfill").stroke, q(".svgpoint").fill, q(".svgpoint").stroke],
          mix: [...ctx.getImageData(0, 0, 1, 1).data], gradient: q(".gradient-bg").backgroundImage,
          repeat: q(".gradient-bg").backgroundRepeat,
          events: window.schemeEvents, errors: window.errors,
        };
      };
      const p = await page("?motion=0&scheme=auto", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }]);
      await p.evaluate(() => { window.schemeEvents = []; addEventListener("cracktro:scheme", e => schemeEvents.push(e.detail.scheme)); });
      const light = await p.evaluate(probe);
      assert.deepEqual(light.errors, []);
      assert.equal(light.scheme, "light");
      assert.equal(light.api, "light");
      assert.ok(light.light && light.derived, "a dark-authored band is shown as a derived light band");
      assert.ok(luminance(light.html) > 0.85, `pale canvas ${light.html}`);
      assert.ok(luminance(light.h1) < 0.05, `deck CSS text mirrored dark: ${light.h1}`);
      assert.match(light.shadow, /rgb\(/);
      assert.ok(luminance(light.shadow) < 0.2, `deck CSS shadow colour mirrored: ${light.shadow}`);
      assert.equal(light.keep, "rgb(1, 2, 3)", "the author's own .light rule wins over the derived one");
      assert.match(light.inlineStyle, /light-dark\(/);
      assert.ok(luminance(light.inline) < 0.2, `inline colour mirrored: ${light.inline}`);
      assert.ok(luminance(light.border) < 0.2, `inline border keeps its alpha and mirrors: ${light.border}`);
      assert.ok(luminance(light.svg) < 0.05, `SVG fill attribute mirrored: ${light.svg}`);
      assert.deepEqual(light.plot, ["rgb(21, 72, 153)", "rgb(21, 72, 153)", "rgb(18, 52, 86)"]);
      assert.ok(light.mix.slice(0, 3).every(v => v > 200) && light.mix[3] === 255, `inline variable mix: ${light.mix}`);
      const stops = light.gradient.match(/rgb\([^)]*\)/g);
      assert.equal(stops?.length, 2, `variable gradient: ${light.gradient}`);
      assert.ok(stops.every(stop => luminance(stop) > 0.8), `both gradient stops are light: ${light.gradient}`);
      assert.equal(light.repeat, "no-repeat");
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
      // colours ease even with motion off (a 1ms transition), so let a few frames run before reading them
      const frames = () => p.evaluate(() => new Promise(done => {
        getComputedStyle(document.body).color;
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100);
      }));
      await frames();
      const dark = await p.evaluate(probe);
      assert.equal(dark.scheme, "dark");
      assert.equal(dark.api, "dark");
      assert.ok(!dark.light && !dark.derived);
      assert.equal(dark.h1, "rgb(240, 246, 252)");
      assert.equal(dark.keep, "rgb(255, 255, 255)");
      assert.equal(dark.inline, "rgb(121, 192, 255)");
      assert.equal(dark.svg, "rgb(240, 246, 252)");
      assert.deepEqual(dark.plot, ["rgb(136, 187, 255)", "rgb(136, 187, 255)", "rgb(171, 205, 239)"]);
      assert.deepEqual(dark.mix, [17, 22, 29, 255]);
      assert.equal(dark.gradient, "linear-gradient(rgb(21, 27, 35), rgb(13, 17, 23))");
      assert.deepEqual(dark.events, ["dark"]);
      await p.evaluate(() => CracktroDeck.deck().skin("paper"));
      await frames();
      const paper = await p.evaluate(probe);
      assert.equal(paper.scheme, "light", "a skin with scheme light forces light whatever the viewer prefers");
      assert.ok(paper.derived);
      assert.deepEqual(paper.events, ["dark", "light"]);
      assert.ok(luminance(paper.h1) < 0.05, `deck CSS text mirrored again: ${paper.h1}`);
      await p.evaluate(() => CracktroDeck.deck().skin("plain"));
      assert.equal((await p.evaluate(probe)).scheme, "dark");
      // the slide map's switch picks a mode over the system preference and remembers it until that preference changes
      const sw = () => p.evaluate(() => {
        const b = document.querySelector(".cr-smp .cr-smp-scheme");
        return {
          label: b.textContent, disabled: b.disabled, title: b.title, scheme: document.documentElement.dataset.scheme,
          saved: localStorage.getItem(preference("aw-scheme")), timer: [...document.querySelectorAll(".cr-smp-bar button")].some(x => /break timer/i.test(x.textContent)),
        };
      });
      assert.deepEqual(await sw(), { label: "Light mode", disabled: false, title: "Switch to light mode", scheme: "dark", saved: null, timer: false });
      await p.evaluate(() => document.querySelector(".cr-smp-scheme").click());
      assert.deepEqual(await sw(), { label: "Dark mode", disabled: false, title: "Switch to dark mode", scheme: "light", saved: "light", timer: false });
      assert.deepEqual((await p.evaluate(probe)).plot, light.plot, "SVG paint follows the switch back to light");
      await p.evaluate(() => CracktroDeck.deck().skin("paper"));
      assert.deepEqual(await sw(), { label: "Dark mode", disabled: true, title: "This skin is always light", scheme: "light", saved: "light", timer: false });
      await p.evaluate(() => CracktroDeck.deck().skin("plain"));
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
      await frames();
      assert.equal((await sw()).saved, null, "a system change drops the viewer's pick");
      assert.equal(await p.evaluate(() => CracktroDeck.deck().scheme("dark")), "dark");
      assert.equal((await sw()).saved, "dark");
      // the pick survives a reload; scheme(null) follows the system again
      const again = await page("?motion=0&scheme=auto", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }]);
      assert.equal(await again.evaluate(() => document.documentElement.dataset.scheme), "dark");
      assert.deepEqual(await again.evaluate(() => [CracktroDeck.deck().scheme(null), localStorage.getItem(preference("aw-scheme"))]), ["light", null]);
      const fixed = await page("?motion=0&scheme=dark", 1280, 720);
      assert.deepEqual(await fixed.evaluate(() => [!!document.querySelector(".cr-smp-scheme"), CracktroDeck.deck().scheme("light")]), [false, "dark"], "only auto decks switch");
    });

    await t.test("browser print puts the current slide on one stage-sized page and keeps the scheme on screen", async () => {
      const p = await page("?motion=0&scheme=auto", 1280, 720, [{ name: "prefers-color-scheme", value: "dark" }]);
      const { data } = await p.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
      const doc = Buffer.from(data, "base64").toString("latin1");
      assert.equal(doc.match(/\/Type\s*\/Page[^s]/g)?.length, 1, "the stage is not fragmented across pages");
      assert.deepEqual(doc.match(/\/MediaBox\s*\[([^\]]*)\]/)?.[1].trim().split(/\s+/).map(Math.round), [0, 0, 1200, 675], "a 1600 × 900 px stage page");
      await p.send("Emulation.setEmulatedMedia", { media: "print" });
      assert.deepEqual(await p.evaluate(() => {
        const r = document.querySelector(".stage").getBoundingClientRect();
        return [r.x, r.y, r.width, r.height, getComputedStyle(document.querySelector(".cr-smb")).display];
      }), [0, 0, 1600, 900, "none"], "the unscaled stage at the page origin, without the deck chrome");
      await p.send("Emulation.setEmulatedMedia", { media: "" });
      // Chromium prints under prefers-color-scheme: light; a change during the print waits until it ends
      const frames = () => p.evaluate(() => new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100)));
      await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
      await frames();
      assert.equal(await p.evaluate(() => document.documentElement.dataset.scheme), "dark");
      await p.evaluate(() => dispatchEvent(new Event("afterprint")));
      assert.equal(await p.evaluate(() => document.documentElement.dataset.scheme), "light", "a lasting system change applies after the print");
    });
    await t.test("accessibility color-vision themes derive dark palettes, persist and restore original colors", async () => {
      const p = await page("?motion=0&scheme=auto", 1280, 720, [{ name: "prefers-color-scheme", value: "light" }]);
      const probe = () => {
        const q = sel => getComputedStyle(document.querySelector(sel));
        return {
          family: CracktroDeck.deck().colorVision(), scheme: CracktroDeck.deck().scheme(),
          selected: document.querySelector("#cracktro-color-vision-select").value,
          active: document.body.classList.contains("cr-color-vision"),
          inline: q(".inl").color, alpha: q(".inl").borderTopColor,
          gradient: q(".gradient-bg").backgroundImage, chrome: q(".cr-progress").backgroundColor,
          saved: localStorage.getItem(preference("aw-color-vision")), errors: window.errors,
        };
      };
      await p.evaluate(() => {
        document.querySelector(".cr-smp-a11y").click();
        const select = document.querySelector("#cracktro-color-vision-select");
        if (!select.labels.length || !select.closest("dialog").open) throw new Error("Missing accessible color-vision control");
      });
      const results = [];
      for (const family of ["protan", "deutan", "tritan"]) {
        await p.evaluate(async family => {
          const select = document.querySelector("#cracktro-color-vision-select");
          select.value = family;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          await new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100));
        }, family);
        const result = await p.evaluate(probe);
        assert.deepEqual(result.errors, []);
        assert.equal(result.family, family);
        assert.equal(result.selected, family);
        assert.equal(result.scheme, "dark");
        assert.equal(result.active, true);
        assert.equal(result.saved, family);
        assert.notEqual(result.inline, "rgb(121, 192, 255)");
        assert.match(result.alpha, /0\.5\)/);
        results.push(result);
      }
      assert.equal(new Set(results.map(r => r.inline)).size, 3, "families derive distinct palettes");
      assert.equal(new Set(results.map(r => r.gradient)).size, 3, "gradient colors follow the family");
      assert.ok(results.every(r => r.chrome !== "rgb(63, 185, 80)"), "default chrome tokens are adjusted too");
      assert.deepEqual(await p.evaluate(async () => {
        document.querySelector(".inl").style.borderTopColor = "red";
        document.querySelector(".svgfill").setAttribute("fill", "red");
        await new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100));
        return [getComputedStyle(document.querySelector(".inl")).borderTopColor, getComputedStyle(document.querySelector(".svgfill")).fill];
      }), ["rgb(255, 0, 0)", "rgb(255, 0, 0)"], "later slide styling is not overridden by captured colors");
      assert.equal(await p.evaluate(() => /@media \(forced-colors/.test(document.querySelector("#cracktro-color-vision").textContent)), false, "system palette colors are not replaced");
      const again = await page("?motion=0&scheme=auto", 1280, 720);
      assert.equal(await again.evaluate(() => CracktroDeck.deck().colorVision()), "tritan");
      await again.evaluate(() => {
        const deck = CracktroDeck.deck();
        deck.colorVision("protan");
        deck.go(deck.list().find(s => s.id === "light").index);
      });
      assert.equal(await again.evaluate(() => document.body.classList.contains("cr-color-vision")), false, "authored light bands are untouched");
      await p.send("Page.bringToFront");
      await p.evaluate(() => CracktroDeck.deck().skin("paper"));
      assert.deepEqual(await p.evaluate(() => [CracktroDeck.deck().scheme(), document.querySelector("#cracktro-color-vision-select").disabled]), ["light", true]);
      await p.evaluate(async () => {
        CracktroDeck.deck().skin("plain");
        CracktroDeck.deck().colorVision("off");
        await new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100));
      });
      const restored = await p.evaluate(probe);
      assert.equal(restored.scheme, "light", "turning off restores the original system preference");
      assert.equal(restored.saved, null);
      await p.evaluate(async () => {
        CracktroDeck.deck().scheme("dark");
        await new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 100));
      });
      const original = await p.evaluate(probe);
      assert.equal(original.inline, "rgb(121, 192, 255)");
      assert.equal(original.gradient, "linear-gradient(rgb(21, 27, 35), rgb(13, 17, 23))");
      assert.equal(original.active, false);
      assert.equal(original.selected, "off");
      assert.equal(await p.evaluate(() => {
        try { CracktroDeck.deck().colorVision("unknown"); } catch (error) { return error.message; }
      }), 'CracktroDeck: unknown color vision family "unknown"');
      await p.evaluate(() => {
        localStorage.removeItem(preference("aw-scheme"));
        localStorage.removeItem(preference("aw-color-vision"));
      });
    });
    await t.test("a toolbar button opens a deck-owned editor without leaking shortcuts or navigation", async () => {
      const p = await page("?motion=0&tools#first", 1280, 720);
      await p.evaluate(() => document.querySelector('button[aria-label="Edit workflow"]').focus());
      const press = async (key, code, text = "") => {
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code, text });
        await p.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
      };
      await press("Enter", 13, "\r");
      assert.deepEqual(await p.evaluate(() => {
        const box = document.querySelector("dialog:modal").getBoundingClientRect();
        return [document.activeElement.value, box.width, box.height];
      }), ["show:first", 1280, 720]);
      await press("ArrowRight", 39);
      await press("g", 71, "g");
      assert.deepEqual(await p.evaluate(() => [document.activeElement.value.includes("g"), step, document.querySelectorAll("dialog:modal").length]), [true, 0, 1]);
      await press("Escape", 27);
      assert.equal(await p.evaluate(() => document.activeElement.title), "Edit workflow");
      await press("ArrowRight", 39);
      assert.equal(await p.evaluate(() => step), 1);
      await p.send("Page.close");
    });
    await t.test("late toolbar registration validates options, follows kiosk changes and can be removed safely", async () => {
      const p = await page("?motion=0&tools");
      await assert.rejects(p.evaluate(() => CracktroDeck.registerToolbarButton({ id: "edit", label: "Edit", icon: "issue", onClick() {} })), /registered twice/);
      await assert.rejects(p.evaluate(() => CracktroDeck.registerToolbarButton({ id: "bad", label: "Bad", icon: "issue", visibility: "never", onClick() {} })), /visibility/);
      assert.deepEqual(await p.evaluate(() => {
        const deck = CracktroDeck.deck(), clicks = [];
        const tool = { id: "live", label: "Live", icon: "issue", visibility: "both", onClick: ({ mode }) => clicks.push(mode) };
        const register = CracktroDeck.registerToolbarButton;
        const remove = register(tool);
        const click = () => document.querySelector('[data-toolbar-id="live"]').click();
        click();
        deck.setView("reading");
        click();
        deck.setView("stage");
        deck.kiosk(true);
        click();
        deck.kiosk(false);
        remove();
        const again = register(tool);
        remove();
        click();
        again();
        return [clicks, !!document.querySelector('[data-toolbar-id="live"]')];
      }), [["show", "kiosk", "show"], false]);
      await p.send("Page.close");
    });
    await t.test("the more menu holds notes, timer, kiosk and menu-placed deck tools, and follows kiosk mode", async () => {
      const p = await page("?motion=0&tools", 1280, 720);
      await assert.rejects(p.evaluate(() => CracktroDeck.registerToolbarButton({ id: "x", label: "X", icon: "issue", placement: "drawer", onClick() {} })), /placement/);
      const press = async (key, code) => {
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code, text: key === "Enter" ? "\r" : "" });
        await p.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
      };
      const state = () => p.evaluate(() => {
        const menu = document.querySelector(".cr-mrm"), more = document.querySelector(".cr-mrb");
        return {
          open: !menu.hidden && more.getAttribute("aria-expanded") === "true",
          items: [...menu.children].filter(b => b.getClientRects().length).map(b => b.dataset.toolbarId || b.dataset.menuId),
          focus: document.activeElement.dataset.toolbarId || document.activeElement.dataset.menuId || document.activeElement.getAttribute("aria-label"),
          slide: CracktroDeck.deck().current(),
        };
      });
      const clicks = await p.evaluate(() => {
        window.menuClicks = [];
        CracktroDeck.registerToolbarButton({ id: "extra", label: "Extra", icon: "issue", visibility: "both", placement: "menu", onClick: ({ mode }) => menuClicks.push(mode) });
        const more = document.querySelector(".cr-mrb");
        more.focus();
        return { hidden: !document.querySelector('[data-toolbar-id="extra"]').getClientRects().length, label: more.getAttribute("aria-label") };
      });
      assert.deepEqual(clicks, { hidden: true, label: "More tools" });
      await press("ArrowDown", 40);
      assert.deepEqual(await state(), { open: true, items: ["cr-notes", "cr-timer", "cr-share", "cr-kiosk", "extra"], focus: "cr-notes", slide: 0 });
      await press("End", 35);
      assert.equal((await state()).focus, "extra");
      await press("ArrowDown", 40);
      assert.equal((await state()).focus, "cr-notes", "arrows wrap and do not change slides");
      await press("Enter", 13);
      assert.deepEqual(await p.evaluate(() => [document.querySelector(".cr-notes").classList.contains("on"), document.querySelector('[data-menu-id="cr-notes"]').getAttribute("aria-checked")]), [true, "true"]);
      assert.deepEqual(await state(), { open: false, items: [], focus: "More tools", slide: 0 });
      assert.deepEqual(await p.evaluate(() => {
        const n = document.querySelector(".cr-notes");
        return [n.textContent === "", getComputedStyle(n, "::before").content];
      }), [true, '"No speaker notes for this slide."'], "a slide without notes says so instead of showing an empty panel");
      await press("ArrowUp", 38);
      assert.equal((await state()).focus, "extra");
      await press("Escape", 27);
      assert.deepEqual(await state(), { open: false, items: [], focus: "More tools", slide: 0 });
      assert.deepEqual(await p.evaluate(() => {
        document.querySelector(".cr-mrb").click();
        document.querySelector('[data-toolbar-id="extra"]').click();
        const closed = document.querySelector(".cr-mrm").hidden;
        document.querySelector(".cr-mrb").click();
        document.querySelector('[data-menu-id="cr-kiosk"]').click();
        const kiosk = document.body.classList.contains("kiosk"), extra = document.querySelector('[data-toolbar-id="extra"]');
        const docked = extra.parentElement.classList.contains("cr-toolbar") && !!extra.getClientRects().length;
        extra.click();
        const stopFocused = document.activeElement.classList.contains("cr-ksb");
        CracktroDeck.deck().kiosk(false);
        return { closed, kiosk, docked, stopFocused, clicks: menuClicks, back: extra.parentElement.classList.contains("cr-mrm") };
      }), { closed: true, kiosk: true, docked: true, stopFocused: true, clicks: ["show", "kiosk"], back: true });
      await p.send("Page.close");
    });
    await t.test("deck tools and the break timer have non-overlapping dock slots in show and kiosk modes", async () => {
      for (const [width, height] of [[1440, 800], [1024, 768], [800, 700], [375, 700]]) {
        const p = await page("?motion=0&tools", width, height);
        const probe = () => {
          const shown = [...document.querySelectorAll(".cr-snd, .cr-fzb, .cr-smb, .cr-mrb, .cr-ksb, .cr-ccb, .cr-vcb, .cr-pwb, .cr-dock-action, .cr-wzb, .cr-drb, .cr-vnb, .cr-arrows")]
            .filter(b => getComputedStyle(b).display !== "none" && getComputedStyle(b).visibility !== "hidden" && b.getBoundingClientRect().width)
            .map(b => [b.dataset.toolbarId || b.className, b.getBoundingClientRect().toJSON()]);
          const overlaps = [];
          for (const [i, [a, r]] of shown.entries())
            for (const [b, q] of shown.slice(i + 1)) if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) overlaps.push(`${a} / ${b}`);
          return { tmb: shown.some(([c]) => /\bcr-tmb\b/.test(c)), tools: shown.filter(([c, r]) => !c.startsWith("cr-") && r.left >= 0 && r.right <= innerWidth).map(([c]) => c), overlaps };
        };
        const dock = await p.evaluate(probe);
        assert.deepEqual(dock, { tmb: false, tools: ["edit", "help"], overlaps: [] }, `${width}px dock: the timer waits in the more menu`);
        await p.evaluate(() => CracktroDeck.deck().kiosk(true));
        await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        assert.deepEqual(await p.evaluate(probe), { tmb: true, tools: ["pause", "help"], overlaps: [] }, `${width}px kiosk dock`);
        if (width === 1440) {
          const opened = await p.evaluate(() => {
            document.querySelector(".cr-tmb").click();
            return !!document.querySelector(".cr-tmr")?.open;
          });
          assert.equal(opened, true, "the dock button opens the break timer");
        }
        await p.send("Page.close");
      }
    });
    await t.test("Tab order follows the dock left to right, row by row, and skips the pointer-only slide dots", async () => {
      for (const [width, height, kiosk] of [[1280, 720, false], [800, 700, false], [600, 700, false], [1280, 720, true]]) {
        const p = await page("?motion=0&tools", width, height), at = `${width}px${kiosk ? " kiosk" : ""}`;
        if (kiosk) await p.evaluate(() => CracktroDeck.deck().kiosk(true));
        await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        // focus order is DOM order for tabindex >= 0, so read the chrome's sequential focus stops and their boxes
        const { stops, dots } = await p.evaluate(() => {
          const focusable = [...document.querySelectorAll("button, a[href], input, select, textarea, [tabindex]")]
            .filter(el => el.tabIndex >= 0 && !el.disabled && !el.closest(".stage, [inert], dialog:not([open])") && el.checkVisibility?.({ visibilityProperty: true }));
          return {
            stops: focusable.map(el => {
              const r = el.getBoundingClientRect();
              return { label: el.getAttribute("aria-label") || el.className, inStage: false, top: r.top, bottom: r.bottom, left: r.left };
            }),
            dots: [...document.querySelectorAll(".cr-dots button")].filter(b => b.tabIndex >= 0).length,
          };
        });
        assert.equal(dots, 0, `${at}: slide dots stay out of the Tab order`);
        assert.ok(stops.length > 5, `${at}: dock buttons are focusable`);
        assert.deepEqual(focusOrderFindings(stops, width), [], `${at}: dock Tab order`);
      }
    });
    await t.test("Escape releases focus from a control nothing else handles, without leaving the slide", async () => {
      const p = await page("?motion=0", 1280, 720);
      const r = await p.evaluate(() => {
        const at = location.hash, probe = document.createElement("div");
        probe.tabIndex = 0;
        document.querySelector(".stage section, .stage").append(probe);
        const esc = el => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        probe.focus();
        const before = document.activeElement === probe;
        esc(probe);
        const btn = document.querySelector(".cr-smb");
        btn.focus();
        esc(btn);
        return { before, probe: document.activeElement === probe, btn: document.activeElement === btn, same: location.hash === at };
      });
      assert.ok(r.before, "the probe took focus");
      assert.equal(r.probe, false, "Escape blurs a focused stage element");
      assert.equal(r.btn, false, "Escape blurs a focused chrome button");
      assert.ok(r.same, "Escape does not move between slides");
    });
    await t.test("real example controls keep slider arrows, allow horizontal steps from buttons and selects, and allow Alt+Arrow slide changes without intercepting text inputs", async () => {
      const press = async (p, key, code, modifiers = 0) => {
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code, modifiers });
        await p.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code, modifiers });
        await p.evaluate(() => CracktroDeck.deck().whenSettled());
      };
      const state = p => p.evaluate(() => CracktroDeck.deck().state());

      const examplesServer = await serve(fileURLToPath(new URL("../", import.meta.url)));
      const examplesRoot = `http://127.0.0.1:${examplesServer.address().port}`;
      try {
        // Real fixed example 1: visualizations/examples/test-of-time.html (buttons, selects, range sliders)
        const tot = await page(`${examplesRoot}/visualizations/examples/test-of-time.html?motion=0`, 1280, 720);
        try {
          await tot.evaluate(() => document.querySelector(".active .tot-buttons button").focus());
          await press(tot, "ArrowRight", 39);
          assert.deepEqual((await state(tot)).steps, [1, 3], "ArrowRight advances step while example button is focused");
          await press(tot, "ArrowLeft", 37);
          assert.deepEqual((await state(tot)).steps, [0, 3], "ArrowLeft rewinds step while example button is focused");

          await tot.evaluate(() => document.getElementById("upset-sort").focus());
          await press(tot, "ArrowRight", 39);
          assert.deepEqual((await state(tot)).steps, [1, 3], "ArrowRight advances step while example select is focused");
          await press(tot, "ArrowLeft", 37);
          assert.deepEqual((await state(tot)).steps, [0, 3], "ArrowLeft rewinds step while example select is focused");
          await press(tot, "ArrowRight", 39, 1); // Alt+ArrowRight
          assert.equal((await state(tot)).id, "kshape", "Alt+ArrowRight switches slide from focused select");

          const lagBefore = await tot.evaluate(() => {
            const slider = document.getElementById("kshape-lag");
            slider.focus();
            return Number(slider.value);
          });
          await press(tot, "ArrowRight", 39);
          assert.deepEqual(
            await tot.evaluate(() => ({ value: Number(document.getElementById("kshape-lag").value), state: CracktroDeck.deck().state() })),
            { value: lagBefore + 1, state: { ...(await state(tot)), id: "kshape", steps: [0, 4] } },
            "unmodified ArrowRight adjusts range slider without navigating deck",
          );
          await press(tot, "ArrowLeft", 37);
          assert.equal(await tot.evaluate(() => Number(document.getElementById("kshape-lag").value)), lagBefore,
            "unmodified ArrowLeft adjusts range slider back");
          await press(tot, "ArrowRight", 39, 1); // Alt+ArrowRight
          assert.equal((await state(tot)).id, "rrt-star", "Alt+ArrowRight switches slide from focused range slider");
          await press(tot, "ArrowLeft", 37, 1); // Alt+ArrowLeft
          assert.equal((await state(tot)).id, "kshape", "Alt+ArrowLeft returns to previous slide from focused slide");
        } finally {
          await tot.send("Page.close");
        }

        // Real fixed example 2: visualizations/examples/index.html (deck.js slider, buttons, checkbox)
        const lab = await page(`${examplesRoot}/visualizations/examples/index.html?motion=0`, 1280, 720);
        try {
          await lab.evaluate(() => document.querySelector(".active .lab-buttons button").focus());
          await press(lab, "ArrowRight", 39);
          assert.equal((await state(lab)).steps[0], 1, "ArrowRight advances view from lab button");
          await press(lab, "ArrowLeft", 37);
          assert.equal((await state(lab)).steps[0], 0, "ArrowLeft rewinds view from lab button");

          const sliderBefore = await lab.evaluate(() => {
            const slider = document.getElementById("adjust-flow");
            slider.focus();
            return Number(slider.value);
          });
          await press(lab, "ArrowRight", 39);
          assert.equal(await lab.evaluate(() => Number(document.getElementById("adjust-flow").value)), sliderBefore + 5,
            "lab range slider retains unmodified ArrowRight");
          assert.equal((await state(lab)).steps[0], 0, "lab range ArrowRight does not step views");
          assert.equal((await state(lab)).id, "flow", "lab range ArrowRight does not change study");
          await press(lab, "ArrowRight", 39, 1); // Alt+ArrowRight
          assert.equal((await state(lab)).id, "hierarchy", "Alt+ArrowRight changes study from focused lab slider");
          await press(lab, "ArrowLeft", 37, 1); // Alt+ArrowLeft
          assert.equal((await state(lab)).id, "flow", "Alt+ArrowLeft returns to flow study");

          await lab.evaluate(async () => {
            CracktroDeck.deck().go("multivariate", { restart: true });
            await CracktroDeck.deck().whenSettled();
            document.querySelector(".active .lab-trace input").focus();
          });
          await press(lab, "ArrowRight", 39);
          assert.equal((await state(lab)).steps[0], 1, "ArrowRight advances view from focused lab checkbox");
          await press(lab, "ArrowRight", 39, 1); // Alt+ArrowRight
          assert.notEqual((await state(lab)).id, "multivariate", "Alt+ArrowRight changes study from focused lab checkbox");
        } finally {
          await lab.send("Page.close");
        }
      } finally {
        await new Promise(done => examplesServer.close(done));
      }

      // Text-editing targets must not trigger deck shortcuts (including Alt/Meta+Arrow), while Escape releases focus.
      const p = await page("?motion=0#first", 1280, 720);
      try {
        await p.evaluate(() => {
          const slide = document.querySelector(".stage section");
          const text = document.createElement("input");
          text.id = "slide-text";
          text.type = "text";
          text.value = "hello world";
          const area = document.createElement("textarea");
          area.id = "slide-area";
          area.value = "line one";
          const editable = document.createElement("div");
          editable.id = "slide-editable";
          editable.contentEditable = "true";
          editable.textContent = "note";
          const bareRange = document.createElement("input");
          bareRange.id = "slide-bare-range";
          bareRange.type = "range";
          bareRange.min = "0";
          bareRange.max = "10";
          bareRange.value = "5";
          slide.append(text, area, editable, bareRange);
        });
        for (const id of ["slide-text", "slide-area", "slide-editable"]) {
          await p.evaluate(id => document.getElementById(id).focus(), id);
          for (const [key, code, modifiers] of [
            ["ArrowRight", 39, 0],
            ["ArrowLeft", 37, 0],
            ["ArrowRight", 39, 1], // Alt+ArrowRight
            ["ArrowLeft", 37, 1],  // Alt+ArrowLeft
            ["ArrowRight", 39, 4], // Meta+ArrowRight
            ["ArrowLeft", 37, 4],  // Meta+ArrowLeft
            ["Backspace", 8, 0],
          ]) {
            await press(p, key, code, modifiers);
            assert.equal(await p.evaluate(() => CracktroDeck.deck().state().id), "first", `${id}: ${key} (mod ${modifiers}) stays on slide`);
            assert.equal(await p.evaluate(() => window.step), 0, `${id}: ${key} (mod ${modifiers}) does not step`);
          }
        }
        await p.evaluate(() => {
          const text = document.getElementById("slide-text");
          text.value = "abc";
          text.focus();
          text.setSelectionRange(3, 3);
        });
        await press(p, "Backspace", 8);
        assert.equal(await p.evaluate(() => document.getElementById("slide-text").value), "ab", "Backspace still edits text input");
        await press(p, "Escape", 27);
        assert.equal(await p.evaluate(() => document.activeElement.id), "", "Escape blurs focused text input");
        await press(p, "ArrowRight", 39);
        assert.equal(await p.evaluate(() => window.step), 1, "ArrowRight advances deck after Escape blurs text input");
        await press(p, "ArrowLeft", 37);

        // Even a bare range input without a custom handler retains unmodified arrows while allowing Alt+ArrowRight.
        await p.evaluate(() => document.getElementById("slide-bare-range").focus());
        await press(p, "ArrowRight", 39);
        assert.equal(await p.evaluate(() => document.getElementById("slide-bare-range").value), "6", "bare range retains ArrowRight");
        assert.equal(await p.evaluate(() => window.step), 0, "bare range ArrowRight does not step deck");
        await press(p, "ArrowRight", 39, 1); // Alt+ArrowRight
        assert.equal(await p.evaluate(() => CracktroDeck.deck().state().id), "light", "Alt+ArrowRight changes slide from bare range");
      } finally {
        await p.send("Page.close");
      }
    });
    await t.test("the break timer opens with the clock sliding up and its controls sliding down, and ←/→ slide the time", async () => {
      const slides = async query => {
        const p = await page(query, 1280, 720);
        return p.evaluate(async () => {
          const tmr = document.querySelector(".cr-tmr"), time = document.querySelector(".cr-tmr-n");
          document.querySelector(".cr-tmb").click();
          await new Promise(r => setTimeout(r, 150));
          const running = document.getAnimations().map(a => `${a.effect.pseudoElement}:${a.animationName}`).filter(n => /tmr-/.test(n)).sort();
          while (!tmr.open) await new Promise(r => setTimeout(r, 20));
          const shift = key => {
            for (const a of time.getAnimations()) a.cancel();
            tmr.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
            return time.getAnimations().map(a => a.effect.getKeyframes()[0].transform);
          };
          const frames = name => [...document.styleSheets].flatMap(s => [...s.cssRules]).find(r => r.type === CSSRule.KEYFRAMES_RULE && r.name === name)?.cssText;
          const vt = sel => getComputedStyle(document.querySelector(sel)).viewTransitionName;
          return {
            right: shift("ArrowRight"), left: shift("ArrowLeft"), up: frames("tmr-up"), down: frames("tmr-down"),
            names: [vt(".cr-tmr-dial"), vt(".cr-tmr > .cr-smp-bar"), vt(".cr-tmr-bar"), vt(".cr-tmr-hint")], running,
          };
        });
      };
      const moving = await slides("?motion=1");
      assert.deepEqual([moving.right, moving.left], [["translateX(40%)"], ["translateX(-40%)"]]);
      assert.match(moving.up, /translateY\(100vh\)/);
      assert.match(moving.down, /translateY\(-80px\)/);
      assert.deepEqual(moving.names, ["cracktro-timer-clock", "cracktro-timer-head", "cracktro-timer-controls", "cracktro-timer-hint"]);
      assert.deepEqual(moving.running, [
        "::view-transition-new(cracktro-timer):tmr-in",
        "::view-transition-new(cracktro-timer-clock):tmr-up",
        "::view-transition-new(cracktro-timer-controls):tmr-down",
        "::view-transition-new(cracktro-timer-head):tmr-down",
        "::view-transition-new(cracktro-timer-hint):tmr-down",
      ]);
      const still = await slides("?motion=0");
      assert.deepEqual([still.right, still.left], [[], []], "no slide with animations off");
    });
    await t.test("settlement waits through staged light/dark navigation and emits the final id", async () => {
      const p = await page("?motion=1", 1280, 720);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), start = performance.now();
        deck.go(1);
        const immediate = deck.state();
        const settled = await deck.whenSettled();
        return { immediate, settled, elapsed: performance.now() - start, event: window.settledEvents.at(-1), errors: window.errors };
      });
      assert.equal(result.immediate.settled, false);
      assert.equal(result.settled.id, "light");
      assert.equal(result.event.id, "light");
      assert.ok(result.elapsed >= 2200, `${result.elapsed}ms did not cover fade/background/entry`);
      assert.deepEqual(result.errors, []);
    });
    await t.test("screenshot walker produces every real step at 1280x720", async () => {
      const p = await page("?motion=0", 1280, 720);
      const slides = await p.evaluate(() => CracktroDeck.deck().list());
      assert.equal(await captureSlides(p, slides, { outDir: workspace, log() {} }), 5);
      const png = readFileSync(join(workspace, "001-first-step-02.png"));
      assert.equal(png.readUInt32BE(16), 1280);
      assert.equal(png.readUInt32BE(20), 720);
      await p.evaluate(async () => { const d = CracktroDeck.deck(); d.go(2); await d.whenSettled(); });
      assert.equal(await captureSlides(p, [slides[2], slides[0]], { outDir: workspace, log() {} }), 4,
        "reverse id order still replays the forward initial state and both steps");
    });
    await t.test("Share exports six deck logos on a transparent PixCut PNG", async () => {
      const p = await page("?motion=1", 375, 812);
      const result = await p.evaluate(async () => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
        const dialog = document.querySelector("dialog.cr-shr");
        dialog.querySelector('input[value="stickers"]').click();
        if (/QR code/.test(dialog.innerText) || dialog.querySelector("select").getClientRects().length) throw new Error("Unexpected link options");
        if (!dialog.querySelector('a[href="https://brencut.brennan.computer/"]')?.getClientRects().length) throw new Error("Missing BrenCut link");
        let download;
        document.addEventListener("click", e => {
          if (e.target.download) {
            e.preventDefault();
            download = e.target;
          }
        });
        const button = [...dialog.querySelectorAll("button")].find(b => b.textContent === "Download PNG");
        button.click();
        while (button.disabled) await new Promise(done => setTimeout(done, 10));
        if (download?.download !== "cracktro-stickers-4x7.png") throw new Error(dialog.innerText);
        const blob = await (await fetch(download.href)).blob();
        const image = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(image.width, image.height);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0);
        let count = 0;
        for (const y of [400, 1050, 1700]) for (const x of [310, 890]) {
          if (ctx.getImageData(x - 250, y, 1, 1).data[3] || ctx.getImageData(x, y - 250, 1, 1).data[3]) continue;
          if (ctx.getImageData(x, y, 1, 1).data.join() === "66,186,254,255") count++;
        }
        return [blob.type, image.width, image.height, count];
      });
      assert.deepEqual(result, ["image/png", 1200, 2100, 6]);
    });

    await t.test("PDF picker exports only selected slides in deck order with populated still frames", async () => {
      const p = await page("?motion=1", 1280, 720);
      await browser.send("Browser.setDownloadBehavior", { behavior: "allowAndName", downloadPath: workspace, eventsEnabled: true });
      const downloaded = new Promise((done, reject) => {
        const timer = setTimeout(() => { browser.listeners.delete(listener); reject(new Error("PDF did not download")); }, 20000);
        const listener = event => {
          if (event.method === "Browser.downloadProgress" && event.params.state === "completed") {
            clearTimeout(timer); browser.listeners.delete(listener); done(join(workspace, event.params.guid));
          }
        };
        browser.listeners.add(listener);
      });
      const [path] = await Promise.all([downloaded, p.evaluate(async () => {
        await new Promise((done, reject) => {
          const script = document.createElement("script");
          script.type = "module";
          script.src = "/pdf.js"; script.onload = done; script.onerror = reject;
          document.head.append(script);
        });
        window.pdfFrames = [];
        const picture = CracktroPdf.picture;
        CracktroPdf.picture = async (el, options) => {
          if (el.classList.contains("slide")) {
            const image = await picture(el, options);
            const markup = decodeURIComponent(image.src.split(",")[1]);
            window.pdfFrames.push({
              title: el.querySelector("h1")?.textContent,
              steps: CracktroDeck.deck().state().steps,
              code: el.querySelector(".loop-code")?.textContent,
              picturedCode: markup.includes("safe-outputs: [add-comment]"),
              picturedSvg: markup.includes("fm-pill"),
            });
            return image;
          }
          return picture(el, options);
        };
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
        const dialog = document.querySelector("dialog.cr-shr");
        dialog.querySelector('input[value="pdf"]').click();
        const pick = dialog.querySelector("#shr-pick");
        pick.querySelector("summary").click();
        [...pick.querySelectorAll("button")].find(b => b.textContent === "None").click();
        for (const title of ["Light", "Fixture"]) {
          [...pick.querySelectorAll("label")].find(l => l.textContent === title).querySelector("input").click();
        }
        [...dialog.querySelectorAll("button")].find(b => b.textContent === "Download PDF").click();
      })]);
      const file = readFileSync(path, "latin1");
      assert.match(file, /\/Type \/Pages \/Kids \[[^\]]+\] \/Count 2\b/);
      assert.equal(file.match(/\/MediaBox \[0 0 960 540\]/g)?.length, 2);
      const result = await p.evaluate(() => ({
        frames: window.pdfFrames, errors: window.errors, id: CracktroDeck.deck().state().id,
        status: document.querySelector(".cr-shr-pdf-s").textContent,
      }));
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.frames.map(f => f.title), ["Fixture", "Light"]);
      assert.deepEqual(result.frames[0].steps, [2, 2]);
      assert.equal(result.frames[0].picturedSvg, true);
      assert.equal(result.frames[1].code, "imports:\n  - connectors/linear.md\ntools: [get-issue, list-comments]\nsafe-outputs: [add-comment]");
      assert.equal(result.frames[1].picturedCode, true);
      assert.match(result.status, /\(2 pages,/);
      assert.equal(result.id, "first", "export restores the original slide");
    });
    await t.test("capture returns each slide's final frame, text and themed image, then restores the shown slide", async () => {
      const p = await page("?motion=1", 1280, 720);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        const corner = async url => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = img.width; c.height = img.height;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0);
          return [img.width, img.height, ...g.getImageData(2, 2, 1, 1).data.slice(0, 3)];
        };
        const motion = deck.motionState();
        const first = await deck.capture("first", { width: 640, height: 360 });
        const light = await deck.capture(1, { width: 640, height: 360 });
        const red = await deck.capture("red", { image: false });
        const s = deck.slides[1], still = s.still;
        s.still = undefined;
        const loose = await deck.capture("light").finally(() => (s.still = still));
        const busy = await Promise.all([deck.capture("first", { image: false }), deck.capture("light").catch(e => e.message)]);
        return {
          motion, errors: window.errors, id: deck.state().id,
          first: { ...first, image: await corner(first.image) },
          light: { ...light, image: await corner(light.image) },
          red, loose, busy: busy[1],
        };
      });
      assert.deepEqual(result.motion, { reduced: false, animationsOff: false, prefersReduced: false, source: "none" });
      assert.equal(result.first.final, "still");
      assert.equal(result.first.index, 0);
      assert.match(result.first.text, /Fixture/);
      assert.deepEqual(result.first.image.slice(0, 2), [640, 360]);
      assert.equal(result.light.final, "still");
      assert.match(result.light.text, /safe-outputs: \[add-comment\]/, "the still() frame, not the ticking one");
      assert.deepEqual(result.light.image.slice(0, 2), [640, 360]);
      assert.equal(result.red.final, "steps");
      assert.equal(result.red.image, undefined);
      assert.equal(result.loose.final, "indeterminate", "a tick() without still() is not a known final frame");
      assert.equal(result.loose.image, undefined);
      assert.match(result.busy, /finish the current export or capture/);
      assert.equal(result.id, "first", "capture restores the shown slide");
      assert.deepEqual(result.errors, []);
      const reduced = await page("?motion=1", 1280, 720, [{ name: "prefers-reduced-motion", value: "reduce" }]);
      assert.deepEqual(await reduced.evaluate(() => CracktroDeck.deck().motionState()),
        { reduced: true, animationsOff: false, prefersReduced: true, source: "system" });
      const off = await page("?motion=0", 1280, 720);
      assert.equal(await off.evaluate(() => CracktroDeck.deck().motionState().source), "deck");
    });
    await t.test("PDF export reports a missing settling context and releases all export canvases", async () => {
      const p = await page("?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        await new Promise((done, reject) => {
          const script = document.createElement("script");
          script.type = "module";
          script.src = "/pdf.js"; script.onload = done; script.onerror = reject;
          document.head.append(script);
        });
        const raster = document.createElement("canvas");
        raster.width = raster.height = 10;
        raster.getContext("2d").fillRect(0, 0, 10, 10);
        document.querySelector(".fixture").append(raster);
        const canvases = [], create = document.createElement, context = HTMLCanvasElement.prototype.getContext;
        document.createElement = function(tag, ...args) {
          const el = create.call(this, tag, ...args);
          if (tag === "canvas") canvases.push(el);
          return el;
        };
        HTMLCanvasElement.prototype.getContext = function(type, options) {
          return options?.willReadFrequently ? null : context.call(this, type, options);
        };
        let built = false;
        CracktroPdf.build = () => { built = true; throw new Error("Must not build an incomplete PDF"); };
        try {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
          const dialog = document.querySelector("dialog.cr-shr");
          dialog.querySelector('input[value="pdf"]').click();
          const buttons = [...dialog.querySelectorAll("button")], status = dialog.querySelector(".cr-shr-pdf-s");
          buttons.find(b => b.textContent === "Current").click();
          const failed = new Promise(done => {
            const observer = new MutationObserver(() => {
              if (status.classList.contains("err")) { observer.disconnect(); done(); }
            });
            observer.observe(status, { attributes: true, childList: true });
          });
          const download = buttons.find(b => b.textContent === "Download PDF");
          download.click();
          await failed;
          return {
            status: status.textContent, built, enabled: !download.disabled,
            dimensions: canvases.map(c => [c.width, c.height]), id: CracktroDeck.deck().state().id,
          };
        } finally {
          document.createElement = create;
          HTMLCanvasElement.prototype.getContext = context;
        }
      });
      assert.match(result.status, /PDF export failed: Fixture: this browser has no canvas memory left to settle the slide picture/);
      assert.equal(result.built, false);
      assert.equal(result.enabled, true);
      assert.equal(result.id, "first");
      assert.deepEqual(result.dimensions, [[0, 0], [0, 0], [0, 0]], "page and both settlement canvases are released");
    });
    await t.test("leaving zoom erases the arrows and boxes drawn on the slide", async () => {
      const p = await page("?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const stage = document.querySelector(".stage"), r = stage.getBoundingClientRect();
        const key = code => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: code.slice(-1), code, ctrlKey: true, bubbles: true }));
        const drag = (x0, y0, x1, y1) => {
          const at = (type, x, y) => stage.dispatchEvent(new PointerEvent(type, { pointerId: 7, button: 0, ctrlKey: true, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true }));
          at("pointerdown", x0, y0);
          at("pointermove", x1, y1);
          at("pointerup", x1, y1);
        };
        const shapes = () => document.querySelectorAll(".cr-ink g").length;
        drag(40, 40, 200, 160);
        const before = shapes();
        key("Digit1");
        const zooming = document.body.classList.contains("zooming");
        drag(300, 200, 420, 300);
        const zoomed = shapes();
        key("Digit1");
        return { before, zooming, zoomed, after: shapes(), stillZooming: document.body.classList.contains("zooming") };
      });
      assert.deepEqual(result, { before: 1, zooming: true, zoomed: 2, after: 0, stillZooming: false });
    });
    await t.test("tour return remains visible and explicit restart un-parks its slide", async () => {
      const p = await page("?motion=0");
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.tour("short");
        await deck.whenSettled();
        deck.go(2);
        await deck.whenSettled();
        const returnVisible = getComputedStyle(document.querySelector(".cr-tourp")).display !== "none";
        const parkedReturn = document.body.classList.contains("tour-ret");
        deck.go(0, { restart: true });
        await deck.whenSettled();
        return { returnVisible, parkedReturn, stillParked: document.body.classList.contains("tour-ret"), consumed: deck.step() };
      });
      assert.equal(result.returnVisible, true);
      assert.equal(result.parkedReturn, true);
      assert.equal(result.stillParked, false);
      assert.equal(result.consumed, true);
    });
    await t.test("a tour's engine fixes pickEngine at load and switching engines reloads on the new tour", async () => {
      const p = await page("?motion=0#red&tour=fixed");
      assert.deepEqual(await p.evaluate(() => [window.drawn, CracktroDeck.aw.tourEngine(), CracktroDeck.deck().state().id]), ["claude", "claude", "red"]);
      // switching to a tour without an engine reloads the page, which drops window.marker
      await p.evaluate(() => { window.marker = 1; CracktroDeck.deck().tour("short"); });
      let state;
      for (let i = 0; i < 100 && !(state && !state.marked && state.ready); i++) {
        await new Promise(done => setTimeout(done, 100));
        state = await p.evaluate(() => ({ marked: "marker" in window, ready: !!window.CracktroDeck?.deck(), drawn: window.drawn, hash: location.hash, engine: window.CracktroDeck?.aw.tourEngine() })).catch(() => undefined);
      }
      assert.deepEqual(state, { marked: false, ready: true, drawn: "codex", hash: "#first&tour=short", engine: null });
    });
    await t.test("flow node tooltip opens the evidence panel, which slides up over a fading backdrop and back down on close", async () => {
      const p = await page("?motion=1", 1280, 720);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), node = document.getElementById("tipBox"), evd = document.querySelector("dialog.cr-evd");
        const at = () => { const { index, id, steps } = deck.state(); return { index, id, steps }; };
        const key = (el, k, type = "keydown") => el.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const anims = () => document.getAnimations().filter(a => a.effect?.target === evd).map(a => `${a.effect.pseudoElement || "panel"}:${a.animationName}`).sort();
        let bad = "";
        try { CracktroDeck.aw.box({ x: 0, y: 0, icon: "pr", tooltip: { title: " ", text: "x" } }); } catch (e) { bad = e.message; }
        const markup = { cls: node.getAttribute("class"), role: node.getAttribute("role"), tab: node.getAttribute("tabindex"), label: node.getAttribute("aria-label"),
          popup: node.getAttribute("aria-haspopup"), expanded: node.hasAttribute("aria-expanded"), plain: CracktroDeck.aw.box({ x: 0, y: 0, icon: "pr" }).hasAttribute("data-aw-tooltip") };
        const before = at();
        uiSounds.length = 0;
        node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        const clicked = { open: evd.open, tip: evd.classList.contains("cr-evd-tip"), kicker: !!evd.querySelector(".cr-evd-k"), inBar: !!evd.querySelector(".cr-evd-bar > #evd-t"),
          title: evd.querySelector("#evd-t").textContent, text: evd.querySelector("#evd-d").textContent, described: evd.getAttribute("aria-describedby"),
          excerpt: !!evd.querySelector(".cr-evd-code"), lit: node.classList.contains("awi-on"), hold: document.body.classList.contains("evd-hold"),
          state: at(), anims: anims(), popover: !!document.querySelector(".cr-awd-pop") };
        const glyph = evd.querySelector("#evd-t > svg.cr-evd-node");
        const head = { glyph: !!glyph, hidden: glyph?.getAttribute("aria-hidden"), box: glyph?.getAttribute("viewBox"), text: evd.querySelector("#evd-t > span")?.textContent,
          bare: !glyph?.querySelector("[id], [data-aw-tooltip], [tabindex], .fm-halo, .fm-tooltip") };
        evd.querySelector(".cr-fz-x").click();
        const closing = { open: evd.open, out: evd.classList.contains("cr-evd-out"), anims: anims() };
        await wait(500);
        const closed = { open: evd.open, focus: document.activeElement === node, lit: node.classList.contains("awi-on"), hold: document.body.classList.contains("evd-hold"), state: at() };
        key(node, "Enter");
        const entered = { open: evd.open, state: at() };
        evd.dispatchEvent(new Event("cancel", { cancelable: true }));
        await wait(500);
        const escaped = { open: evd.open, focus: document.activeElement === node };
        key(node, " ");
        const spaceDown = evd.open;
        key(node, " ", "keyup");
        const spaceUp = { open: evd.open, state: at() };
        evd.close();
        await wait(50);
        // a node whose label is the title: the copy alone heads the panel, named by the title
        node.closest("svg").append(CracktroDeck.aw.person({ id: "tipPerson", x: 60, y: 75, w: 160, tooltip: { title: "developer", text: "Writes the workflow" } }));
        document.getElementById("tipPerson").dispatchEvent(new MouseEvent("click", { bubbles: true }));
        const own = evd.querySelector("#evd-t");
        const labelled = { kids: [...own.children].map(c => c.tagName.toLowerCase()), role: own.firstElementChild?.getAttribute("role"), name: own.firstElementChild?.getAttribute("aria-label") };
        evd.close();
        await wait(50);
        return { bad, markup, before, clicked, head, closing, closed, entered, escaped, spaceDown, spaceUp, labelled, sounds: [...uiSounds], errors: window.errors };
      });
      assert.deepEqual(result.errors, []);
      assert.match(result.bad, /CracktroDeck\.aw: tooltip: title is required/);
      assert.match(result.markup.cls, /\bfm-out fm-tooltip\b/);
      assert.deepEqual({ ...result.markup, cls: undefined }, { cls: undefined, role: "button", tab: "0", label: "About Pull request <draft>", popup: "dialog", expanded: false, plain: false });
      assert.deepEqual(result.clicked, { open: true, tip: true, kicker: false, inBar: true, title: "Pull request <draft>", text: "Line one\nLine two", described: "evd-d",
        excerpt: false, lit: true, hold: true, state: result.before, anims: ["::backdrop:evd-fade", "panel:evd-up"], popover: false });
      assert.deepEqual(result.head, { glyph: true, hidden: "true", box: "272 29 96 92", text: "Pull request <draft>", bare: true }, "the panel is headed by a copy of the node, fitted without its halo, then the title");
      assert.deepEqual(result.labelled, { kids: ["svg"], role: "img", name: "developer" }, "a node labelled with the title heads the panel alone");
      assert.deepEqual(result.closing, { open: true, out: true, anims: ["::backdrop:evd-fade", "panel:evd-down"] }, "Close slides the panel down and fades the backdrop before closing");
      assert.deepEqual(result.closed, { open: false, focus: true, lit: false, hold: false, state: result.before });
      assert.deepEqual(result.entered, { open: true, state: result.before }, "Enter on the node opens it instead of stepping the slide");
      assert.deepEqual(result.escaped, { open: false, focus: true }, "Esc slides it down and returns focus to the node");
      assert.equal(result.spaceDown, false, "Space opens on keyup, like a native button");
      assert.deepEqual(result.spaceUp, { open: true, state: result.before });
      assert.deepEqual(result.sounds, ["on", "off", "on", "off", "on", "off", "on", "off"]);
    });
    await t.test("controller.sound sets the deck's sound, reports it and announces cracktro:sound", async () => {
      const p = await page("?motion=0", 1280, 720);
      const result = await p.evaluate(() => {
        const deck = CracktroDeck.deck(), events = [], snd = () => document.querySelector(".cr-snd")?.getAttribute("aria-pressed");
        addEventListener("cracktro:sound", e => events.push(e.detail.on));
        const before = deck.soundState();
        const on = deck.sound(true), again = deck.sound(true), state = deck.soundState(), pressed = snd();
        const off = deck.sound(false), flip = deck.sound();
        deck.sound(false);
        return { before, on, again, state, pressed, off, flip, after: deck.soundState(), events, errors: window.errors };
      });
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.before, { available: true, on: false });
      assert.deepEqual({ on: result.on, again: result.again, off: result.off, flip: result.flip }, { on: true, again: true, off: false, flip: true });
      assert.deepEqual(result.state, { available: true, on: true });
      assert.equal(result.pressed, "true", "the deck sound button shows the new state");
      assert.deepEqual(result.after, { available: true, on: false });
      assert.deepEqual(result.events, [true, false, true, false], "only real changes are announced");
    });
    await t.test("math evidence uses equation cards and scrolls beneath the header", async () => {
      const p = await page("?motion=0", 360, 480);
      const frame = await p.evaluate(() => {
        const steps = Array.from({ length: 12 }, (_, i) => ({
          text: "Step " + (i + 1) + ": use `agentCount` to calculate the capacity.",
          math: "totalFixRate = agentCount * serviceRate",
        }));
        const trigger = CracktroDeck.explain({ title: "Fix capacity", steps });
        document.querySelector(".slide.active").append(trigger);
        trigger.click();
        const dialog = document.querySelector("dialog.cr-evd");
        const body = dialog.querySelector("#evd-d");
        const card = body.querySelector("p + .cr-evd-math");
        const formula = card.querySelector("math"), position = body.getBoundingClientRect();
        const identifier = getComputedStyle(formula.querySelector("mi")), prose = getComputedStyle(body.querySelector("p"));
        return {
          hasList: !!body.querySelector("ul, ol, li"),
          formulas: body.querySelectorAll("p + .cr-evd-math > math").length,
          namespace: formula.namespaceURI,
          cardBackground: getComputedStyle(card).backgroundColor,
          cardBorder: getComputedStyle(card).borderTopColor,
          dialogBackground: getComputedStyle(dialog).backgroundColor,
          formulaFont: identifier.fontFamily,
          codeFont: getComputedStyle(body.querySelector("code")).fontFamily,
          proseFont: prose.fontFamily,
          formulaSize: identifier.fontSize,
          proseSize: prose.fontSize,
          overflow: body.scrollHeight - body.clientHeight,
          position: { x: Math.round(position.left + position.width / 2), y: Math.round(position.top + position.height / 2) },
        };
      });
      assert.equal(frame.hasList, false);
      assert.equal(frame.formulas, 12);
      assert.equal(frame.namespace, "http://www.w3.org/1998/Math/MathML");
      assert.equal(frame.cardBackground, "rgb(21, 27, 35)");
      assert.equal(frame.cardBorder, "rgb(48, 54, 61)");
      assert.notEqual(frame.cardBackground, frame.dialogBackground);
      assert.equal(frame.formulaFont, frame.codeFont);
      assert.notEqual(frame.formulaFont, frame.proseFont);
      assert.equal(frame.formulaSize, frame.proseSize);
      assert.ok(frame.overflow > 0);

      const readScroll = (expected, end) => p.evaluate(async ({ expected, end }) => {
        const body = document.querySelector("#evd-d"), close = document.querySelector(".cr-evd .cr-fz-x");
        const deadline = performance.now() + 1000;
        while (expected != null && (end ? body.scrollTop < expected : body.scrollTop <= expected) && performance.now() < deadline) {
          await new Promise(requestAnimationFrame);
        }
        return { top: body.scrollTop, closeTop: close.getBoundingClientRect().top, focused: document.activeElement === body };
      }, { expected, end });
      const before = await readScroll();
      await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", ...frame.position, deltaX: 0, deltaY: 150 });
      const wheel = await readScroll(before.top);
      assert.ok(wheel.top > before.top, "the wheel scrolls the explanation");
      assert.equal(wheel.closeTop, before.closeTop, "Close stays in view while scrolling");

      for (const [key, code] of [["Tab", 9], ["End", 35]]) {
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code });
        await p.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
      }
      const keyboard = await readScroll(frame.overflow, true);
      assert.ok(keyboard.focused, "Tab reaches the scroll region");
      assert.equal(keyboard.top, frame.overflow, "End reaches the end of the explanation");
      assert.equal(keyboard.closeTop, before.closeTop);
    });
    await t.test("Monarch enhances snippets, evidence and reading blocks without replacing literal source or line marks", async () => {
      const p = await page("highlight/?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck(), host = document.querySelector(".fixture");
        const workers = [];
        window.Worker = class extends Worker {
          constructor(url, options) {
            super(url, options);
            workers.push([url.pathname, options.type]);
          }
        };
        CracktroDeck.registerGrammar("demo", { tokenizer: {
          root: [[/BEGIN/, "keyword", "@body"]], body: [[/END/, "keyword", "@pop"], [/.+/, "string"]],
        } });
        const lines = ["BEGIN", "<img src=x>", "END"];
        const cfg = { kind: "code", language: "demo", file: "demo.src", first: 8, lines, mark: [9],
          href: `https://github.com/acme/demo/blob/${"a".repeat(40)}/demo.src?plain=1#L8-L10` };
        const b = host.appendChild(CracktroDeck.evidence({ ...cfg, title: "Source" }));
        const cold = !workers.length;
        const pre = host.appendChild(CracktroDeck.snippet(lines, { language: "demo", first: 8, mark: [9], label: "Snippet" }));
        const marked = pre.querySelector("mark");
        const immediate = marked.textContent;
        b.click();
        await deck.whenSettled();
        const read = el => [...el.querySelectorAll("[data-cr-token]")].map(n => [n.dataset.crToken, n.textContent]);
        const dialog = document.querySelector("dialog.cr-evd");
        const evidence = read(dialog), line = dialog.querySelector("mark").dataset.line;
        const color = el => getComputedStyle(el.querySelector("[data-cr-token]")).color;
        const styled = color(dialog) === color(pre) && color(pre) !== getComputedStyle(pre).color;
        dialog.querySelector(".cr-fz-x").click();
        const generated = CracktroDeck.evidence({ kind: "issue", title: "Item", href: "https://github.com/acme/demo/issues/5",
          first: 1, lines: ["**result**"], source: cfg });
        host.append(generated);
        generated.click();
        await deck.whenSettled();
        const nested = read(dialog.querySelector(".cr-evd-gen")), markdown = dialog.querySelector("strong").textContent;
        dialog.querySelector(".cr-fz-x").click();
        const sql = host.appendChild(CracktroDeck.snippet("select", { language: "SQL" }));
        deck.slides[deck.current()].reading = { blocks: [{ type: "code", language: "sql", text: "select\n\nselect" }] };
        deck.setView("reading");
        await deck.whenSettled();
        const reader = document.querySelector(".cracktro-reader code");
        deck.setView("stage");
        return { cold, immediate, styled, evidence, nested, markdown, line, snippet: read(pre),
          stable: pre.querySelector("mark") === marked && !pre.querySelector("img"),
          sql: read(sql), workers, reader: read(reader), text: reader.textContent, errors };
      });
      assert.equal(result.cold, true);
      assert.equal(result.immediate, "9<img src=x>");
      assert.equal(result.stable, true);
      assert.equal(result.styled, true);
      assert.equal(result.line, "9");
      assert.deepEqual(result.snippet, [["keyword.demo", "BEGIN"], ["string.demo", "<img src=x>"], ["keyword.demo", "END"]]);
      assert.deepEqual(result.evidence, result.snippet);
      assert.deepEqual(result.nested, result.snippet);
      assert.equal(result.markdown, "result");
      assert.deepEqual(result.workers, [["/syntax-worker.js", "module"]]);
      assert.deepEqual(definitions.filter(url => url.endsWith("/sql.ts")), ["/definitions/sql/sql.ts"]);
      assert.deepEqual(result.sql, [["keyword.sql", "select"]]);
      assert.deepEqual(result.reader, [...result.sql, ...result.sql]);
      assert.equal(result.text, "select\n\nselect");
      assert.deepEqual(result.errors, []);
    });
    await t.test("reading HTML matches live Monarch and ANSI runs without scripts or a worker at viewing time", async () => {
      const p = await page("highlight/?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const deck = CracktroDeck.deck();
        deck.slides[deck.current()].reading = { blocks: [
          { type: "code", language: "lean", text: "def x := 1\n\n-- <literal> & text" },
          { type: "code", language: "lean", text: "\x1b[1;32mdef\x1b[0m" },
        ] };
        const inspect = root => [...root.querySelectorAll("pre code")].map(code => ({
          text: code.textContent,
          runs: [...code.querySelectorAll(".cr-ansi-fg")].map(span => {
            const style = getComputedStyle(span);
            return [span.dataset.crToken || "ansi", span.textContent, style.color, style.fontStyle, style.fontWeight];
          }),
        }));
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
        const dialog = document.querySelector("dialog.cr-shr");
        dialog.querySelector('input[value="pdf"]').click();
        const format = dialog.querySelector("#shr-format");
        format.value = "reading";
        format.dispatchEvent(new Event("change"));
        const button = [...dialog.querySelectorAll("button")].find(b => b.textContent === "Download HTML");
        let url;
        document.addEventListener("click", e => {
          if (e.target.download) {
            e.preventDefault();
            url = e.target.href;
          }
        });
        button.click();
        while (button.disabled) await new Promise(requestAnimationFrame);
        if (!url) throw new Error(dialog.innerText);
        dialog.close();
        const frame = document.createElement("iframe");
        const loaded = new Promise(resolve => { frame.onload = resolve; });
        frame.src = url;
        document.body.append(frame);
        await loaded;
        const doc = frame.contentDocument;
        deck.setView("reading");
        await deck.whenSettled();
        const reader = document.querySelector(".cracktro-reader");
        reader.dataset.palette = "light";
        await Promise.all(reader.getAnimations({ subtree: true }).map(animation => animation.finished));
        return { live: inspect(reader), exported: inspect(doc), scripts: doc.scripts.length, errors };
      });
      assert.deepEqual(result.errors, []);
      assert.equal(result.scripts, 0);
      assert.deepEqual(result.live.map(b => b.text), ["def x := 1\n\n-- <literal> & text", "def"]);
      assert.deepEqual(result.live.flatMap(b => b.runs.map(r => r[0])), ["keyword.lean", "operator.lean", "number.lean", "comment.lean", "ansi"]);
      assert.deepEqual(result.exported, result.live);
    });
    await t.test("blocked workers leave even local grammars plain; a later worker can retry", async () => {
      const p = await page("highlight/?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const { snippet, deck } = CracktroDeck;
        const Worker = window.Worker;
        window.Worker = class { constructor() { throw new Error("worker blocked"); } };
        const plain = snippet("def example", { language: "lean" });
        await deck().whenSettled();
        window.Worker = Worker;
        const retry = snippet("def example", { language: "lean" });
        await deck().whenSettled();
        return { text: plain.textContent, plain: !plain.querySelector("[data-cr-token]"),
          warned: warns.some(w => w.includes("worker blocked")), token: retry.querySelector("[data-cr-token]")?.dataset.crToken };
      });
      assert.deepEqual(result, { text: "def example", plain: true, warned: true, token: "keyword.lean" });
    });
    await t.test("missing grammar keeps readable source and can retry; ANSI needs no download", async () => {
      const p = await page("highlight/?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const { snippet, deck } = CracktroDeck;
        let workers = 0;
        window.Worker = class extends Worker {
          constructor(...args) { super(...args); workers++; }
        };
        const ansi = snippet("\x1b[32mdef\x1b[0m", { language: "py" });
        const cold = !workers;
        const plain = snippet("def <literal>", { language: "python" });
        await deck().whenSettled();
        const retry = snippet("def", { language: "py" });
        await deck().whenSettled();
        return { workers, cold, ansi: ansi.textContent, plain: plain.textContent, token: retry.querySelector("[data-cr-token]")?.dataset.crToken,
          warned: warns.some(w => w.includes("cannot highlight python") && w.includes("404")) };
      });
      assert.deepEqual(result, { workers: 1, cold: true, ansi: "def", plain: "def <literal>", token: "keyword.python", warned: true });
      assert.equal(definitions.filter(url => url.endsWith("/python.ts")).length, 2);
    });
    await t.test("slide-level evidence is a visible labeled corner button", async () => {
      const p = await page("?motion=0#red", 1280, 720);
      const result = await p.evaluate(() => {
        const button = document.querySelector(".slide.active .cr-evb-slot");
        const inline = document.querySelector(".fixture .cr-evb");
        const style = getComputedStyle(button);
        const resting = { opacity: style.opacity, background: style.backgroundColor, height: button.offsetHeight };
        const label = button.textContent;
        button.focus();
        const focused = style.outlineStyle === "solid" && parseFloat(style.outlineWidth) > 0;
        button.click();
        const dialog = document.querySelector("dialog.cr-evd");
        return { resting, label, focused, opens: dialog.open && dialog.querySelector("#evd-t").textContent === "Slide evidence",
          inline: { label: inline.getAttribute("aria-label"), text: inline.textContent, display: getComputedStyle(inline).display } };
      });
      assert.equal(result.label, "Evidence");
      assert.equal(result.resting.opacity, "1", "the corner control is not dimmed at rest");
      assert.match(result.resting.background, /^rgb\(/, "an opaque fill keeps the label legible over the slide");
      assert.ok(result.resting.height >= 48, "the corner control has a comfortable target at stage size");
      assert.equal(result.focused, true);
      assert.equal(result.opens, true);
      assert.deepEqual(result.inline, { label: "Show evidence", text: "", display: "inline-grid" });
    });
    await t.test("flow node evidence opens the Show evidence panel from the node, and interactive nodes get a halo", async () => {
      const p = await page("?motion=0", 1280, 720);
      const result = await p.evaluate(async () => {
        const node = document.getElementById("evBox"), tip = document.getElementById("tipBox"), evd = document.querySelector("dialog.cr-evd");
        const ev = { kind: "issue", title: "E", href: "https://github.com/acme/demo/issues/3", first: 1, lines: ["x"] };
        const fails = [{ tooltip: { title: "T", text: "x" }, evidence: ev }, { evidence: { ...ev, href: "https://example.com/x" } }].map(o => {
          try { CracktroDeck.aw.box({ x: 0, y: 0, icon: "pr", ...o }); } catch (e) { return e.message; }
          return "";
        });
        const halo = n => n.firstElementChild?.classList.contains("fm-halo") ? getComputedStyle(n.firstElementChild).opacity : null;
        const markup = { cls: node.getAttribute("class"), label: node.getAttribute("aria-label"), expanded: node.hasAttribute("aria-expanded"),
          halos: [halo(node), halo(tip)], plain: !!CracktroDeck.aw.box({ x: 0, y: 0, icon: "pr" }).querySelector(".fm-halo") };
        uiSounds.length = 0;
        node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(r => setTimeout(r, 300));
        const clicked = { open: evd.open, title: evd.querySelector("#evd-t")?.textContent, lit: node.classList.contains("awi-on"), halo: halo(node),
          popover: !!document.querySelector(".cr-awd-pop.on") };
        evd.close();
        await new Promise(r => setTimeout(r, 50)); // the dialog's close event fires on a later task
        const closed = { focus: document.activeElement === node, lit: node.classList.contains("awi-on") };
        node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        const entered = evd.open;
        evd.close();
        await new Promise(r => setTimeout(r, 50));
        return { fails, markup, clicked, closed, entered, sounds: [...uiSounds], errors: window.errors,
          deprecated: { warns: warns.filter(w => /deprecated/.test(w)), slots: document.querySelectorAll(".cr-evb-slot").length } };
      });
      assert.deepEqual(result.errors, []);
      assert.equal(result.deprecated.slots, 1, "a deprecated slide evidence field still renders its button");
      assert.equal(result.deprecated.warns.length, 1);
      assert.match(result.deprecated.warns[0], /^CracktroDeck: the slide `evidence` field is deprecated \(#red\); pass `evidence` to the aw\.agent, person or aw\.box node/);
      assert.match(result.fails[0], /tooltip or evidence, not both/);
      assert.match(result.fails[1], /^CracktroDeck\.aw: evidence: href must link the generated issue itself/);
      assert.match(result.markup.cls, /\bfm-out fm-tooltip fm-evidence\b/);
      assert.equal(result.markup.label, "Show evidence: Node evidence");
      assert.equal(result.markup.expanded, false);
      assert.deepEqual(result.markup.halos, ["0", "0"], "both interactive nodes draw a hidden halo first");
      assert.equal(result.markup.plain, false, "a plain node has no halo");
      assert.deepEqual(result.clicked, { open: true, title: "Node evidence", lit: true, halo: "1", popover: false });
      assert.deepEqual(result.closed, { focus: true, lit: false });
      assert.equal(result.entered, true, "Enter on an evidence node opens the panel");
      assert.deepEqual(result.sounds, ["on", "off", "on", "off"]);
    });
    await t.test("screenshot URL normalization avoids the kiosk lobby and special window modes", async () => {
      const clean = new URL(screenshotURL("http://fixture.test/?kiosk=1&voice=1&presenter=peer#light&embed=1&kiosk=1&motion=1"));
      const p = await page(clean.search + clean.hash);
      assert.deepEqual(await p.evaluate(() => ({
        lobby: document.body.classList.contains("lobby"),
        embed: CracktroDeck.embed, presenter: CracktroDeck.presenter,
      })), { lobby: false, embed: false, presenter: false });
    });
    await t.test("an unversioned source runtime exposes a null release", async () => {
      const p = await page("#first");
      assert.equal(await p.evaluate(() => CracktroDeck.release), null);
      assert.equal(await p.evaluate(() => document.querySelector(".cr-smp-bar .cr-smp-ver").textContent), "cracktro unversioned");
    });
    await t.test("the slide map opens with Tours collapsed and no timer presets", async () => {
      const p = await page("#first&tour=short");
      const press = async (key, code, windowsVirtualKeyCode) => {
        for (const type of ["keyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode });
      };
      const state = () => p.evaluate(() => {
        const map = document.querySelector("dialog.cr-smp");
        const tours = map.querySelector("details.cr-smp-tours");
        return {
          open: map.open,
          tours: tours?.open,
          timerPresets: !!map.querySelector('[aria-label="Break timer lengths"]'),
        };
      });
      await press("g", "KeyG", 71);
      assert.deepEqual(await state(), { open: true, tours: false, timerPresets: false });
      await press("t", "KeyT", 84);
      assert.equal((await state()).tours, true);
      assert.equal(await p.evaluate(() => document.activeElement.querySelector("b")?.textContent), "short");
      await press("Escape", "Escape", 27);
      await press("g", "KeyG", 71);
      assert.equal((await state()).tours, false);
      await press("d", "KeyD", 68);
      assert.equal(await p.evaluate(() => document.querySelector("dialog.cr-smp.design")?.open), true);
    });
    await t.test("the slide map names and links the stamped release", async () => {
      const p = await page("stamped#first");
      assert.deepEqual(await p.evaluate(() => {
        const v = document.querySelector(".cr-smp-bar .cr-smp-ver");
        return [CracktroDeck.release?.tag, v.tagName, v.textContent, v.getAttribute("href")];
      }), ["v1.2.3", "A", "cracktro v1.2.3", "https://github.com/githubnext/cracktro/releases/tag/v1.2.3"]);
    });
  } finally {
    await browser.close();
    await new Promise(done => server.close(done));
    rmSync(workspace, { recursive: true, force: true });
  }
});
