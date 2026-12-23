import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("Cracktro guides expose 5-10 distinct search terms on one frontmatter line", () => {
  const root = new URL("../../skills/cracktro/", import.meta.url);
  const guides = globSync("**/*.md", {
    cwd: root,
    exclude: ["**/node_modules/**", "**/fixtures/**", "**/fixture/**",
      "starter/**/slides.md", "starter/**/slides/**", "starter/content/**", "staleness/slide-freshness.md"],
  });
  assert.ok(guides.includes("SKILL.md"));
  for (const file of guides) {
    const text = readFileSync(new URL(file, root), "utf8").replaceAll("\r\n", "\n");
    const front = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    const lines = front.split("\n").filter(line => /^ *keywords:/.test(line));
    assert.equal(lines.length, 1, file);
    if (file.endsWith("SKILL.md") || file.endsWith(".agent.md"))
      assert.match(front, /^metadata:\n(?:    .*\n)*    keywords: /m, file);
    const terms = lines[0].replace(/^ *keywords:/, "").toLowerCase().split(",").map(term => term.trim());
    assert.ok(terms.length >= 5 && terms.length <= 10 && !terms.includes(""), file);
    assert.equal(new Set(terms).size, terms.length, file);
  }
});
