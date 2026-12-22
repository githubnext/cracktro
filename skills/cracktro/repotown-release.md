# Repotown release maintenance and City migration

Authoring guide: [repotown.md](repotown.md).

## Release maintenance

- Asset: [`repotown-runtime-v0.0.2.tar.gz`](https://github.com/githubnext/repotown/releases/tag/v0.0.2), SHA-256 `647ef26a2c2a0735784d14dec350124f5e7428a62643313e613a32f3769582e7`.
- `repotown/vendor.mjs` verifies it **before extraction or loading release code**, copies the browser entry (`public/engine/city.js` → `repotown/repotown.js`), modules and fictional item page, and emits the release's phone assets.
- The resident overlay reads the avatar roster and portraits from the pinned upstream `main` commit (`RESIDENTS_COMMIT`). It updates the embedded avatar registry, display names and synthetic issue-assignment picker without running code from `main` or importing the standalone crew demo and its newer playbooks.
- `repotown/load.js` bridges the default export to `window.RepoTown` for classic scripts. Phone asset paths, a back link and participant storage-key bridging are host integration. Both pins and all per-file hashes are recorded in `engine/repotown/release.json`; the MIT license ships alongside.

```sh
# Report whether the pin matches the latest published upstream runtime without changing files:
node skills/cracktro/repotown/vendor.mjs --check-latest
# Report whether the resident pin matches the current upstream main commit:
node skills/cracktro/repotown/vendor.mjs --check-main
# Regenerate or verify the artifacts for the current pin:
node skills/cracktro/repotown/vendor.mjs
node skills/cracktro/repotown/vendor.mjs --check
# Use an existing upstream Git checkout that contains the pinned commit, plus an already downloaded archive, offline:
node skills/cracktro/repotown/vendor.mjs --source /path/to/repotown --archive /path/to/repotown-runtime-v0.0.2.tar.gz --check
node --test skills/cracktro/repotown/repotown.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs
```

- To sync residents, review the changes to `src/engine/catalog.js` and `public/engine/assets/avatars/` on upstream `main`, update `RESIDENTS_COMMIT`, and rerun the vendor script and integration tests. Copy new or changed resident portraits to `engine/assets/avatars/` and add them to `AW_MASCOT_NAMES` (runtime.js), `MASCOTS` (graph.js), the `Mascot` type and the scaffold's `avatars` module; `engine/runtime.test.mjs` checks the copies match. Clover is the chat assistant, not a person, so it stays out of the mascots. Unrelated `main` changes do not require a resident update.
- To upgrade the base runtime, review an immutable release, update tag, asset and checksum together, and regenerate and run the integration tests. Drop the overlay when the base release owns the desired roster and picker. Never edit generated modules by hand; game fixes and performance/protocol models belong upstream.

## Migrating City decks

- `city.js` / `CracktroCity.slide` → `repotown.js` / `CracktroRepotown.slide`; other `CracktroCity` calls → `RepoTown` after `await CracktroRepotown.load()`.
- Rerun scaffolding and delete stale `city.js` copies; `--with city` is now `--with repotown`.
- Slide leave now destroys the mount (the old viewer parked); save persistent world state explicitly.
- Removed: `serve.mjs --city`, `--city-read`, `--city-write`, `--city-tasks`, `--city-repo`, `--city-interval` and programmatic City preview options. Use Repotown's standalone server.
- `diagnose city` remains a read-only bridge to the loaded release's `RepoTown` diagnostics.
