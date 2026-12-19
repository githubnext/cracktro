# Repotown release maintenance and City migration

Authoring guide: [repotown.md](repotown.md).

## Release maintenance

- Asset: [`repotown-runtime-v0.0.2.tar.gz`](https://github.com/githubnext/repotown/releases/tag/v0.0.2), SHA-256 `647ef26a2c2a0735784d14dec350124f5e7428a62643313e613a32f3769582e7`.
- `repotown/vendor.mjs` verifies it **before extraction or loading release code**, copies the browser entry (`public/engine/city.js` → `repotown/repotown.js`), modules, avatars and fictional item page byte-for-byte, and emits the release's phone assets.
- `repotown/load.js` bridges the default export to `window.RepoTown` for classic scripts. Phone asset paths, a back link and participant storage-key bridging are host integration; game logic is never patched.
- Provenance and per-file hashes: `engine/repotown/release.json`; the MIT license ships alongside.

```sh
node skills/cracktro/repotown/vendor.mjs
node skills/cracktro/repotown/vendor.mjs --check
# An already downloaded archive works offline:
node skills/cracktro/repotown/vendor.mjs --archive /absolute/path/to/repotown-runtime-v0.0.2.tar.gz --check
node --test skills/cracktro/repotown/repotown.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs
```

- Upgrade: review an immutable release, update tag, asset and checksum together, regenerate artifacts, run the integration tests.
- Never edit vendored modules; game fixes and performance/protocol models belong upstream.

## Migrating City decks

- `city.js` / `CracktroCity.slide` → `repotown.js` / `CracktroRepotown.slide`; other `CracktroCity` calls → `RepoTown` after `await CracktroRepotown.load()`.
- Rerun scaffolding and delete stale `city.js` copies; `--with city` is now `--with repotown`.
- Slide leave now destroys the mount (the old viewer parked); save persistent world state explicitly.
- Removed: `serve.mjs --city`, `--city-read`, `--city-write`, `--city-tasks`, `--city-repo`, `--city-interval` and programmatic City preview options. Use Repotown's standalone server.
- `diagnose city` remains a read-only bridge to the loaded release's `RepoTown` diagnostics.
