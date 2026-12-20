import { lookup } from "node:dns";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";

const reserved = new BlockList();
for (const cidr of [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16",
  "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "192.168.0.0/16",
  "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/3",
]) {
  const [address, prefix] = cidr.split("/");
  reserved.addSubnet(address, Number(prefix));
}

export function publicURL(input) {
  if (!URL.canParse(input)) throw new Error("expected an absolute public HTTPS URL");
  const url = new URL(input);
  const host = url.hostname.replace(/\.$/, "");
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      !host.includes(".") || host.startsWith("[") || isIP(host) ||
      /\.(?:local|localhost|internal|home|lan|onion|corp)$/i.test(host) ||
      /(?:github_pat_|gh[pousr]_)\w{12,}/i.test(url.pathname)) {
    throw new Error("use a public HTTPS hostname without credentials, ports, query or fragment");
  }
  return url;
}

// Resolve once, at socket creation. A second lookup after checking the address
// would allow rebinding. Fail closed on IPv6-only sites.
export function publicLookup(host, options, callback) {
  lookup(host, { family: 4 }, (error, ip) => {
    if (error || reserved.check(ip)) return callback(new Error("no public IPv4 address"));
    callback(null, ip, 4);
  });
}

export async function request(input, accept, hops = 4) {
  const url = publicURL(input);
  const response = await new Promise((resolve, reject) => {
    get(url, {
      agent: false, family: 4, lookup: publicLookup, signal: AbortSignal.timeout(10000),
      headers: { Accept: accept, "User-Agent": "Cracktro-Bibliography/1.0" },
    }, resolve).once("error", () => reject(new Error("public metadata request failed or timed out")));
  });
  const { statusCode, headers } = response;
  if (statusCode !== 200) {
    response.destroy();
    if (hops && headers.location && [301, 302, 303, 307, 308].includes(statusCode) && URL.canParse(headers.location, url)) {
      return request(new URL(headers.location, url), accept, hops - 1);
    }
    throw Object.assign(new Error(`metadata request returned HTTP ${statusCode}`), { statusCode });
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new Error("metadata response exceeds 1 MiB");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
