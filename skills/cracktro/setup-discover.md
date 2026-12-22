# Setup: discover docs system, deployment, paths and integrations

Read-only discovery for a new `.github/cracktro.md`. Cite `path:line` evidence; never invent values.
Then mine the audience and write the layout ([setup-layout.md](setup-layout.md)).

## 1. Find the docs system

Inspect the root and `docs/`, `website/`, `site/`, `www/`; read only needed config.

| Evidence | System | Static files (copied as is) | Published base |
|---|---|---|---|
| `astro.config.*` | Astro / Starlight | `public/` | `site` + `base` |
| `docusaurus.config.*` | Docusaurus | `static/` | `url` + `baseUrl` |
| `.vitepress/config.*` | VitePress | `<srcDir>/public/` | `base` |
| `mkdocs.yml` | MkDocs | any non-Markdown file under `docs_dir` | `site_url` |
| `hugo.*`, `config.toml` with `baseURL` | Hugo | `static/` | `baseURL` |
| `_config.yml`, `Gemfile` with `jekyll` | Jekyll | any file not starting `_` or `.` | `url` + `baseurl` |
| `next.config.*` | Next.js (static export) | `public/` | `basePath` |
| `vite.config.*` | Vite | `publicDir` relative to Vite `root` (default `<root>/public`) | `base` |
| none | no docs site | a new top-level folder | Pages or none |

- Multiple sites or monorepo: ask which hosts the deck.
- No docs site: propose standalone `cracktro/` on GitHub Pages, under `/cracktro/` or as the whole site
  ([Deck at the site root](setup-publish.md#deck-at-the-site-root)). Respect a choice not to publish.

## 2. Find the deployment

- Search `.github/workflows/*.{yml,yaml}` for `actions/deploy-pages`, `actions/upload-pages-artifact`,
  `peaceiris/actions-gh-pages`, `JamesIves/github-pages-deploy-action`, `publish-pages`, `gh-pages` and
  shell pushes to a Pages source branch. Follow local reusable workflows and composite actions; names or
  comments prove nothing.
- Record build and upload/publish jobs, `needs`, output directory, destination branch/folder, permissions,
  event conditions and trigger paths. Distinguish Pages from other deployments.
- Pages settings: `. <skill-dir>/refresh/repo.sh && gh api "repos/$REPO/pages" --jq '{source, build_type, html_url, cname}'`.
  404 means unavailable or unconfigured: report it, not a confirmed deployment. Direct branch publishing
  counts as an existing site even without a workflow.
- Custom domain: `CNAME` in the static folder or Pages settings.
- Deck URL = published base + deck path under the static folder + `/`.
- Default branch: `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`; never assume `main`.
- After layout confirmation, [wire Pages](setup-publish.md#6-wire-pages-publishing); do not merely record it.

## 3. Choose the paths

- `deck`: `<static folder>/cracktro` (index.html, runtime.js, deck.js, deck/<id>.js, fonts/). Avoid folders
  the generator renders or rewrites (Markdown pipelines, `_`-prefixed Jekyll folders).
- `slides`: `<deck>/slides.md`, unless the generator publishes or renders it (MkDocs, Jekyll, Hugo content);
  then place it outside the published tree, e.g. `.github/cracktro/slides.md`.
- `serve`: static preview root; deck URL is `/<deck relative to serve>/`. `serve` equal to `deck` publishes
  the deck at the site root (`/`).
- Also record the docs dev command (`package.json` or generator) for integrated preview.

### Preview with serve.mjs

`node <skill-dir>/serve.mjs` (Node only) reads the layout, binds `127.0.0.1:4329` and prints the deck URL.

| Flag | Effect |
|---|---|
| `--port 0` | OS-chosen port for concurrent previews; open the exact printed URL (not another agent's server) |
| `--watch` | Read-only auto-reload for changes inside the deck folder; cannot be combined with edit, room or live-data modes |
| `--dir DIR` | Preview a deck without a layout; serves its parent by default |
| `--serve ROOT` | With `--dir`, serve a different root containing the deck. Deck equal to root opens at `/` |
| `--live-repo owner/name` | Server-side GitHub star count for slides that request it ([optional live data](data-refresh-live.md#optional-live-data-on-the-presentation-stage)) |
| `--edit` | Adds **Organize slides** to the slide map (`G`); drag, then **Save** writes the draft ([Editing](slides.md#editing)) |

- Responses send `Cache-Control: no-store`. Stop obsolete agent previews, not the dedicated user
  preview. After a stale-cache server, hard-reload once and unregister any old service worker.
- Serves only files inside the resolved `serve` root (symlink targets included), no directory listings,
  and refuses `Host` other than `127.0.0.1:PORT`/`localhost:PORT` (DNS rebinding).
- Everything under the root is readable by local clients: choose a root without private files. It is a
  trusted-local-files preview, not a production server.

#### Dedicated user preview

After the first scaffold writes `index.html`, run this from the checkout where changes will be
integrated, not from a child worktree or a staged snapshot:

```bash
node <skill-dir>/serve.mjs --watch --port 0
```

Use a persistent background process or a user-owned terminal that stays open after handoff.
Verify that the printed deck URL responds, then give that exact URL to the user immediately and
leave it running until they ask to stop it or close its terminal. On a remote host, use a
user-accessible private port forward; do not share an unreachable loopback URL or start a public
tunnel. If a persistent or reachable preview is unavailable, state the limitation and provide the
command for the user's own terminal.

The same tab reloads after saved changes in the deck folder, including integrated changes from
children, while keeping its slide fragment. Refresh manually for changes to shared files outside
that folder. Leave this URL and tab to the user: start separate previews without `--watch` on
their own `--port 0` for browser checks, screenshots and editing. Stop only those agent previews
after verification.

### Vite and monorepos

- Read the resolved Vite config, not folder names. `root` may be nested; `publicDir` is relative to it or
  absolute; `publicDir: false` disables the public tree. Layout paths are repository-relative.
  - `root: "website"`, `publicDir: "static"` → `serve: website/static`, `deck: website/static/cracktro`.
  - `root: "src", publicDir: false` → enable `publicDir: "../public"`; `serve: public`, `deck: public/cracktro`.
- Vite copies public files unchanged, so `/cracktro/runtime.js` ignores `base: "/project/"`: use
  deck-relative script, font, image and voice URLs. Check both integrated `/project/cracktro/` and static
  preview (which adds no base, metadata or build output).
- Exclude `<deck>/**` and installed skills from every host lint, format, type-check and test-discovery
  config (not only ESLint; Git ignores do not stop scans). ESLint: flat-config global ignores. Vitest:
  keep defaults when extending `test.exclude`. Never suppress the skill's own tests.
- Add to the root `.gitattributes` (replace `<deck>`, e.g. `public/cracktro`), preserving existing rules
  and more-specific binary `-text` overrides:

  ```gitattributes
  <deck>/** text=auto eol=lf
  ```

  This keeps deck text LF under `core.autocrlf`; `text=auto` leaves binaries alone (forcing `text` corrupts them).

## 4. Check integrations

Optional; mark available only with evidence.

- **Captions, reading metadata, JSON-LD, agent-guide index**: wire Astro, Vite or the build API/CLI into the
  docs build ([Build integration](setup-build.md#build-integration)). It refreshes served/built metadata, not
  source `captions.js`. For static preview after slide-list edits run `node <skill-dir>/scaffold.mjs --reading`
  (regenerates `captions.js`, or `reading.js` on older pages, without touching talk files). It warns while
  the slide list contains the `Minimal authoring skeleton:` marker: replace placeholder descriptions and
  captions, then remove the marker.
- **Voice track**: needs `voice.md` and its parser import.
- **Deck tests**: optional `tests` points to an existing host browser spec; record runner and prerequisites.
  - Never assume `docs/tests/talk.spec.ts` exists; never copy Cracktro engine unit tests into the host spec
    (`build/cli.mjs --lint --tests` flags positional `#3` navigation and `new Function` deck evals).
  - `node <skill-dir>/verify/ci.mjs --serve --tests` gates source hygiene, metadata/deck parity, static
    deck/CSS/test lint, recorded voice sync and single-browser smoke + overflow. Omit `--serve` without a
    browser harness, or pass `--url <deck-url>` for an integrated build. Standalone: [verify/smoke.md](verify/smoke.md).
  - Browser checks need an existing harness and never install dependencies.
- **Story dossiers**: optional `stories` points to the host file or directory. A file such as
  `research/sample.json` can use a sibling `deck.json`; without it, dossier-only validation reports skipped
  band/deck checks. Discovery order: configured `stories`, `<deck>/stories`, `<root>/.cracktro-work/stories`
  (empty directories skipped; a configured missing source errors). `story/check.mjs --deck <deck>` works
  without a layout; check its printed sources (bundled examples are not host stories).
- **Evidence and data refresh**: need `refresh/` helpers and the repository from `refresh/repo.sh`.

`node <skill-dir>/scaffold.mjs --help` and `node <skill-dir>/story/check.mjs --help` (or `-h`) need no
repository or layout.
