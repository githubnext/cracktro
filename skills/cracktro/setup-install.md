# Setup: install the skill

Install a reviewed immutable [release](https://github.com/githubnext/cracktro/releases); for a reinstall,
use the layout's `release`. Keep `.agents/skills/cracktro/` gitignored. On any install failure, stop and
report it; never substitute a branch, a SHA or an unverified source.

## Install

Prefer the [release tarball](#fast-install-from-a-release-tarball) (no `gh` API calls). If its tool
check fails, use `gh`:

```bash
gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
```

- Always append `</dev/null` in agent shells; `gh skill install` can otherwise hang on stdin even with
  an explicit path and `--force`.
- On demand instead: commit the `cracktro-setup` skill; it installs `release` from `.github/cracktro.md`
  when missing. Pick a release that contains `cracktro-setup`:

  ```bash
  gh skill install githubnext/cracktro skills/cracktro-setup@vX.Y.Z --agent universal --force </dev/null
  ```

- Brand Grid research:

  ```bash
  gh skill install github/gh-aw brand-guidelines-research --agent universal --allow-hidden-dirs --pin main </dev/null
  ```

### When SAML blocks GitHub CLI

If `gh api` or `gh skill install` returns HTTP 403 because an enterprise SAML token cannot read the
public repository, do not retry with that token. If your organization permits anonymous access:

```sh
curl --disable -fsSL --max-time 30 https://api.github.com/repos/githubnext/cracktro/releases/latest
```

- For an existing pin, query `https://api.github.com/repos/githubnext/cracktro/releases/tags/<tag>`;
  for a reinstall keep that pin, never switch to latest.
- Require `"immutable": true`, then pass the exact `tag_name` to the
  [release tarball script](#fast-install-from-a-release-tarball).
- Send no authorization header or token. If anonymous access is denied, the release cannot be verified
  or the install fails, stop and report; do not switch tags.

### Fast install from a release tarball

Run from the consuming repository root in a POSIX shell, replacing `vX.Y.Z`. The script:

- exits 127 if `git`, `curl`, `tar` or `awk` is missing (then use `gh skill install` if it has access);
- resolves the tag with `git ls-remote` outside the repository, ignoring inherited Git config;
- downloads and checks `archive/<sha>.tar.gz`, retrying each network step up to three times;
- unpacks only `skills/cracktro`, stages it and swaps it in after a complete copy;
- stamps `github-repo`, `github-ref`, `github-path` and `github-tree-sha` metadata like `gh skill install`,
  so `scaffold.mjs --version` reports the tag.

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
