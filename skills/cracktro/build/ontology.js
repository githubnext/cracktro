// Only this narrow, reviewed projection crosses the publication boundary.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { isPublicText } from "./bibliography.js";
import { ONTOLOGY } from "./layout.js";
import { serializeJsonLd } from "./slides.js";

const approved = (item, fields) => item?.reviewed === true && item.publish === true &&
  Object.keys(item).every(key => key === "reviewed" || key === "publish" || fields.includes(key));

function text(value, limit = 80) {
  return isPublicText(value) && value.length <= limit && value.trim() === value &&
    !/[<>`]|:\/\/|(?:password|secret|token|api[-_ ]?key|authorization)\s*[:=]|\bbearer\s+|-----BEGIN |(?:AKIA|ASIA)[A-Z0-9]{16}|\bsk-[\w-]{16,}/i.test(value);
}

export function loadOntology(file, slides) {
  if (!file) return;
  let snapshot;
  try {
    if (!lstatSync(dirname(file)).isDirectory() || !lstatSync(file).isFile()) return;
    snapshot = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError || ["ENOENT", "EACCES", "EPERM"].includes(error.code)) return;
    throw error;
  }
  if (!approved(snapshot, ["version", "nodes", "edges"]) || snapshot.version !== 1 ||
      !Array.isArray(snapshot.nodes) || !Array.isArray(snapshot.edges)) return;
  const slideIds = new Set(slides.map(s => s.id));
  const refs = new Set(slides.flatMap(s => s.bibliography?.map(c => c.ref) || []));
  const links = (values, known) => [...new Set(values?.filter(id => known.has(id)))];
  const ids = new Set(), nodes = [], edges = [];
  for (const node of snapshot.nodes) {
    if (!approved(node, ["id", "label", "type", "domain", "topic", "summary", "slides", "refs"])) continue;
    const { id, label, type, domain, topic, summary } = node;
    if (!text(id) || !/^[A-Za-z0-9][\w.:-]*$/.test(id) || !text(label) || !text(type) ||
        (domain !== undefined && !text(domain)) || (topic !== undefined && !text(topic)) ||
        (summary !== undefined && !text(summary, 400)) ||
        [node.slides, node.refs].some(list => list !== undefined && !Array.isArray(list))) continue;
    if (ids.has(id)) return;
    ids.add(id);
    nodes.push({ id, label, type, domain, topic, summary, slides: links(node.slides, slideIds), refs: links(node.refs, refs) });
  }
  if (!nodes.length) return;
  for (const edge of snapshot.edges) {
    if (!approved(edge, ["source", "target", "type"])) continue;
    const { source, target, type } = edge;
    if (ids.has(source) && ids.has(target) && text(type)) edges.push({ source, target, label: type });
  }
  return { nodes, edges };
}

// Inert data, not an executable script or a playback fetch. Strip stale data on every rebuild.
export function syncOntology(html, graph) {
  const open = /<template\s+id=["']?cracktro-ontology["']?\s*>/gi;
  const close = /<\/template>\n?/gi;
  let clean = "", cursor = 0;
  for (let match; (match = open.exec(html));) {
    close.lastIndex = open.lastIndex;
    if (!close.test(html)) break; // No later opener can have a closing tag either.
    clean += html.slice(cursor, match.index);
    cursor = close.lastIndex;
    open.lastIndex = cursor;
  }
  clean += html.slice(cursor);
  if (!graph) return clean;
  if (!/<\/head>/i.test(clean)) throw new Error("cracktro: ontology needs a </head>");
  return clean.replace(/<\/head>/i, end => `<template id="cracktro-ontology">${serializeJsonLd(graph)}</template>\n${end}`);
}

// Check the vendored bundle offline, including its provenance header.
export const ontologyPin = {
  version: "1.1.28",
  sha256: "4d5d570840c9e07f2e43cf80d4da43ffe112930326d6399b9e63381380dead9f",
};

// Host dev servers may otherwise serve the authoring file through their static fallback.
export function blockOntologySource(pathname, res) {
  if (!decodeURIComponent(pathname).replaceAll("\\", "/").toLowerCase().endsWith(`/${ONTOLOGY}`)) return false;
  res.statusCode = 404;
  res.end();
  return true;
}

export function checkOntologyOutput(output) {
  if (lstatSync(join(output, ONTOLOGY), { throwIfNoEntry: false }))
    throw new Error(`cracktro: exclude ${ONTOLOGY} from the static site copy; publish only the generated projection`);
}

export function checkPublishedOntologyAssets(output, publishedDeck, { deck, runtime }) {
  // Scaffold writes deck-relative script URLs, even when the host remaps the page.
  const dir = runtime ? resolve(publishedDeck, relative(deck, runtime)) : publishedDeck;
  const path = relative(output, dir);
  if (isAbsolute(path) || path === ".." || path.startsWith(`..${sep}`))
    throw new Error("cracktro: published runtime must be inside the output directory");
  checkOntologyAssets(dir);
}

export function checkOntologyAssets(dir) {
  for (const name of ["ontology.js", "graph.js", "msagl.js", "msagl-LICENSE.txt"]) {
    if (!lstatSync(join(dir, name), { throwIfNoEntry: false })?.isFile())
      throw new Error(`cracktro: missing local ${name}; refresh the deck with scaffold.mjs`);
  }
  const bundle = readFileSync(join(dir, "msagl.js"), "utf8").replaceAll("\r\n", "\n");
  if (createHash("sha256").update(bundle).digest("hex") !== ontologyPin.sha256)
    throw new Error("cracktro: unexpected MSAGL pin for ontology");
}
