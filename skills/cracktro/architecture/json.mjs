// JSON.parse validates the document. Index punctuation in source order rather
// than walking the result: integer keys can change order and names can repeat.
export function locations(text, root, start = 1, bounded = false) {
  if (!bounded && !text.includes("\n")) return () => start;
  const index = new WeakMap(), stack = [];
  let line = start, current, key, count = 0;
  for (const [token] of text.matchAll(/"(?:\\.|[^"\\])*"|\n|[{}[\],]/g)) {
    if (token === "\n") line++;
    else if (token === "{" || token === "[") {
      if (bounded && (stack.length >= 96 || ++count > 100000)) throw new Error("Architecture exceeds JSON limit");
      // JSON.parse keeps the last subtree for duplicate keys.
      const child = !stack.length ? root : current && Object.hasOwn(current, key) ? current[key] : undefined;
      stack.push([current, key]);
      current = child;
      key = token === "[" ? 0 : null;
      if (current && typeof current === "object") index.set(current, new Map([[null, line]]));
    } else if (token === "}" || token === "]") {
      [current, key] = stack.pop();
    } else if (token === ",") {
      key = typeof key === "number" ? key + 1 : null;
    } else if (key === null) {
      key = JSON.parse(token);
      index.get(current)?.set(key, line);
    }
  }
  return (item, field = null) => index.get(item)?.get(field) ?? index.get(item)?.get(null) ?? start;
}

export function locatedJson(text, start) {
  let doc;
  try { doc = JSON.parse(text); } catch { throw new Error("Invalid architecture JSON"); }
  return { doc, at: locations(text, doc, start, true) };
}
