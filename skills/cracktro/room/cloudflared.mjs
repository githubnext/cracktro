import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import createDebug from "../debug.mjs";

const log = createDebug("cracktro:serve");

/** Start a Quick Tunnel for the bound participant listener, never the preview. */
export function cloudflaredTunnel(server) {
  const { address, port } = server.address();
  const host = address === "0.0.0.0" ? "127.0.0.1" : address === "::" ? "::1" : address;
  if (host !== "::1" && !host.startsWith("127.")) {
    throw new Error("--cloudflared-tunnel needs a loopback connection; omit --room-host or use a loopback address");
  }
  const target = `http://${host === "::1" ? "[::1]" : host}:${port}`;
  return new Promise((resolve, reject) => {
    const child = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", target], {
      stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
    });
    let ready = false, stopping = false;
    const stop = () => {
      if (stopping) return;
      stopping = true;
      child.kill();
      setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      }, 3000).unref();
    };
    server.once("close", stop);
    process.once("exit", stop);
    const timer = setTimeout(() => {
      reject(new Error("cloudflared did not report a Quick Tunnel URL within 30 seconds; rerun with DEBUG=cracktro:serve for details"));
      stop();
    }, 30_000);
    child.once("error", error => {
      reject(error.code === "ENOENT" ? new Error("--cloudflared-tunnel requires cloudflared on PATH") : error);
    });
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      process.off("exit", stop);
      server.off("close", stop);
      if (stopping || !server.listening) return;
      const failure = new Error(`cloudflared exited unexpectedly (${signal || `code ${code}`}); rerun with DEBUG=cracktro:serve for details`);
      if (ready) server.emit("error", failure);
      else reject(failure);
    });
    for (const input of [child.stdout, child.stderr]) {
      createInterface({ input }).on("line", line => {
        log("cloudflared: %s", line);
        if (ready || stopping) return;
        const url = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com(?=\/?(?:\s|\||$))/i)?.[0];
        if (!url) return;
        ready = true;
        clearTimeout(timer);
        resolve(url);
      });
    }
  });
}
