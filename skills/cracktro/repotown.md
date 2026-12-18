# Render GitHub simulations with RepoTown

Use a playable town to show how GitHub work fits together. Start with one
question, such as **What's holding up this pull request?** Use synthetic data,
give the audience something to inspect, and report outcomes from the running
simulation, not a scripted result. Choose one integration per slide:

- **Standalone Cracktro deck:** use `CracktroRepotown.slide()` below. No
  RepoTown checkout, downloader or separate game server is needed.
- **Inside githubnext/repotown:** use [its local build and slide helpers](#repotowns-own-deck).
  Those helpers are not part of Cracktro's pinned release.

[Repotown](https://github.com/githubnext/repotown) owns the repository game,
renderer, simulation, worker, protocol, game authoring tools and game tests.
Cracktro integrates its **v0.0.2** release, not a local City implementation.
Standalone play, history mining and live GitHub modes use Repotown's CLI;
Cracktro's preview server does not expose GitHub game write APIs.

## Standalone deck

From the consuming repository root, read `.github/cracktro.md` for the deck
and slide-list paths. Adjust the installed skill path in these commands if needed.

```sh
node .agents/skills/cracktro/scaffold.mjs --with repotown
```

The scaffold detects `CracktroRepotown`, `RepoTown` or `repotown.js`, or
accepts `--with repotown`. It copies the adapter, upstream browser modules,
worker, assets, license, release manifest and Cracktro room client. All assets are served locally;
viewers never download executable code from GitHub or a CDN.

In the deck's `index.html`, load `runtime.js`, then
`<script defer src="./repotown.js"></script>`, then the deferred slide scripts
and finally `deck.js`. Scaffolding copies the adapter; the script tag loads it.
Save this as `deck/ci-tour.js` under the deck directory:

```js
CracktroDeck.slide({
  id: "ci-tour",
  build() {
    return CracktroRepotown.slide({
      id: "ci-tour",
      title: "demo/search",
      game: { game: "town", seed: 42 },
      data: {
        name: "demo/search", host: false,
        branch: { name: "main", status: "success" },
        issues: [{ id: "i1", number: 1, title: "Search ignores labels", state: "open" }],
        pulls: [{ id: "p2", number: 2, title: "Match labels in search", state: "open",
          closes: "i1", size: 80, review: "approved", checks: "running" }],
        runs: [{ id: "r3", number: 3, name: "CI", status: "running", for: "p2" }],
      },
    });
  },
});
```

Add `ci-tour` to the configured slide list with a caption and a Reading
equivalent explaining the initial state. Sync the slide tags and preview:

```sh
node .agents/skills/cracktro/scaffold.mjs --sync-scripts --reading
node .agents/skills/cracktro/serve.mjs --port 0
```

Append `#ci-tour` to the printed deck URL. Inspect the issue plot, the PR
under construction and the Actions factory. `closes` and `for` link **IDs**,
not display numbers. The PR has approval but its checks are still running;
green `main` doesn't mean this change is ready. `host: false` keeps fictional
items from linking to GitHub. Leave and return to verify a fresh town.
Don't also call `RepoTown.mount()` on this slide.

## Direct a software development story

Treat the town as a film set. Open wide so the audience can find the work,
then follow one issue and its linked PR. Cut when responsibility changes or
something blocks progress. Hold each shot long enough to read one **broadcast
message**: a short on-screen caption that tells the audience something the
buildings alone can't show.

For example, storyboard the synthetic `demo/search` change above around
**What's keeping the approved fix from merging?**

| Cutscene | What to show | Broadcast message |
|---|---|---|
| Report | Focus the issue plot `i1`. | Contributor: Search ignores the label filter. |
| Handoff | Follow the fix to PR `p2` as review finishes. | Reviewer: Approved. We're waiting on CI. |
| Setback | Cut to the Actions factory as `r3` fails. | CI: A search with two labels still fails. |
| Recovery | Return to `p2` for a revised patch, then show a new run passing. | Contributor: Both labels now match. CI passed. |
| Payoff | Show the merge, then return to the original plot. | Maintainer: Fix merged. Issue closed. |

Pause on the failure before revealing the fix. Let the audience predict the
next move. End on the state that answers the opening question: a merge is not
proof of deployment.

For a scripted film, label it synthetic and follow the [starter City slide](starter/deck/feature-city.js):
rebuild each step with `viewer.update(state(step))`, then `viewer.select(id)`
on an entity in that snapshot. Keep IDs stable across cuts. Show the broadcast
as a step caption over the town, not a room network message. Include the
action and message in Reading view, and step backward to check that the shot
and caption rewind together. For live play, cue cuts and messages from the
observed state instead; never announce a failure or merge just because it's
next in the storyboard.

### Adapter lifecycle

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

## RepoTown's own deck

See the [upstream embedding guide](https://github.com/githubnext/repotown/blob/main/skills/repotown/references/cracktro.md)
and [deck layout](https://github.com/githubnext/repotown/blob/main/.github/cracktro.md).
In that checkout, run `cracktro-setup` and read `.github/cracktro/slides.md`.
The deck lives in `public/cracktro/` and serves `public/` so the game at
`../index.html?config=...` and its built `engine/` are on the same origin.

In `public/cracktro/deck/<id>.js`, use the helpers supplied to `build` by
[RepoTown's deck.js](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck.js).
Pass `config` (the starting `data` and `game`) or `level` to `town()`, then
pass `towns: [t]` to `slide()` so the deck manages the interactive frame.
Don't load the pinned adapter here. Two examples to try:

- [Play GitHub](https://githubnext.github.io/repotown/cracktro/#play-github):
  [link cards to entities](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck/play-github.js)
  so selecting a card focuses the corresponding plot, PR or resident.
- [Backlog planning](https://githubnext.github.io/repotown/cracktro/#dev-planning):
  [advance the simulation](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck/dev-planning.js)
  with `t.run(...)` and read placement, assignment and active work from
  `viewer.world`. Placing an issue doesn't mean a developer has claimed it.

Register the slide, sync scripts and refresh metadata per the upstream layout.
From the RepoTown root, run `npm run build` before
`node .agents/skills/cracktro/serve.mjs --port 0`. Open the printed
`/cracktro/` URL. Verify that arrows navigate slides until **Play** or a
click inside the town, **Shift+Esc** returns focus, **Open** reproduces the
starting scenario and **Reset** restores it. Reading view should pause the
town; leaving the slide should dispose of it.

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
