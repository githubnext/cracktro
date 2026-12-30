---
keywords: setup discovery, docs system, deployment, preview paths, integrations, host tests, speaker-note lint, remote sandbox preview, forwarded origin, Host is not allowed
---

# Setup: discover docs system, deployment, paths and integrations

New `.github/cracktro.md`: discover read-only. Cite `path:line`. Never guess.
Then [mine audience and write layout](setup-layout.md).

## 1. Find the docs system

Check root, `docs/`, `website/`, `site/`, `www/`.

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
| none | no docs site | a new top-level folder | GitHub Pages by default |

- Multiple sites/monorepo: identify the requested host from evidence. If unclear,
  use an [unpublished HTTP preview](setup-layout.md#5-write-githubcracktromd), not a guessed deployment.
- No site: propose standalone `cracktro/` on Pages at `/cracktro/` or
  [site root](setup-publish.md#deck-at-the-site-root). Respect opt-out.

## 2. Find the deployment

- Search `.github/workflows/*.{yml,yaml}` for `actions/deploy-pages`, `actions/upload-pages-artifact`,
  `peaceiris/actions-gh-pages`, `JamesIves/github-pages-deploy-action`, `publish-pages`, `gh-pages` and
  shell pushes to Pages branches. Trace reusable workflows and composite actions.
- Record build/publish jobs, `needs`, output, destination branch/folder, permissions,
  conditions and trigger paths. Separate Pages from other deploys.
- Pages settings: `. <skill-dir>/refresh/repo.sh && gh api "repos/$REPO/pages" --jq '{source, build_type, html_url, cname}'`.
  404: report unavailable/unconfigured, not deployed. Direct branch publishing counts even without workflow.
- Custom domain: `CNAME` in the static folder or Pages settings.
- Deck URL = published base + deck path under the static folder + `/`.
- Default branch: `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`; never assume `main`.
- Layout confirmed and publishing authorized? [Wire Pages](setup-publish.md#6-wire-pages-publishing).

## 3. Choose the paths

- `deck`: `<static folder>/cracktro`. Avoid generator rewrites and Jekyll `_` folders.
- `slides`: `<deck>/slides.md`. Generator renders/publishes Markdown? Move outside public
  tree, e.g. `.github/cracktro/slides.md`.
- `serve`: static root. URL: `/<deck relative to serve>/`. `serve` = `deck` means `/`.
- Integrated preview: record docs dev command (`package.json` or generator).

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

- Verify and share URL immediately. Remote: [private port forward](#remote-sandbox-preview) only,
  never unreachable loopback or public tunnel. Can't persist or reach preview? Report blocker, share command.
- Reserve user tab. Keep server running until user stops it or requests shutdown.
  Deck saves reload same slide. External files: refresh manually.
- Agent checks, captures, edits: separate `--port 0`, no `--watch`. Stop only agent previews.

#### Remote sandbox preview

Sniff before starting the user preview. The user's browser is remote when any of these hold:
a GitHub cloud sandbox (cwd under `/workspaces/`, or a port-forwarding tool is available),
Codespaces (`CODESPACES=true`), or the user is not on this machine. Then a loopback URL is
unreachable, and a forwarded URL without its exact origin gets
`403: Host is not allowed for this preview` (the DNS-rebinding check).

1. Pick a free fixed port (`--port 0` can't work: the forwarded origin embeds the port).
2. Forward it **privately** and read the exact HTTPS origin:
   - GitHub cloud sandbox: forward with the host's port-forwarding tool, which returns
     `https://<sandbox-id>--<port>.<region>.adcproxy.io`.
   - Codespaces: `https://$CODESPACE_NAME-<port>.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`.
3. Serve the deck as the root and allow that origin:

   ```bash
   node <skill-dir>/serve.mjs --watch --dir <deck> --serve <deck> --port <port> \
     --forwarded-origin https://<forwarded-host>
   ```

4. Verify the forwarded host before sharing:
   `curl -fsS -H "Host: <forwarded-host>" http://127.0.0.1:<port>/ >/dev/null`.
   Share the origin root `/`, not `/<deck>/`.

- `--forwarded-origin` is read-only and deck-root only: no edit, room or live data.
- Never work around the 403 with `python3 -m http.server`, `0.0.0.0` or a public port.
- Agent checks and captures stay on separate loopback `--port 0` previews.

### Vite and monorepos

- Read the resolved Vite config, not folder names. `root` may be nested; `publicDir` is relative to it or
  absolute; `publicDir: false` disables the public tree. Layout paths are repository-relative.
  - `root: "website"`, `publicDir: "static"` → `serve: website/static`, `deck: website/static/cracktro`.
  - `root: "src", publicDir: false` → enable `publicDir: "../public"`; `serve: public`, `deck: public/cracktro`.
- Public files bypass `base`. Use deck-relative script, font, image and voice URLs.
  Check integrated `/project/cracktro/` and static preview (no base or injected metadata).
- Exclude `<deck>/**` and installed skills from host lint, formatting, type checks and test discovery.
  Git ignores insufficient. ESLint: global ignores. Vitest: extend `test.exclude`, keep defaults.
  Never suppress skill tests.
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
  source `captions.json`. After slide-list edits run `node <skill-dir>/scaffold.mjs --reading`
  (refreshes the JSON, or legacy scripts until migrated, without touching talk files). It warns while
  the slide list contains the `Minimal authoring skeleton:` marker: replace placeholder descriptions and
  captions, then remove the marker.
- **Voice track**: needs `voice.md` and its parser import.
- **Deck tests**: optional `tests` points to an existing host browser spec; record runner and prerequisites.
  - Never assume `docs/tests/talk.spec.ts` exists; never copy Cracktro engine unit tests into the host spec
    (`build/cli.mjs --lint --tests <path>` flags positional `#3` navigation and `new Function` deck evals).
  - `node <skill-dir>/verify/ci.mjs --serve` gates source hygiene, metadata/deck parity, static
    deck/CSS/test lint, recorded voice sync and single-browser smoke + overflow. Omit `--serve` without a
    browser harness, or pass `--url <deck-url>` for an integrated build. Standalone: [verify/smoke.md](verify/smoke.md).
  - Append `--tests <path>` per host test file or directory, relative to the layout root.
    Each path must match files. Omit only when no host tests apply. Lint does not run the
    suite: run the host command separately and report missing required tests as blocked.
  - Without a layout `url`, CI binds a blank scaffold JSON-LD `url` in memory only.
    With a published URL, source metadata must [match exactly](setup-build.md#required-metadata-hooks).
    Run the static gate early for speaker-note lint (`What:`, `Why:`, `When:`);
    `scaffold --validate-sources` checks source hygiene and slide fields, not
    deck JS lint.
  - Browser checks need an existing harness and never install dependencies.
- **Story dossiers**: optional `stories` points to the host file or directory. A file such as
  `research/sample.json` can use a sibling `deck.json`; without it, dossier-only validation reports skipped
  band/deck checks. Discovery order: configured `stories`, `<deck>/stories`, `<root>/.cracktro-work/stories`
  (empty directories skipped; a configured missing source errors). `story/check.mjs --deck <deck>` works
  without a layout; check its printed sources (bundled examples are not host stories).
- **Evidence and data refresh**: need `refresh/` helpers and the repository from `refresh/repo.sh`.

`node <skill-dir>/scaffold.mjs --help` and `node <skill-dir>/story/check.mjs --help` (or `-h`) need no
repository or layout.
