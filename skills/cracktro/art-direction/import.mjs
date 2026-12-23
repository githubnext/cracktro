// Report ordinals belong to rows, not to the deduplicated CSL items.
export function importRows(bibliography, rows) {
  const items = [...bibliography], register = [], ordinals = new Set();
  const identities = new Map(), ids = new Set();
  function record(item) {
    if (!item.id || !item.title || !item.type || ids.has(item.id)) throw Error(`Invalid CSL item ${item.id}`);
    ids.add(item.id);
    for (const ref of [item.DOI, item.URL].filter(Boolean)) {
      if (identities.has(ref)) throw Error(`Conflicting identity ${ref}`);
      identities.set(ref, item.id);
    }
  }
  items.forEach(record);
  for (const { ordinal, provenance, item } of rows) {
    if (!Number.isInteger(ordinal) || ordinals.has(ordinal) || !provenance)
      throw Error(`Invalid report provenance at ${ordinal}`);
    ordinals.add(ordinal);
    const matches = new Set([item.DOI, item.URL].filter(Boolean).map(ref => identities.get(ref)).filter(Boolean));
    if (matches.size > 1) throw Error(`Ambiguous identity at ${ordinal}`);
    if (!matches.size) {
      record(item);
      items.push(item);
    }
    const id = [...matches][0] ?? item.id;
    for (const ref of [item.DOI, item.URL].filter(Boolean)) identities.set(ref, id);
    register.push({ ordinal, provenance, id, item });
  }
  return { items, register };
}
