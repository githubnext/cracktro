---
keywords: RepoTown, GitHub simulation, game, room integration, residents, standalone, Zen mode, fullscreen city
---

# Render GitHub simulations with RepoTown

Ask one question (e.g. **What's holding up this pull request?**). Use synthetic data;
report simulated outcomes, never scripted results.

- [Repotown](https://github.com/githubnext/repotown) owns the game, renderer, simulation, worker, protocol, authoring tools and game tests. Cracktro uses the **v0.0.2** runtime with the resident roster and portraits pinned separately from upstream `main`.
- Standalone play, history mining and live GitHub modes use Repotown's CLI; Cracktro's preview server exposes no GitHub game write APIs.
- One integration per slide: standalone decks use `CracktroRepotown.slide()` (no RepoTown checkout, downloader or game server); inside githubnext/repotown use [its own deck helpers](#repotowns-own-deck), not the pinned adapter.
- Release upgrades, vendoring and City-deck migration: [repotown-release.md](repotown-release.md).

## Standalone deck

Read `.github/cracktro.md` for deck and slide-list paths; adjust the installed skill path below if needed.

```sh
node .agents/skills/cracktro/scaffold.mjs --with repotown
```

- Scaffold detects `CracktroRepotown`, `RepoTown.mount` or other member access, `window.RepoTown`
  or `repotown.js`, not titles. Indirect reference → `--with repotown`.
  Serve copied adapter, modules, worker, assets, license, manifest and room client locally.
  Never download executable code from GitHub/CDN at runtime.
- In `index.html` load `runtime.js`, then `<script type="module" src="./repotown.js"></script>`, then deferred slide scripts, then `deck.js`.

Save as `deck/ci-tour.js`:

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

Add `ci-tour` to the slide list with a caption and a Reading equivalent of the initial state, then:

```sh
node .agents/skills/cracktro/scaffold.mjs --sync-scripts --reading
node .agents/skills/cracktro/serve.mjs --port 0
```

- Open the printed URL + `#ci-tour`; inspect the issue plot, the PR under construction and the Actions factory.
- `closes` and `for` link **IDs**, not display numbers. `host: false` keeps fictional items from linking to GitHub.
- Add residents with `people: [{ id: "pip", avatar: "pip", label: "New contributor" }]` and assign them in synthetic issues with `assignee: "pip"`. `RepoTown.avatars` lists the supported resident IDs, including `patch`, `beacon` and `howl`. Picking an avatar does not start work or install its upstream playbook.
- Approved PR with running checks: green `main` doesn't mean this change is ready.
- Leave and return to verify a fresh town. Don't also call `RepoTown.mount()` on this slide.

## Direct a software development story

Open wide, then follow one issue and its linked PR. Cut at handoffs or blockers.
Hold each shot for one readable **broadcast message** explaining what buildings can't show.

Example for **What's keeping the approved fix from merging?**:

| Cutscene | What to show | Broadcast message |
|---|---|---|
| Report | Focus the issue plot `i1`. | Contributor: Search ignores the label filter. |
| Handoff | Follow the fix to PR `p2` as review finishes. | Reviewer: Approved. We're waiting on CI. |
| Setback | Cut to the Actions factory as `r3` fails. | CI: A search with two labels still fails. |
| Recovery | Return to `p2` for a revised patch, then show a new run passing. | Contributor: Both labels now match. CI passed. |
| Payoff | Show the merge, then return to the original plot. | Maintainer: Fix merged. Issue closed. |

- Hold failure for predictions. End on answer; merge ≠ deployment.
- Scripted → label synthetic. Follow [starter City slide](starter/deck/feature-city.js):
  `viewer.update(state(step))` → `viewer.select(id)` from snapshot. Keep IDs stable.
- Broadcast via step caption, not room message. Include action + message in Reading.
  Back → check shot and caption rewind together.
- Live → cue cuts/messages from observed state only. Never script failure or merge.

### Adapter lifecycle

- Exposes `el`, `enter()`, `leave()`, `destroy()`, `viewer`, `player`, `loading`, `error`.
- `enter()` loads the release and mounts; `leave()` destroys it and releases its game channels, **not the shared room**. Re-entering restarts from the authored options.
- `embed: true` creates a `div`; `backdrop: true` moves it behind the stage while active. In spatial layout the spread shows the slide preview, not the live city. Opening the panel reveals the window-sized city behind the slide's floating content.
- `zen: true` starts the WebGL viewer in **Zen mode**, as in [the tutorial](starter/deck/feature-city.js). The deck drives the camera with `viewer.fit()` and `viewer.focus(id)` while the game controls and editing are out of the way. Use **Exit Zen** to play, **Zen** to return, or **Z** to toggle. Without `zen: true` the city starts interactive. The non-WebGL building list stays available.
- Use the city's **Full screen** button or **F** with the city focused. **F** returns to the slide; in Zen, **Escape** also returns immediately. Switching modes keeps the same viewer and story step. For an embedded town, forward the parent slide's `onKey(event)` to `town.onKey(event)` for **Z** when the deck has focus; `town.zen` reports the current mode.
- Outside the fullscreen dialog, Zen leaves the deck's shortcuts active even when the Zen button has focus. **I** switches layouts. **Left/Right** step the story in grid or zoom out and move the [spatial cursor](mechanics-spatial.md#direct-the-camera). **Esc** zooms out in place. **Cmd/Alt+Left/Right** skip to the previous or next slide from a live panel.
- Repotown options (`data`, `world`, `playlist`, `picker`, `game`, `players`, …) pass through to `RepoTown.mount`; contracts in the [pinned game manual](https://github.com/githubnext/repotown/blob/v0.0.2/skills/repotown/references/city.md).
- Pick a built-in game by ID (`town`, `stroll`, `greet`, `build`) or data options like `game: { game: "town", seed: 42 }`. Custom game files are not loaded; `RepoTown.games` and `RepoTown.scripts` list IDs. Participant messages and game options are data only.

Custom lifecycle:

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

- See the [upstream embedding guide](https://github.com/githubnext/repotown/blob/main/skills/repotown/references/cracktro.md) and [deck layout](https://github.com/githubnext/repotown/blob/main/.github/cracktro.md). Run `cracktro-setup` and read `.github/cracktro/slides.md`.
- The deck lives in `public/cracktro/` and serves `public/`, so `../index.html?config=...` and the built `engine/` share its origin.
- In `public/cracktro/deck/<id>.js`, use the `build` helpers from [RepoTown's deck.js](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck.js): pass `config` (starting `data` and `game`) or `level` to `town()`, then `towns: [t]` to `slide()`. Don't load the pinned adapter.
- Examples: [Play GitHub](https://githubnext.github.io/repotown/cracktro/#play-github) [links cards to entities](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck/play-github.js); [Backlog planning](https://githubnext.github.io/repotown/cracktro/#dev-planning) [advances the simulation](https://github.com/githubnext/repotown/blob/main/public/cracktro/deck/dev-planning.js) with `t.run(...)` and reads `viewer.world` (placing an issue doesn't mean a developer claimed it).
- From the RepoTown root run `npm run build`, then `node .agents/skills/cracktro/serve.mjs --port 0`, open `/cracktro/`.
- Verify: arrows navigate until **Play** or a click inside the town; **Shift+Esc** returns focus; **Open** reproduces and **Reset** restores the starting scenario; Reading view pauses the town; leaving disposes it.

## Shared rooms and participants

- `serve.mjs --room` → open private presenter URL. Adapter passes `window.CracktroRoom`
  (or `room`) to `RepoTown.mount`. Reuse roster, IDs, avatars and authenticated pipes.
  No second room or rejoining. `players: false` disables phone play.
- Phone `city-play` → **Play Repotown** (upstream "City"). Same-origin controls;
  reuse only phone's participant credential from sessionStorage. **Back to the presentation**
  → quizzes, votes and scores. Never serve presenter token or game server code to participants.
- Pipe claim/late join → `{ ch, open: true }`; release → `{ ch, closed: true }`.
  Room never interprets game frames.
- Replicated clients: `RepoTown.hostRoom(server, { room: CracktroRoom })`, `RepoTown.roomEndpoint({ url, token })`.
