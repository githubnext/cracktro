---
keywords: skill installation, gh skill install, release pin, model discovery, Rig bootstrap, readiness probe, Copilot SDK, npm, TypeScript, env.sh
---

# Setup: install the skill

For coordinated generation, [install Rig first](#rig-for-child-sessions), even
when Cracktro is already installed. Preview, builds and individual producers skip Rig.

For an explicitly requested **local source preview** in this checkout, use
the reviewed `skills/cracktro` directly, not a second Cracktro download.
For a private talk outside the source tree, use a fresh host-approved session
folder writable by the producers, not an OS temp directory. Write the layout
first, then run `scaffold.mjs --minimal` (no tutorial). Keep
it unpublished and label the runtime unversioned. Leave its empty page URL
alone: consumer CI binds a preview URL in memory only. This does not replace an
installed consumer's release pin or authorize publishing from source.

Pin reviewed immutable [release](https://github.com/githubnext/cracktro/releases).
Reinstall: keep layout `release`. Gitignore `.agents/skills/cracktro/`.
Failure: stop, report. No branches, SHAs or unverified sources.

## Install

Prefer [release tarball](#fast-install-from-a-release-tarball). Missing tools? Use `gh`:

```bash
gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
```

- In agent shells, append `</dev/null` even with `--force` to prevent stdin hangs.
- On demand instead: commit the `cracktro-setup` skill; it installs `release` from `.github/cracktro.md`
  when missing. Pick a release that contains `cracktro-setup`:

  ```bash
  gh skill install githubnext/cracktro skills/cracktro-setup@vX.Y.Z --agent universal --force </dev/null
  ```

- Brand Grid research:

  ```bash
  gh skill install github/gh-aw brand-guidelines-research --agent universal --allow-hidden-dirs --pin main </dev/null
  ```

### Rig for child sessions

Before discovery, research, pitches or child dispatch, check the coordinator's
current host root, including fresh worktrees and isolated fixtures. Rig is
gitignored, so absence is expected. Ignore `/.agents/skills/rig/` in the host
`.gitignore`. If permitted, install on demand before considering host fallback:

```bash
if [ ! -f .agents/skills/rig/SKILL.md ]; then
  gh skill install githubnext/rig rig --agent universal --pin v0.1.13 >/dev/null </dev/null
fi
```

[Rig v0.1.13](https://github.com/githubnext/rig/releases/tag/v0.1.13) omits
samples from the install to reduce download time. Reuse a working installation;
don't upgrade it mid-run. Wait for `gh` to **exit 0** before npm or probes.
Keep stderr for diagnostics. Don't poll for files or start a second install.

**Assume the Copilot SDK is not installed.** `gh skill install` copies files
only. Once per new install or upgrade, the operator provisions Rig's declared
SDK, Node types and TypeScript together with Node 24+ and npm. Skip this if
the quickstart already did it. Don't change host dependencies or install
packages from a Rig prompt.

```bash
(
  cd .agents/skills/rig || exit 1
  npm install --workspaces=false --ignore-scripts --no-save --no-package-lock --no-audit --no-fund typescript@5.9.3
)
```

Read the installed `SKILL.md` and `dynamic-workflows.md`. From the host root,
set `SKILL_DIR` to the reviewed Cracktro source or installation, then run the
single supported bootstrap once:

```sh
SKILL_DIR=.agents/skills/cracktro
node "$SKILL_DIR/rig/setup.mjs" --bootstrap --json
```

It composes the steps below: pin and dependency checks, fresh private scratch,
guard and typecheck, one model discovery and one guarded probe. It prints
`status`, `rigVersion`, `work`, `guard`, `modelDiscovery`, `probe`, `attempts`
and `blockedRoles`; set `RIG_WORK` to `work`. `ready` is the only success.
`probeRoute` reports the configured model and `targetEffort`, not observed SDK effort.
Blockers: `missing-install`, `incompatible-rig`, `missing-dependencies`,
`guard-failed`, `typecheck-failed`, `models-unavailable`, `inference-failed`,
`probe-mismatch`. It never installs packages or bypasses the guard. Rerunning
with `--work "$RIG_WORK"` reuses a ready bootstrap of the same skill programs
and Rig without inference (`reused: true`); a changed skill or Rig reports
`stale-bootstrap`, and unbootstrapped scratch reports `probe-before-setup`.
Never reuse another trial's scratch. Without `--bootstrap`, the helper only
prepares scratch and prints its path:

```sh
RIG_WORK=$(node "$SKILL_DIR/rig/setup.mjs") && printf '%s\n' "$RIG_WORK"
```

The helper checks SDK and Rig imports, creates private ESM scratch with the
examples, [guide router](rig/README.md#guide-router) and source guides,
`readonly.mjs`, model routing, Node types and `tsconfig.json`, then lints and typechecks
all examples offline. Reuse the printed directory for the session; don't
regenerate it per phase. Missing dependency → stop and request provisioning.

Discover models once in fresh scratch before
the synthetic probe. The SDK can spawn local stdio without
`copilot` on PATH; don't reject it based on PATH alone. With `COPILOT_SDK_URI`
omit `--server`; hosted workflows follow Rig's `runtime.md`.

```sh
cd "$RIG_WORK" && node rig/models.mjs &&
printf '%s\n' probe | node --import ./readonly.mjs node_modules/rig/run.ts rig/ready.ts --server
```

`models.mjs` calls the Copilot SDK's `listModels()` without inference. It
writes [role selections](rig/README.md#model-discovery) to private `env.sh`
without overwriting an existing file. Reuse it in fresh shells; the examples
read it automatically. Record `BLOCKED` roles and delegate those tasks through
the host. Discovery failure is not permission to guess a model or change hosts.

Require `{"ready":["A","B"]}`. Keep `--import ./readonly.mjs` on every
Copilot inference launch, including retries. Never retry without the guard.
Record the absolute `RIG_WORK` path and
guarded launch settings in private coordinator notes. The probe has no tools;
authoring and review can list guide keywords, read curated sections or grep the instruction snapshot.
Restore the settings in
fresh shells. **Keep scratch through final handoff**, not just synthesis:
[production, editorial review and repairs](child-sessions-coordinate.md#rig-production-handoff)
reuse it. Only after the last check and handoff, preserve required results
outside scratch, then remove only this run's scratch directory.

Record the probe result or specific blocker (permission, install, SDK, transport
or model) before dispatch. If blocked, report the gap and use the
[same dispatch rules](child-sessions-coordinate.md#rig-batch-planning) manually.
Never vendor Rig or require it for preview, builds or individual producers.

### When SAML blocks GitHub CLI

SAML 403 from `gh api` or `gh skill install`: never retry blocked token.
Anonymous access permitted? Query public release:

```sh
curl --disable -fsSL --max-time 30 https://api.github.com/repos/githubnext/cracktro/releases/latest
```

- Existing pin: query `https://api.github.com/repos/githubnext/cracktro/releases/tags/<tag>`, never latest.
- Require `"immutable": true`. Pass exact `tag_name` to [tarball script](#fast-install-from-a-release-tarball).
- No auth header or token. Access denied, unverified release or install failure: stop and report.
  Never switch tags.

### Fast install from a release tarball

Host root, POSIX shell. Replace `vX.Y.Z`.

- Exit 127: missing `git`, `curl`, `tar` or `awk`. Use `gh skill install` only with access.
- Script resolves tag outside repo (`git ls-remote`, clean config), verifies `archive/<sha>.tar.gz`
  and retries network steps up to three times.
- Swap only complete `skills/cracktro` copy. Metadata: `github-repo`, `github-ref`,
  `github-path`, `github-tree-sha`. Confirm tag: `scaffold.mjs --version`.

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
node .agents/skills/cracktro/scaffold.mjs --version
```

Confirm `--version` prints the expected tag before continuing.

### Install with GitHub Actions

Use the repository as an action (e.g. in `copilot-setup-steps.yml`), after `actions/checkout` so a
project-scope install lands in the repository. The action ref selects the release; pin a reviewed tag or
its commit SHA. It installs with `gh skill install --from-local` (no API access or token) and records
`github-repo`/`github-ref`. A SHA or branch ref installs an unversioned skill.

```yaml
steps:
  - uses: actions/checkout@v5
  - id: cracktro
    uses: githubnext/cracktro@vX.Y.Z
    # with:
    #   skill: cracktro        # or cracktro-setup
    #   agent: universal       # any gh skill install --agent value
    #   scope: project         # or user
    #   dir: ""                # custom directory; overrides agent and scope
  - run: node "${{ steps.cracktro.outputs.path }}/scaffold.mjs" --version
```

Output `path` is the installed skill directory.

### Install with Git

Alternative to the tarball; for SAML errors prefer the [anonymous `curl` fallback](#when-saml-blocks-github-cli).
The temporary checkout ignores inherited Git config (including URL-scoped credential headers) and
disables prompts; `gh` then installs from it, not from the API.

```sh
(
  set -eu
  release=vX.Y.Z
  checkout=$(mktemp -d)
  trap 'rm -rf -- "$checkout"' EXIT
  (
    unset GIT_CONFIG_PARAMETERS GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
    export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_COUNT=0
    export GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=
    git -C "$checkout" init --quiet --template=
    git -C "$checkout" fetch --quiet --depth=1 \
      https://github.com/githubnext/cracktro.git "refs/tags/$release"
    git -C "$checkout" checkout --quiet --detach FETCH_HEAD
  )
  gh skill install "$checkout" cracktro --from-local --agent universal --force </dev/null
)
```

The local installer does not record the release. Add these to the installed `SKILL.md` front-matter
`metadata:` mapping so `scaffold.mjs --version` reports the tag and scaffold stamps it into the deck:

```yaml
metadata:
    github-repo: githubnext/cracktro
    github-ref: refs/tags/vX.Y.Z
```

Check `--version`, and repeat this procedure for future Git installs instead of updating from the temporary path.
