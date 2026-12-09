import assert from "node:assert/strict";
import test from "node:test";
import { lintHTML, lintJS } from "./rule.mjs";

test("DOM lint rejects reads, writes and builder properties, except direct literal clears", () => {
  for (const property of ["innerHTML", "outerHTML"]) {
    for (const statement of [
      `el.${property}`, `el?.["${property}"]`, `el.${property} += ''`,
      `el.${property} = '' + value`, `el.${property} = other.${property}`,
      `h('div', { ${property}: markup })`, `const { ${property}: value } = el`,
    ]) assert.ok(lintJS(statement).length, statement);
    for (const statement of [
      `el.${property} = ""`, `el["${property}"] = /* clear */ ''`, `el.${property} = \`\``,
      `// el.${property} = data`, `log("el.${property}")`,
    ]) assert.deepEqual(lintJS(statement), [], statement);
  }
});

test("HTML lint checks inline scripts with original line numbers, not data blocks", () => {
  assert.deepEqual(lintHTML(`<script type="application/json">{"innerHTML":1}</script>
<script type="module">
  el.outerHTML = value;
</script>
<button onclick="return this.innerHTML">Open</button>`), [
    { property: "outerHTML", line: 3 }, { property: "innerHTML", line: 5 },
  ]);
});
