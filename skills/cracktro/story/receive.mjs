#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Story-rank receiver: a loopback HTTP endpoint the deck page POSTs to, so extracts and slide captures land on disk
// instead of passing through the agent's context.
//   node receive.mjs --dir "$TMPDIR/rank" [--port 4330]
// POST /<name> writes <dir>/<name>: a `data:<mime>;base64,` body is decoded (rank-extract.js `capture` JPEGs),
// anything else is written as text (`JSON.stringify(CracktroRank.result())` to /extract.json).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SAFE = /^[\w.-]+$/;
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);
export const MAX_BODY = 64 * 1024 * 1024;

/** @param {string | undefined} host a Host header value @returns {boolean} true for a loopback host name (any port) */
function loopbackHost(host) {
  return typeof host === "string" && LOOPBACK.has(host.replace(/:\d+$/, "").toLowerCase());
}

/**
 * Gate a request so only the local deck page can write: the Host must be loopback (defeats DNS rebinding) and any
 * Origin must be a loopback http(s) origin (defeats other web pages POSTing here; `null` origins are refused too).
 * @param {{ host?: string, origin?: string }} headers @returns {boolean}
 */
export function allowedRequest({ host, origin }) {
  if (!loopbackHost(host)) return false;
  if (origin === undefined) return true;
  try {
    const u = new URL(origin);
    return (u.protocol === "http:" || u.protocol === "https:") && loopbackHost(u.host);
  } catch {
    return false;
  }
}

/** @param {string} url @returns {string | null} a plain file name, or null for anything that could escape the dir */
export function fileName(url) {
  let name;
  try {
    name = decodeURIComponent(new URL(url, "http://x").pathname.slice(1));
  } catch {
    return null;
  }
  return SAFE.test(name) && name !== "." && name !== ".." ? name : null;
}

/** @param {string} body @returns {Buffer | string} */
export function decode(body) {
  const m = /^data:[\w.+/-]+;base64,(.*)$/s.exec(body);
  return m ? Buffer.from(m[1], "base64") : body;
}

export function serve(dir, port = 4330, { log = console.log } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  return http
    .createServer((req, res) => {
      if (!allowedRequest({ host: req.headers.host, origin: req.headers.origin })) {
        res.statusCode = 403;
        return res.end("forbidden origin");
      }
      if (req.headers.origin) res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "*");
      if (req.method !== "POST") return res.end("ok");
      const name = fileName(req.url || "");
      if (!name) {
        res.statusCode = 400;
        return res.end("bad file name");
      }
      const parts = [];
      let size = 0;
      req.on("data", c => {
        size += c.length;
        if (size > MAX_BODY) {
          res.statusCode = 413;
          res.end("too large");
          req.destroy();
          return;
        }
        parts.push(c);
      });
      req.on("end", () => {
        if (size > MAX_BODY) return;
        fs.writeFileSync(path.join(dir, name), decode(Buffer.concat(parts).toString("utf8")));
        log(`saved ${name}`);
        res.end(`saved ${name}`);
      });
    })
    .listen(port, "127.0.0.1");
}

if (isMain(import.meta.url)) {
  const arg = k => {
    const i = process.argv.indexOf(k);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const dir = arg("--dir");
  if (!dir) {
    console.error("usage: node receive.mjs --dir <folder> [--port 4330]");
    process.exit(2);
  }
  serve(path.resolve(dir), Number(arg("--port") || 4330));
  console.log(`receiving into ${path.resolve(dir)}`);
}
