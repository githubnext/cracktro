# Repository city

`engine/city.js` (`CracktroCity`) draws one repository's state as an isometric
WebGL "sim city": issues are houses, pull requests are towers, Actions runs are
factories, agentic workflows are labs, and the default branch is the town hall.
Mona (maintainer) and Ducky (contributor) walk between the lots they work on.
Human and agent hand-offs glide along the roads as packets.

Use it when a slide shows the live shape of a repository and who or what is
working on it. A list or table is better for exact numbers, and `graph.md` is
better for large connection networks.

## Loading

The module is optional. A scaffolded deck copies `city.js` only when a deck
source mentions `CracktroCity` or `city.js`. Load it lazily, like the starter's
`deck/feature-city.js`:

- A neighbouring slide injects `<script src="city.js">`.
- The slide builds the viewer on `enter` and cancels it on `leave`.

The mascot pictures resolve relative to `city.js`
(`assets/avatars/mona.jpg`, `ducky.jpg`). Pass `assets` to override that base.

## Data

Every field except the ids is optional. The town hall's id is always `"branch"`
(`CracktroCity.HALL`). Unknown states, engines, avatars or flow ends throw with
a message that names the field.

```js
{
  name: "octo-org/repo",
  branch: { name: "main", status: "success" | "failure" | "running" | "pending" },
  issues: [{ id, title, state: "open" | "closed", assignee, labels }],
  pulls: [{ id, title, state: "draft" | "open" | "merged" | "closed", size, // lines changed: tower height
            checks: "success" | "failure" | "running" | "pending",
            review: "approved" | "changes" | "pending", author, closes }],
  runs: [{ id, name, status: "queued" | "running" | "success" | "failure" | "cancelled", for }],
  agents: [{ id, name, engine: "copilot" | "claude" | "codex" | "pi" | "agy",
             status: "idle" | "running" | "success" | "failure", for }],
  people: [{ id, avatar: "mona" | "ducky", label, visits: [entityId, …],
            script }],                    // optional NPC script name, see "NPC scripts"
  flows: [{ from, to, label, active }],
  events: [{ text, time }],               // the advisor ticker, oldest first
}
```

Label synthetic data as synthetic, both in event text and on the slide. Feed
real data from `gh` (issues, PRs, check runs and workflow runs). Keep people to
the mascots, mapping maintainer to Mona and contributor to Ducky, and never put
real people's pictures in the city.

## API

- `CracktroCity.slide({ id, data, title, embed, group, notes, reading })`
  returns `{ el, viewer, enter, leave, destroy }`. `data` is an object, or a
  function that is read again on every `enter`. `embed: true` returns a `div`
  to place inside your own slide. Without it, `slide` returns a full `section`.
- `CracktroCity.view(container, data, options)` returns a viewer with:
  - `update(data)`: animates births and state changes.
  - `select(id)`, `focus(id)`, `fit()`, `rotate(steps)`, `zoom(factor)`.
  - `pause()`, `fullscreen(on)`, `pick(x, y)`.
  - `locate(id)`: canvas-internal pixels. Scale by
    `rect.width / canvas.clientWidth` for client coordinates.
  - `camera()`, `stats()`, `snapshot()`, `cancel()`, `resume()`, `destroy()`.

  Its options are `label`, `motion: false`, `active`, `paused`, `assets`,
  `renderer: "none"`, `select`, `focus`, `screen`, `onSelect`, `game` and
  `map`. Pass a map either inside `game` or as `map`, not both.
  `viewer.world` is the running game world.
- `CracktroCity.slide` accepts `game` and `map` as well and passes them to the
  viewer.
- Pure helpers run in Node: `normalize`, `layout`, `route`, `summarize`,
  `defineMap`, `defineGame` and `createWorld`. `CracktroCity.scripts` lists the
  built-in script names.

Keyboard, once the map has focus:

| Key | Action |
| --- | --- |
| `+` / `-` | Zoom |
| `0` | Fit |
| `R` | Rotate |
| `[` / `]` | Step through buildings |
| `P` | Pause |
| `F` | Full screen |
| `Escape` | Leave full screen |

The building list gives keyboard and screen-reader access to every lot. Without
WebGL the city falls back to the HUD and that list.

## Engine

The city is a small simulation engine with a renderer on top. Its design
follows common sim-game patterns:

- **Fixed-timestep world.** `createWorld(data, game)` steps the simulation at
  `game.step` seconds (default 1/30). `advance(dt)` adds real time to an
  accumulator. It runs at most 8 steps per frame and caps a frame at 0.25 s.
  It returns the interpolation `alpha` that the renderer uses between the
  previous and current positions. A world needs no DOM, so it runs in Node
  tests.
- **Deterministic.** All randomness comes from a seeded generator (`game.seed`,
  which defaults to the repository name). The same data, game and seed produce
  the same `snapshot()`.
- **Event queue.** `world.emit(type, detail)` queues an event. Events reach
  listeners (`world.on(type | "*", fn)`, which returns an unsubscribe
  function) and scripts on the next step. `world.update(data)` diffs the
  repository and emits these events:
  - `entity:added` and `entity:removed`, with `{ id, kind }`
  - `entity:changed`, with `{ id, kind, changed, previous }`

  The world also emits:
  - `npc:spawned` and `npc:despawned`
  - `npc:arrived`, with `{ id, lot }`
  - `npc:said`
  - `npc:error`
- **Systems.** `game.systems` is a list of `(world, dt)` functions run on every
  step, before scripts.
- **Data-driven content.** Maps are ASCII grids. Building kinds are prefabs in
  the renderer's registry (`engine/city/render/buildings.js`), with a static
  structure and per-frame effects.

Each step does the following, in order:

1. Remember positions for interpolation.
2. Dispatch queued events.
3. Run systems.
4. Run script `update` hooks.
5. Resume coroutines.
6. Move walkers.
7. Expire speech bubbles.

The `world` object exposes:

- `model`, `plan`, `game`, `time`, `frame`, `alpha`, `npcs` and `errors`.
- `npc(id)`, `random()`, `step()`, `advance(dt)`, `update(data)`, `on`, `emit`
  and `snapshot()`.

## Maps

A map is a grid of characters with one character per city block. The town
hall's block is `H`. The other blocks hold buildings of a zoned kind, terrain,
or open space that any kind may fill.

```js
CracktroCity.defineMap({
  grid: `
    ~~~~~~
    .ii*pp
    *=H==*
    .aa*rr
  `,
  legend: { "#": "pull" },                 // optional extra or replacement tiles
  districts: { pull: "Review row" },       // optional district captions
  ring: 2,                                 // optional margin of blocks drawn around the city, 0-4 (default 1)
})
```

The default legend is:

| Tile | Block |
| --- | --- |
| `H` | Town hall |
| `i` | Issues |
| `p` | Pull requests |
| `r` | Actions runs |
| `a` | Agentic workflows |
| `*` | Park |
| `~` | Water |
| `=` | Plaza |
| `.` | Open |

The layout fills zoned blocks first and never builds on terrain. A kind without
a zoned block, or whose zoned blocks are full, takes the nearest free block, so
the city keeps growing past the drawn map.
Lots stay where they are across updates. A grid is at most 64 by 64. Errors
name the row and column of a bad tile.

## NPC scripts

Each person is an NPC driven by a JavaScript script. A person runs, in order of
precedence:

1. `person.script` from the data.
2. `game.cast[person.id]`.
3. `game.defaultScript`, which defaults to `"patrol"`.

Use `cast` when the data comes from `gh` and should stay free of behavior.

The built-in scripts are:

- `patrol`: loop through `visits`, starting from the town hall.
- `wander`: stroll between random buildings.
- `idle`: stand at the first visited lot.

A game script with the same name replaces a built-in one.

```js
const game = CracktroCity.defineGame({
  seed: "demo",
  map: { grid: "…" },
  cast: { mona: "reviewer" },
  scripts: {
    // A generator is a coroutine: yield to wait without blocking the frame.
    *reviewer(npc, api) {
      for (;;) {
        const pr = api.pick(api.find({ kind: "pull", state: "open" }));
        if (pr) {
          yield api.walkTo(pr.id);
          api.say(pr.checks === "failure" ? "Checks are red" : "LGTM");
          yield 1.5;
        }
        yield api.walkTo("branch");
      }
    },
    // A hooks object reacts to events.
    greeter: {
      init(npc, api) { api.place("branch"); },
      update(npc, api, dt) {},
      on: { "entity:added"(npc, event, api) { api.say(`Welcome ${event.id}`); } },
      *run(npc, api) {},                    // optional coroutine
    },
  },
});
CracktroCity.slide({ id: "city", data, game });
```

A generator can yield the following:

- Nothing, to resume on the next step.
- A number of seconds to wait.
- `api.wait(seconds)`.
- `api.walkTo(lotId)`, which resolves to `true` on arrival.
- `api.waitFor(type, filter)`, which resolves to the event.
- `api.until(() => condition)`.

The `api` object provides:

- `self`, `world`, `time` and `memory`.
- Movement: `place(lotId | { x, z })`, `walkTo`, `stop()` and `speed(value)`.
- Speech: `say(text, seconds)`.
- Events: `emit(type, detail)`.
- Queries: `get(id)`, `find(filter | fn)`, `lot(id)` and `npcs()`.
- Seeded randomness: `random()`, `pick(list)` and `chance(p)`.

Scripts are trusted deck code and are not sandboxed. Load only scripts you
wrote or reviewed. A script that throws stops only its own NPC. The world sets
`npc.error`, adds the error to `world.errors` and emits `npc:error`, and the
tooltip shows the error. A system that throws is disabled the same way.

## Theme

The city reads the deck's tokens: `--ui-bg`, `--ui-fg`, `--ui-hi`,
`--ui-line`, `--ui-accent`, `--sans` and `--mono`. It redraws when the skin
changes.

Override per deck or skin with these variables:

- Surfaces: `--city-bg`, `--city-fg`, `--city-line`, `--city-accent`,
  `--city-ground`, `--city-road`, `--city-building`, `--city-roof`,
  `--city-park`.
- State colours: `--city-ok`, `--city-open`, `--city-done`, `--city-run`,
  `--city-fail`, `--city-warn`, `--city-info`, `--city-agent`, `--city-idle`.

The defaults are GitHub Primer state colours: green open, purple merged or
closed, red failing, amber running and gray draft. Buildings carry the matching
Octicon.

## Source layout

`engine/city.js` is generated. Edit the modules under `engine/city/`, then run
`node city/build.mjs` from `skills/cracktro` to rebuild the bundle.
`node city/build.mjs --check` fails when the bundle is stale. The modules are
CommonJS with relative `require`s only:

| Module | Owns |
| --- | --- |
| `util.js`, `catalog.js`, `octicons.js` | Helpers, vocabularies, limits and icons |
| `model.js` | Data validation and summary |
| `map.js` | Map grids, legend and terrain |
| `layout.js` | Lots, blocks, roads and routing |
| `world.js`, `scripts.js` | Game loop, events, systems and NPC scripts |
| `render/` | Theme tokens, mesh builders, shaders and sign atlas, and building prefabs |
| `view.js`, `slide.js`, `index.js` | Viewer (WebGL, HUD and input), slide wrapper and public API |

## Examples and tests

- `city/examples/`: a simulated repository (`#repo-city`) and a six-step pull
  request reviewed by Mona, Ducky and the Copilot code reviewer
  (`#pr-review`). Serve it with
  `node serve.mjs --dir city/examples --serve . --port 4329` from
  `skills/cracktro`.
- `node --test city/city.test.mjs city/engine.test.mjs` runs the data layer,
  maps, world loop, scripts and bundle freshness in Node.
- `node --test city/city.browser.test.mjs` needs Chrome or Chromium (see
  `perf.md`). It covers render, pick, rotate, theme, update and the no-WebGL
  fallback.
