import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

const ENGINE = readFileSync(new URL("../engine/brand-grid.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const usage = "Usage: node <skill-dir>/brand-grid/upgrade.mjs [--write] DECK_DIR";

function attribute(tag, name) {
  const match = new RegExp(`(\\s)${name}(\\s*=\\s*)(?:"([^"]*)"|'([^']*)'|([^\\s/>]+))`, "i").exec(tag);
  if (!match) return null;
  const quoted = match[3] !== undefined || match[4] !== undefined;
  const value = match[3] ?? match[4] ?? match[5];
  const start = match.index + match[1].length + name.length + match[2].length + Number(quoted);
  return { value, start, end: start + value.length };
}

export function classicBrandGridScripts(deck, html) {
  const root = resolve(deck);
  const findings = [];
  const comments = [...html.matchAll(/<!--[\s\S]*?(?:-->|$)/g)];
  let commentIndex = 0, scriptEnd = 0;
  for (const match of html.matchAll(/<script\b[^>]*>/gi)) {
    while (comments[commentIndex] && comments[commentIndex].index + comments[commentIndex][0].length <= match.index) commentIndex++;
    if (match.index < scriptEnd ||
        (comments[commentIndex] && comments[commentIndex].index <= match.index)) continue;
    const tag = match[0];
    const closing = /<\/script\s*>/ig;
    closing.lastIndex = match.index + tag.length;
    scriptEnd = closing.exec(html) ? closing.lastIndex : html.length;
    const src = attribute(tag, "src");
    const type = attribute(tag, "type");
    if (!src || type?.value.toLowerCase() === "module") continue;
    const localSrc = src.value.split(/[?#]/, 1)[0];
    if (/^(?:[a-z][a-z\d+.-]*:|\/|\\\\)/i.test(localSrc)) continue;
    let path;
    try {
      path = resolve(root, decodeURIComponent(localSrc));
    } catch {
      continue;
    }
    const rel = relative(root, path);
    if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel) ||
        basename(path) !== "brand-grid.js" || !existsSync(path)) continue;
    if (readFileSync(path, "utf8").replace(/\r\n/g, "\n") !== ENGINE) continue;
    findings.push({
      offset: match.index,
      line: html.slice(0, match.index).split(/\r?\n/).length,
      src: src.value,
      ...(type && { typeStart: match.index + type.start, typeEnd: match.index + type.end }),
    });
  }
  return findings;
}

export function upgradeBrandGridScripts(deck, { write = false } = {}) {
  const root = resolve(deck);
  const index = join(root, "index.html");
  if (!existsSync(index)) throw new Error(`Missing ${index}`);
  const html = readFileSync(index, "utf8");
  const findings = classicBrandGridScripts(root, html);
  if (write && findings.length) {
    let updated = html;
    for (const finding of findings.toReversed()) {
      if (finding.typeStart !== undefined) {
        updated = updated.slice(0, finding.typeStart) + "module" + updated.slice(finding.typeEnd);
      } else {
        const insertion = finding.offset + "<script".length;
        updated = updated.slice(0, insertion) + ' type="module"' + updated.slice(insertion);
      }
    }
    writeFileSync(index, updated);
  }
  return findings;
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      args: process.argv.slice(2), allowPositionals: true,
      options: { write: { type: "boolean" }, help: { type: "boolean", short: "h" } },
    });
    if (values.help) {
      console.log(usage);
    } else {
      if (positionals.length !== 1) throw new Error(usage);
      const findings = upgradeBrandGridScripts(positionals[0], { write: values.write });
      if (!findings.length) console.log("No classic tags for the shipped ESM Brand Grid found.");
      else if (values.write) console.log(`Updated index.html: added type="module" to ${findings.length} Brand Grid script tag(s).`);
      else {
        for (const { line, src } of findings) {
          console.log(`index.html:${line}: ${src} loads the ESM Brand Grid as a classic script; add type="module".`);
        }
        process.exitCode = 1;
      }
    }
  } catch (error) {
    console.error(`brand-grid upgrade: ${error.message}`);
    process.exitCode = 1;
  }
}
