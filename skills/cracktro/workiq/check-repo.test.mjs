import assert from "node:assert/strict";
import { test } from "node:test";
import { assertWorkIqRepository } from "./check-repo.mjs";

const origin = "git@github.com:example/deck.git";
const mirror = "https://github.com/example/mirror.git";

function check({ fetch = origin, push = fetch, visibility = {}, worktree = "true", env = {} } = {}) {
  return assertWorkIqRepository((cmd, args, actualEnv) => {
    assert.equal(actualEnv.GH_REPO, undefined);
    assert.equal(actualEnv.GIT_DIR, undefined);
    if (cmd === "git") {
      if (args[0] === "rev-parse") return worktree;
      if (args.includes("--push")) return push;
      return fetch;
    }
    assert.equal(cmd, "gh");
    assert.deepEqual(args.slice(0, -1), ["repo", "view", "--json", "visibility", "--jq", ".visibility", "--"]);
    const value = visibility[args.at(-1)];
    if (value === undefined) throw new Error("repository lookup failed");
    return value;
  }, env);
}

test("accepts explicit private or internal origin destinations and ignores repository overrides", () => {
  assert.doesNotThrow(() => check({
    push: `${origin}\n${mirror}`,
    visibility: { [origin]: "PRIVATE\n", [mirror]: "INTERNAL\n" },
    env: { GH_REPO: "example/unrelated", GIT_DIR: "/some/other/repo" },
  }));
});

test("refuses public fetch or push destinations even when the other is private", () => {
  for (const [fetch, push] of [[`${origin}\n${mirror}`, origin], [origin, `${origin}\n${mirror}`]]) {
    assert.throws(() => check({
      fetch, push, visibility: { [origin]: "PRIVATE", [mirror]: "PUBLIC" },
    }), /origin destination is public/);
  }
});

test("fails closed if the checkout, an origin URL, or its visibility cannot be verified", () => {
  for (const input of [
    { worktree: "false", visibility: { [origin]: "PRIVATE" } },
    {},
    { visibility: { [origin]: "unknown" } },
    { visibility: { [origin]: "" } },
    { fetch: "", push: origin, visibility: { [origin]: "PRIVATE" } },
    { fetch: "example/deck", visibility: { "example/deck": "PRIVATE" } },
    { push: mirror, visibility: { [origin]: "PRIVATE" } },
  ]) {
    assert.throws(() => check(input), /origin visibility could not be confirmed/);
  }
});
