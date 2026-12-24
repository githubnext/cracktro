---
name: cracktro-setup
description: Install and load the Cracktro skill before any Cracktro deck work.
---

# Cracktro setup

For creation, remakes and multi-slide updates, the coordinator installs Rig first
in the host checkout if permitted. Ignore `/.agents/skills/rig/` in Git.
Skip this for preview, builds and individual producers.

```sh
if [ ! -f .agents/skills/rig/SKILL.md ]; then
  gh skill install githubnext/rig rig --agent universal --pin v0.1.13 >/dev/null </dev/null
fi
```

Wait for `gh` to finish before touching the install. After loading Cracktro,
follow `setup-install.md` §Rig for child sessions for one SDK + TypeScript
install and `rig/setup.mjs` preflight before research or dispatch.
Record any install failure instead of retrying it.

For all Cracktro deck tasks:

1. Check the repository root for `cracktro.workspace.json` first. If present, use its
   `release` for every presentation and follow `workspaces.md` after installation.
   Otherwise read `release` from `.github/cracktro.md` front matter. Missing: stop; ask the user.
2. Unless `.agents/skills/cracktro/SKILL.md` has `metadata.github-ref: refs/tags/$release`, install it.
   Fast path first: from the repository root, run this POSIX script with `release` set. It checks for
   `git`, `curl`, `tar` and `awk`, resolves the tag to its commit SHA, then uses anonymous `curl`
   to download that commit's tarball, retrying network steps. Use this path without a token if
   enterprise SAML blocks `gh` and your organization permits anonymous access:

   ```sh
   (
     set -eu
     release=vX.Y.Z
     for tool in git curl tar awk; do
       command -v "$tool" >/dev/null || { echo "cracktro: missing $tool" >&2; exit 127; }
     done
     repo=https://github.com/githubnext/cracktro
     retry() {
       n=1
       until "$@"; do
         [ "$n" -lt 4 ] || { echo "cracktro: $1 failed after $n attempts" >&2; return 1; }
         echo "cracktro: $1 failed; retry $n/3" >&2
         sleep "$n"
         n=$((n + 1))
       done
     }
     tmp=$(mktemp -d)
     trap 'rm -rf -- "$tmp"' EXIT
     gitx() (
       unset GIT_CONFIG_PARAMETERS
       GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_COUNT=0 GIT_TERMINAL_PROMPT=0 GIT_ASKPASS= git "$@"
     )
     refs() (
       unset GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
       cd "$tmp" && gitx ls-remote "$repo.git" "refs/tags/$release" "refs/tags/$release^{}" > "$tmp/refs"
     )
     retry refs
     sha=$(sort -k2 "$tmp/refs" | tail -n1 | cut -f1)
     case "$sha" in *[!0-9a-f]* | "") echo "cracktro: no tag $release" >&2; exit 1 ;; esac
     [ ${#sha} -eq 40 ] || { echo "cracktro: bad SHA for $release" >&2; exit 1; }
     download() {
       curl --disable -fsSL --connect-timeout 20 --max-time 300 -o "$tmp/release.tar.gz" "$repo/archive/$sha.tar.gz" &&
         tar -tzf "$tmp/release.tar.gz" "cracktro-$sha/skills/cracktro/SKILL.md" >/dev/null
     }
     retry download
     mkdir "$tmp/src"
     tar -xzf "$tmp/release.tar.gz" -C "$tmp/src" --strip-components=1 "cracktro-$sha/skills/cracktro"
     export GIT_DIR="$tmp/git" GIT_WORK_TREE="$tmp/src"
     gitx init -q && gitx add -A skills/cracktro
     tree=$(gitx write-tree --prefix=skills/cracktro/)
     unset GIT_DIR GIT_WORK_TREE
     case "$tree" in *[!0-9a-f]* | "") echo "cracktro: cannot hash skills/cracktro" >&2; exit 1 ;; esac
     awk -v ref="refs/tags/$release" -v tree="$tree" '
       function stamp() {
         print "    github-repo: githubnext/cracktro"; print "    github-ref: " ref
         print "    github-path: skills/cracktro"; print "    github-tree-sha: " tree
       }
       NR > 1 && !done && /^metadata:[[:space:]]*$/ { print; stamp(); meta = 1; next }
       NR > 1 && !done && /^---[[:space:]]*$/ { if (!meta) { print "metadata:"; stamp() } done = 1 }
       { print }
     ' "$tmp/src/skills/cracktro/SKILL.md" > "$tmp/SKILL.md"
     grep -qx "    github-ref: refs/tags/$release" "$tmp/SKILL.md" || { echo "cracktro: cannot stamp SKILL.md" >&2; exit 1; }
     mv "$tmp/SKILL.md" "$tmp/src/skills/cracktro/SKILL.md"
     mkdir -p .agents/skills
     stage=.agents/skills/.cracktro-install.$$
     rm -rf "$stage"
     trap 'rm -rf -- "$tmp" "$stage"' EXIT
     cp -R "$tmp/src/skills/cracktro" "$stage"
     rm -rf .agents/skills/cracktro
     mv "$stage" .agents/skills/cracktro
   )
   ```

   Only if it exits 127 (a tool is missing) and `gh` can access the repository, run instead:

   ```sh
   gh skill install githubnext/cracktro "skills/cracktro@$release" --agent universal --force </dev/null
   ```

3. Install fails otherwise: stop; report. Never substitute a branch or another source.
4. Read `.agents/skills/cracktro/SKILL.md`, then `.github/cracktro.md`. Follow both now,
   then continue with the user's original request that triggered this setup. Installation
   is preflight, not task completion: interpret that request using the newly loaded skill
   and carry it out instead of stopping after installation.
