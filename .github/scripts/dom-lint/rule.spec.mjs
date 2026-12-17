import assert from "node:assert/strict";
import test from "node:test";
import { lintHTML, lintJS } from "./rule.mjs";

const rules = source => lintJS(source).map(f => f.rule);

test("DOM lint rejects reads, writes and builder properties, except direct literal clears", () => {
  for (const property of ["innerHTML", "outerHTML"]) {
    for (const statement of [
      `el.${property}`, `el?.["${property}"]`, `el.${property} += ''`,
      `el.${property} = '' + value`, `el.${property} = other.${property}`,
      `h('div', { ${property}: markup })`, `const { ${property}: value } = el`,
    ]) assert.ok(rules(statement).includes("dom"), statement);
    for (const statement of [
      `el.${property} = ""`, `el["${property}"] = /* clear */ ''`, `el.${property} = \`\``,
      `// el.${property} = data`, `log("el.${property}")`,
    ]) assert.deepEqual(lintJS(statement), [], statement);
  }
});

test("DOM lint rejects document.write and document.writeln calls", () => {
  for (const statement of [
    `document.write(markup)`, `document.writeln(markup)`, `document["write"](markup)`,
  ]) assert.ok(lintJS(statement).some(f => f.rule === "dom"), statement);
  for (const statement of [
    `document.writer(markup)`, `otherDocument.write(markup)`, `// document.write(markup)`,
    `log("document.write(markup)")`,
  ]) assert.deepEqual(lintJS(statement), [], statement);
});

test("eval lint rejects every way to run source text or page scripts", () => {
  for (const statement of [
    `eval(code)`, `(0, eval)(code)`, `const run = eval`, `globalThis.eval(code)`, `window["eval"](code)`,
    `new Function("a", body)`, `Function(body)()`, `globalThis.Function(body)`,
    `setTimeout("tick()", 10)`, `setInterval(\`tick(\${n})\`)`, `window.setTimeout("a" + b)`,
    `import vm from "node:vm"`, `import { runInNewContext } from "vm"`, `require("vm")`, `await import("node:vm")`,
    `page.evaluate(() => 1)`, `page.evaluateHandle(fn)`, `locator.evaluateAll(fn)`, `page.$eval("a", fn)`,
    `page.addInitScript(src)`, `page.addScriptTag({ path })`, `page["evaluate"](fn)`,
    `send("Runtime.evaluate", { expression })`, `send("Runtime.callFunctionOn", params)`,
    `send("Page.addScriptToEvaluateOnNewDocument", { source })`,
  ]) assert.ok(rules(statement).includes("eval"), statement);
  for (const statement of [
    `setTimeout(tick, 10)`, `setTimeout(() => tick(), 10)`, `x instanceof Function`, `typeof f === "function"`,
    `evaluateAdmission(snapshot)`, `export function evaluate() {}`, `const o = { eval: 1 }`, `o.evaluation`,
    `// eval(code)`, `log("evaluate")`, `spawn(node, ["--eval", code])`, `import fs from "node:fs"`,
  ]) assert.deepEqual(lintJS(statement), [], statement);
});

test("HTML lint checks inline scripts with original line numbers, not data blocks", () => {
  assert.deepEqual(lintHTML(`<script type="application/json">{"innerHTML":1, "eval":"x"}</script>
<script type="module">
  el.outerHTML = value;
</script>
<button onclick="return this.innerHTML">Open</button>
<button onclick="eval(this.dataset.code)">Run</button>`), [
    { rule: "dom", name: "outerHTML", line: 3 }, { rule: "dom", name: "innerHTML", line: 5 },
    { rule: "eval", name: "eval", line: 6 },
  ]);
});
