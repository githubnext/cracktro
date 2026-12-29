---
keywords: GitHub Pages, Pages publishing, static hosting, deployment workflow, canonical URL, standalone deck, site root, root 404, GitHub Actions
---

# Setup: wire GitHub Pages publishing

`cracktro.workspace.json` present? Use the [single workspace publisher](workspaces.md#publish)
instead of these standalone examples. Never add a job per presentation.

Confirm layout. Refresh engine, captions, metadata from committed sources.
CI: no AI, live data, voice generation or commits.

## 6. Wire Pages publishing

- For a previously local-only deck, change layout `url` to the deployed canonical
  URL and run `scaffold.mjs` after `--validate-sources`; the regular scaffold run
  updates the talk page's JSON-LD URL. Validation alone does not refresh it.
- Pin the layout `release` (replacing example `vX.Y.Z`) with
  [`gh skill install`](https://cli.github.com/manual/gh_skill_install). Use immutable release tags,
  not `--pin`, branches or commit SHAs.
- Require `--validate-sources`. On `v0.1.0`, upgrade skill and layout `release` first.
- Never silently replace local changes. Required changes: ship reviewed release, pin it.
- Runner: `gh skill install`, public repo access, read-only `GITHUB_TOKEN` via `GH_TOKEN`.
  `--force` replaces local install. Check artifact action compatibility on GitHub Enterprise Server.
- Workflow edits: run at host root. Fix findings. Report missing tools as not run:

  ```bash
  actionlint
  zizmor --offline --strict-collection .
  poutine --disable-version-check --quiet --fail-on-violation analyze_local .
  ```

### GitHub repository link

The deck's upper-right GitHub logo opens the hosting repository in a new tab.
On `OWNER.github.io/REPO/`, Cracktro uses the first path segment even for a
deck in a subdirectory. At the root of `OWNER.github.io`, it links to
`OWNER/OWNER.github.io`.

For a custom Pages domain or a deck in a subdirectory of the user or
organization's `OWNER.github.io` site, set the hosting repository explicitly
in the deck's `<head>`. Keep the absolute canonical URL on the deployed origin
so the link does not appear on local previews.

```html
<link rel="canonical" href="https://talks.example.com/demo/">
<meta name="cracktro-pages-repo" content="OWNER/REPO">
```

### Optional PDF for viewers without JavaScript

For a static copy, [generate `slides.pdf`](pdf.md#viewing-without-javascript) in the
runner's deck directory **before** `scaffold.mjs --stage` or the host build.
Staging only copies and links it. After deployment, disable JavaScript and verify
**View slides (PDF)** opens the current deck.

### Existing publisher: extend it

Reuse the workflow, including `gh-pages` branch publishers. Add `prepare-cracktro` from below:
`ubuntu-slim`, `contents: read`, checkout credentials disabled, no publisher credentials or OIDC.
Replace its final `upload-pages-artifact` step with a **regular intermediate artifact** `cracktro-static`;
a second `github-pages` artifact makes `deploy-pages` fail. It must not depend on upload/deploy. Keep
existing host build and publisher runners.

```yaml
# Final prepare-cracktro step for an existing publisher.
- uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
  with:
    name: cracktro-static
    path: _cracktro-site
    if-no-files-found: error
```

Update the upload/publish job, not just `deploy-pages`:

1. Append `prepare-cracktro` to `needs`; preserve dependencies and conditions.
2. After host build and output cleanup, **before** Pages upload or branch publishing, download
   `cracktro-static` to the actual site output root. It contains `cracktro/`, yielding
   `<site-output>/cracktro/index.html`, not `<site-output>/cracktro/cracktro/`. Adapt staging and
   destination to the deck path relative to `serve`. Download overlays without removing stale files:
   clean the output deck first, without deleting host-owned files. Preserve `CNAME`, artifact name and
   deployment config.
3. Keep the Pages upload path or branch action's `publish_dir`/`folder` at the **combined** site root.
   A build job that uploads can depend on preparation; never add a reverse dependency or cycle.
4. Extend push filters for layout, deck, slides, workflow and other build inputs. Preserve host filters and
   triggers; adjust `paths-ignore` or job `if` gates that skip deck-only changes. Never mix `paths` with
   `paths-ignore` for one event, add `pull_request_target`, or deploy untrusted PR artifacts.

```yaml
# Insert after the site build, immediately before the existing upload/publish step.
- name: Merge prepared cracktro
  uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
  with:
    name: cracktro-static
    path: website/output # Existing publisher's site output root, not its source folder.
```

- A reusable workflow hides the upload: use its documented artifact/build hook or update the owning local
  workflow. If inaccessible, report the blocker; never silently add another publisher.
- `upload-artifact` and `upload-pages-artifact` exclude hidden files. Preserve required `.nojekyll`,
  `.well-known/`, etc. at every upload, including the host's. Enable `include-hidden-files: true` only after
  checking the whole upload for secrets/private files. Check branch publishers separately.
- Artifact upload follows symlinks; the example rejects links in deck sources. Copy assets as regular files.

### No publisher: create a workflow

Only if no Pages publisher exists, create `.github/workflows/cracktro-pages.yml`.

- Example values: `serve: website/static`, `deck: website/static/cracktro`, `slides: website/static/cracktro/slides.md`,
  skill `.agents/skills/cracktro`, branch `main`. **Replace the pin, paths and branch** from discovery.
- Install the pinned skill once. If installation fails or is incomplete, fail the job
  and diagnose the install from its logs rather than adding a retry loop or sleep.
- Standalone `deck: cracktro` uses `serve: .` and stages only at `_cracktro-site/cracktro`, so
  `https://<owner>.github.io/<repo>/` returns 404. For a single-deck repository that should serve the
  deck at `/`, use [Deck at the site root](#deck-at-the-site-root); this replaces the Pages site root.
- The deck must be inside `serve` (or equal for a site-root deck). Never publish the repository root or the
  installed skill. Preserve any non-Pages host site.
- `--validate-sources` requires source `index.html`, `deck.js` and slides (otherwise scaffold could publish
  the tutorial) and rejects source symlinks. Existing publishers run it before scaffold too. `slides` may be
  outside the deck. The staging path must not already exist.
- `ubuntu-slim` is a container runner with a 15-minute job limit; keep heavy host builds on existing runners.
- Pages served from a branch without a workflow: never replace it with a deck-only artifact or silently
  change its source; integrate existing content or get approval for a full-site-preserving migration.

```yaml
name: Publish cracktro to Pages

on:
  push:
    branches: [main] # Actual default branch.
    paths:
      - '.github/cracktro.md'
      - '.github/workflows/cracktro-pages.yml'
      - 'website/static/cracktro/**'
      # For external slides, include the slides path, sibling slides/*.md and references/*.json.
  workflow_dispatch:

permissions: {}

concurrency:
  group: github-pages
  cancel-in-progress: false

jobs:
  prepare-cracktro:
    name: Prepare cracktro
    runs-on: ubuntu-slim
    permissions:
      contents: read # Check out the deck and layout.
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '26.15.1'
      - name: Install pinned Cracktro skill
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          # Layout release: immutable tag that supports --validate-sources.
          gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z \
            --agent universal --scope project --force </dev/null
      - name: Prepare cracktro
        run: |
          if [ -e _cracktro-site ] || [ -L _cracktro-site ]; then
            echo "::error::Cracktro staging path already exists; choose an empty path."
            exit 1
          fi
          node .agents/skills/cracktro/scaffold.mjs --validate-sources
          # This creates only missing starter assets; existing talk content stays intact.
          node .agents/skills/cracktro/scaffold.mjs
          node .agents/skills/cracktro/scaffold.mjs --reading
          mkdir -p _cracktro-site/cracktro
          cp -R website/static/cracktro/. _cracktro-site/cracktro/
          node .agents/skills/cracktro/build/cli.mjs --root . --out-dir _cracktro-site
      # Same-run artifact upload uses the runner token; no extra GITHUB_TOKEN scope.
      - uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5.0.0
        with:
          path: _cracktro-site

  deploy:
    name: Deploy Pages
    if: github.ref == 'refs/heads/main' # Actual default branch, including manual runs.
    needs: prepare-cracktro
    runs-on: ubuntu-slim
    permissions:
      pages: write # Create the Pages deployment.
      id-token: write # Verify the deployment comes from this workflow.
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1
```

- Set Pages source to **GitHub Actions** for a new artifact publisher, or report that an administrator must.
  Never switch an existing branch-based source without consent.
- Preserve a custom-domain `CNAME` in staging. Hidden files stay excluded unless reviewed and enabled.
- Only deploy gets `pages: write` and `id-token: write`; branch publishers keep their narrowly scoped
  `contents: write` job.
- Before finishing: run preparation locally; check combined output, relative URL, refreshed captions/JSON-LD
  and relative assets; run workflow checks; confirm a default-branch deck-only push matches the filters and
  reaches publishing. Record workflow, jobs, filters, Pages settings and final URL in layout Deployment and
  Before publishing. Report unavailable settings/checks; a workflow alone does not prove deployment.
- Include the [social card](setup-layout.md#favicon-and-social-card) in the same deployment as the
  HTML. After deploy, run `node <skill-dir>/verify/social-card.mjs --live` from the host root.

### Deck at the site root

Deck-only site: `serve` = `deck`, empty `page`, `url` = site root:

```markdown
---
deck: cracktro
slides: cracktro/slides.md
serve: cracktro
url: https://OWNER.github.io/REPO/
---
```

- Upload includes all `serve`. Use `cracktro/` or `docs/`, never repo root.
- Root deck replaces Pages site. Only for no-publisher workflow or approved branch-site migration.
  Preview `/`: `node <skill-dir>/serve.mjs`.
- Set push `paths` to deck folder. Replace **Prepare cracktro**:

```yaml
      - name: Prepare cracktro
        run: |
          node .agents/skills/cracktro/scaffold.mjs --validate-sources
          # Stages the deck itself as the site root: _cracktro-site/index.html.
          node .agents/skills/cracktro/scaffold.mjs --stage _cracktro-site
```

- Keep `upload-pages-artifact` at `path: _cracktro-site`. Manual equivalent: `cp -R cracktro/. _cracktro-site/`
  then `build/cli.mjs --root . --out-dir _cracktro-site`; build CLI/API also accept `--page /` (`page: "/"`)
  without a layout.
- Put a custom domain's `CNAME` in the deck folder. Relative engine, font and voice URLs need no change; the
  deployment base (`/REPO/`) comes from `url`.
