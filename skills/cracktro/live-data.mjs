import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const LIVE_PREFIX = "/.cracktro/live/";
const QUERY_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const run = promisify(execFile);
const TIMEOUT = 5000;
const MAX_BYTES = 64 * 1024;
const UNAVAILABLE = { status: 503, body: JSON.stringify({ error: "Live query unavailable" }) };

export function miningScript(script, { args = [], cwd, timeout = 30_000 } = {}) {
  const file = fileURLToPath(script);
  if (!file.endsWith(".mjs") || !Array.isArray(args) || args.some(arg => typeof arg !== "string")) {
    throw new Error("Live mining requires a local .mjs file URL and fixed string arguments");
  }
  const argv = [file, ...args];
  return {
    timeout,
    query: async ({ signal }) => {
      const { stdout } = await run(process.execPath, argv, {
        cwd, signal, timeout, maxBuffer: MAX_BYTES, encoding: "utf8", windowsHide: true,
        env: { ...process.env, GH_PROMPT_DISABLED: "1", NO_COLOR: "1" },
      });
      return JSON.parse(stdout);
    },
  };
}

export function liveRepoQueries(repo) {
  if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(repo) || [".", ".."].includes(repo.split("/")[1])) {
    throw new Error("--live-repo must be a GitHub owner/name");
  }
  return {
    "repo-stars": async ({ signal }) => {
      const { stdout } = await run("gh", [
        "api", "--hostname", "github.com", "--method", "GET", `repos/${repo}`,
        "--jq", "{repo: .full_name, count: .stargazers_count, visibility}",
      ], {
        signal, timeout: TIMEOUT, maxBuffer: MAX_BYTES, encoding: "utf8", windowsHide: true,
        env: { ...process.env, GH_PROMPT_DISABLED: "1", NO_COLOR: "1" },
      });
      const { repo: name, count, visibility } = JSON.parse(stdout);
      if (visibility !== "public" || typeof name !== "string" || !Number.isSafeInteger(count) || count < 0) {
        throw new Error("Expected a public repository and a star count");
      }
      return { repo: name, count };
    },
  };
}

export function createLiveData(queries, warn) {
  const entries = new Map(Object.entries(queries).map(([id, entry]) => {
    const { query, timeout = TIMEOUT } = typeof entry === "function" ? { query: entry } : entry ?? {};
    if (!QUERY_ID.test(id) || typeof query !== "function" || !Number.isInteger(timeout) || timeout < 1 || timeout > 120_000) {
      throw new Error(`Invalid live query registration: ${id}`);
    }
    return [id, { query, timeout, pending: null, cached: null, expires: 0 }];
  }));
  if (!entries.size) return null;

  return async id => {
    const entry = entries.get(id);
    if (!entry) return null;
    if (entry.pending) return entry.pending;
    if (Date.now() < entry.expires) return entry.cached;

    entry.pending = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error("Live query timed out")), entry.timeout);
      const aborted = new Promise((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true });
      });
      try {
        const data = await Promise.race([
          Promise.resolve().then(() => entry.query({ signal: controller.signal })),
          aborted,
        ]);
        if (!data || typeof data !== "object") throw new Error("Expected JSON data");
        const json = JSON.stringify(data);
        if (!json || !(json.startsWith("{") || json.startsWith("["))) throw new Error("Expected a JSON object or array");
        const body = `{"asOf":${JSON.stringify(new Date().toISOString())},"data":${json}}`;
        if (Buffer.byteLength(body) > MAX_BYTES) throw new Error("Live query response is too large");
        entry.cached = { status: 200, body };
        entry.expires = Date.now() + 60_000;
      } catch {
        // Query errors can contain private payloads or credentials.
        warn(`Live query "${id}" failed; the deck will keep its bundled content.`);
        entry.cached = UNAVAILABLE;
        entry.expires = Date.now() + 15_000;
      } finally {
        clearTimeout(timer);
        entry.pending = null;
      }
      return entry.cached;
    })();
    return entry.pending;
  };
}
