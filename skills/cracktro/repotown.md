# Repotown games in Cracktro

[Repotown](https://github.com/githubnext/repotown) owns the repository game,
renderer, simulation, worker, protocol, game authoring tools and game tests.
Cracktro integrates its **v0.0.2** release, not a local City implementation.
Standalone play, history mining and live GitHub modes use Repotown's CLI;
Cracktro's preview server does not expose GitHub game write APIs.

## Deck integration

The scaffold detects `CracktroRepotown`, `RepoTown` or `repotown.js`, or
accepts `--with repotown`. It copies the adapter, upstream browser modules,
worker, assets, license, release manifest and Cracktro room client. All assets are served locally;
viewers never download executable code from GitHub or a CDN.

In `CracktroRepotown.slide`, the workflow editor uses local ecosystem logos
for network domain sets in the inventory, grid and search results. **Defaults**
keeps its globe. The adapter applies the slide theme's colors to the marks;
forced-colors mode keeps the original icons. The SVGs and their credits live
in `engine/assets/repotown/`, separate from the verified game release.

Load `repotown.js` beside `runtime.js`, then register a slide in a deck file:

```js
CracktroDeck.slide({
  id: "repository-game",
  build() {
    return CracktroRepotown.slide({
      id: "repository-game",
      title: "octo-org/example",
      data: { name: "octo-org/example", issues: [{ id: "issue-1", title: "Build a feature" }] },
    });
  },
});
```

The adapter exposes `el`, `enter()`, `leave()`, `destroy()`, `viewer`, `player`,
`loading` and `error`. `enter()` loads the release and mounts the game;
`leave()` destroys it and releases its game channels, **not the shared room**.
Re-entering starts from the authored options again. `embed: true` creates a
`div`; `backdrop: true` moves it behind the stage while active.
Repotown options (`data`, `world`, `playlist`, `picker`, `game`, `players`, etc.)
pass through to `RepoTown.mount`. Consult the
[pinned game manual](https://github.com/githubnext/repotown/blob/v0.0.2/skills/repotown/references/city.md)
for their contracts.

Choose a built-in game by ID (`town`, `stroll`, `greet` or `build`) or pass
data options such as `game: { game: "town", seed: 42 }`. The release no longer
loads custom game files. `RepoTown.games` and `RepoTown.scripts` list the
available IDs. Participant messages and game options are data only.
For a custom lifecycle, mount directly after loading the release:

```js
await CracktroRepotown.load();
const game = RepoTown.mount(container, {
  data: RepoTown.emptyCity(),
  room: window.CracktroRoom,
});
// When the slide leaves:
game.destroy();
```

## Shared rooms and participants

Run the deck with `serve.mjs --room` and open its private presenter URL.
The adapter passes `window.CracktroRoom` (or an explicit `room`) to
`RepoTown.mount`. Repotown uses the existing roster, participant IDs, avatars
and authenticated pipes; it does not start another room or join participants
again. `players: false` disables phone play.

The built-in phone discovers the upstream `city-play` channel and offers
**Play Repotown**. This opens release-owned game controls on the same origin,
reusing only that phone's participant credential from sessionStorage.
Use **Back to the presentation** to return to quizzes, votes and scores.
No presenter token or game server code is served on the participant listener.
The upstream UI still uses “City” labels.

Any pipe owner can announce availability: subscribed participants receive
`{ ch, open: true }` on claim and when joining an already-owned channel,
and `{ ch, closed: true }` on release. The room does not interpret game frames.
`RepoTown.hostRoom(server, { room: CracktroRoom })` and
`RepoTown.roomEndpoint({ url, token })` also support replicated game clients.

## Release maintenance

The release asset is
[`repotown-runtime-v0.0.2.tar.gz`](https://github.com/githubnext/repotown/releases/tag/v0.0.2),
SHA-256 `647ef26a2c2a0735784d14dec350124f5e7428a62643313e613a32f3769582e7`.
`repotown/vendor.mjs` verifies it **before extraction or loading release code**,
copies the browser entry (`public/engine/city.js` as `repotown/repotown.js`),
modules, avatars and fictional item page byte-for-byte, and emits the release's
phone assets. A local module bridge (`repotown/load.js`) exposes the default
export as `window.RepoTown` for classic deck scripts. Phone asset paths, a back
link and participant storage-key bridging are host integration; game logic is
not patched. Provenance and per-file hashes
live in `engine/repotown/release.json`; the MIT license ships alongside it.

```sh
node skills/cracktro/repotown/vendor.mjs
node skills/cracktro/repotown/vendor.mjs --check
# An already downloaded archive works offline:
node skills/cracktro/repotown/vendor.mjs --archive /absolute/path/to/repotown-runtime-v0.0.2.tar.gz --check
node --test skills/cracktro/repotown/repotown.test.mjs
node --test skills/cracktro/room/room.browser.test.mjs
```

To upgrade, review an immutable Repotown release, update the tag, asset and
checksum together, regenerate artifacts, and run integration tests. Do not edit
the vendored modules. Game fixes and performance/protocol models belong upstream.

## Migrating City decks

Replace `city.js` / `CracktroCity.slide` with `repotown.js` /
`CracktroRepotown.slide`. Replace other `CracktroCity` calls with `RepoTown`
after `await CracktroRepotown.load()`. Rerun scaffolding and remove stale
`city.js` copies from the consuming deck. `--with city` is now
`--with repotown`. Unlike the old parked viewer, slide leave destroys the
mount; save persistent world state explicitly when needed.

The old `serve.mjs --city`, `--city-read`, `--city-write`, `--city-tasks`,
`--city-repo` and `--city-interval` options and programmatic City preview
options are removed. Use Repotown's standalone server for these modes.
Cracktro's `diagnose city` command remains a read-only bridge to the loaded
release's `RepoTown` diagnostics.
