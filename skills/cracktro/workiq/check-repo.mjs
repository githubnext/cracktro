import { execFileSync } from "node:child_process";
import { isMain } from "../is-main.mjs";

// Require a host-qualified repository URL, not a local path or a GH_REPO-style slug.
const repositoryUrl = /^(?:https:\/\/|ssh:\/\/git@)[\w.-]+(?::\d+)?\/[\w.-]+\/[\w.-]+\/?$|^git@[\w.-]+:[\w.-]+\/[\w.-]+$/;

export function assertWorkIqRepository(
  run = (cmd, args, env) => execFileSync(cmd, args, {
    encoding: "utf8", env, stdio: ["ignore", "pipe", "ignore"], timeout: 15000,
  }),
  env = process.env,
) {
  const checkoutEnv = Object.fromEntries(Object.entries(env).filter(([key]) =>
    key !== "GH_REPO" && !key.startsWith("GIT_")));
  checkoutEnv.GH_PROMPT_DISABLED = "1";

  let visibilities;
  try {
    const git = (...args) => run("git", args, checkoutEnv).trim();
    if (git("rev-parse", "--is-inside-work-tree") !== "true") throw new Error("not a worktree");
    const fetchUrls = git("remote", "get-url", "--all", "origin").split(/\r?\n/);
    const pushUrls = git("remote", "get-url", "--push", "--all", "origin").split(/\r?\n/);
    const urls = [...new Set([...fetchUrls, ...pushUrls])];
    if (urls.some(url => !repositoryUrl.test(url))) throw new Error("unrecognized origin");
    visibilities = urls.map(url => run(
      "gh", ["repo", "view", "--json", "visibility", "--jq", ".visibility", "--", url], checkoutEnv,
    ).trim().toLowerCase());
  } catch {
    visibilities = [];
  }
  if (visibilities.length && visibilities.every(value => value === "private" || value === "internal")) return;
  const reason = visibilities.includes("public") ? "an origin destination is public" : "origin visibility could not be confirmed";
  throw new Error(`Refusing Work IQ research: ${reason}. Run from the consuming deck's private or internal GitHub checkout with gh signed in.`);
}

if (isMain(import.meta.url)) {
  try {
    assertWorkIqRepository();
    console.log("Work IQ repository check passed (private/internal origin).");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
