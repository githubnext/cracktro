# Repository city

`engine/city.js` (`CracktroCity`) draws one repository's state as an isometric
WebGL "sim city": issues are houses, pull requests are towers, Actions runs are
factories, agentic workflows are agent factories, and the default branch is the town hall.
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
  host: "https://github.com",             // optional GitHub Enterprise host, or false for no links
  branch: { name: "main", status: "success" | "failure" | "running" | "pending" },
  issues: [{ id, number, repo, title, state: "open" | "closed", assignee, labels, url }],
  pulls: [{ id, number, repo, title, state: "draft" | "open" | "merged" | "closed", size, // lines changed: tower height
            checks: "success" | "failure" | "running" | "pending",
            review: "approved" | "changes" | "pending", author, closes, url }],
  runs: [{ id, number, repo, name, status: "queued" | "running" | "success" | "failure" | "cancelled", for, url }],
  agents: [{ id, number, repo, name, engine: "copilot" | "claude" | "codex" | "pi" | "agy",
             status: "idle" | "running" | "success" | "failure", for, url,
             workflow: { on, tools, outputs, prompt } }], // optional, see "Agentic workflows"
  people: [{ id, avatar: "mona" | "ducky", label, visits: [entityId, …],
            script }],                    // optional NPC script name, see "NPC scripts"
  flows: [{ from, to, label, active }],
  events: [{ text, time }],               // the advisor ticker, oldest first
}
```

### GitHub references

`number` is the real issue, pull request or Actions run number (the run id
for runs and agents). `repo` names another repository (`"owner/name"`) for
cross-repository items. When `name` looks like `owner/name`, the city derives
each item's `url` on `host`: `/issues/N`, `/pull/N`, `/actions/runs/N`, and
`/tree/<branch>` for the town hall. An explicit `url` wins, and `host: false`
turns derived links off.

Wherever the data, a map or a script names a building, it accepts an id or a
GitHub reference:

- `"#12"`: issue or pull request 12 in this repository.
- `"owner/name#12"`: the same number in another repository.
- An issue, pull request or Actions run URL, or the repository URL for the town
  hall.

That covers `closes`, `for`, `visits`, flow ends, map pins, `select`, `focus`,
`locate` and the script `api`. Two items with the same reference throw.
`CracktroCity.parseRef(ref)` and `CracktroCity.resolveRef(model, ref)` expose
the parser and resolver.

The tooltip and building list show each item's reference. The toolbar links
to the selected item on GitHub, or to the repository when nothing is selected,
and `O` opens the selection in a new tab. Pass `links: false` to the viewer to
hide the links.

Label synthetic data as synthetic, both in event text and on the slide. Feed
real data from `gh` (issues, PRs, check runs and workflow runs). Keep people to
the mascots, mapping maintainer to Mona and contributor to Ducky, and never put
real people's pictures in the city.

## Agentic workflows

Every agent is an agent factory that runs one agentic workflow. Its optional
`workflow` describes that workflow; the default is a manual run that adds a
comment. The blocks match [gh-aw](https://github.github.com/gh-aw/):

| Field | Values |
| --- | --- |
| `on` (one trigger) | `issues`, `pull_request`, `issue_comment`, `schedule`, `workflow_dispatch`, `push` |
| `tools` (up to 6) | `github`, `edit`, `bash`, `web-fetch`, `web-search`, `cache-memory` |
| `outputs` (up to 5 safe outputs) | `create-issue`, `add-comment`, `create-pull-request`, `add-labels`, `close-issue` |
| `prompt` | The markdown body, up to 2,000 characters |

The factory's 3D model shows the workflow. The intake on its side carries the
trigger's Octicon, one roof unit stands for each tool, and one loading dock
per safe output carries that output's Octicon. When a run applies a safe
output, a parcel travels along the road to the building it changed.

The world simulates the workflows; the semantics are kept simple for now:

- A new issue fires `issues`, a new pull request fires `pull_request`, a merged
  pull request fires `push`, a comment from another workflow fires
  `issue_comment` (at most three hops), and `schedule` fires about every 20
  seconds of world time.
- A run takes a few seconds, longer with more tools. It then applies its safe
  outputs to the target issue or pull request: it opens issues or pull requests,
  adds the `agentic-workflow` label or a comment, or closes the issue.
- Issues and pull requests that a workflow created, factories added with
  `addWorkflow`, and specs set with `setWorkflow` survive later `update(data)`
  calls that do not mention them.

The world adds:

- `setWorkflow(id, spec)`, `addWorkflow(spec, { name, engine })` (returns the
  new id), `dispatch(id, target)` (queues a manual run) and
  `workflowStatus(id)` (`{ running, queued, until, target }`).
- `version`, which increments on every data change.
- The events `workflow:triggered`, `workflow:output`, `workflow:completed` and
  `workflow:changed`.

`CracktroCity.defineWorkflow(spec)` validates a spec, `toMarkdown(agent)`
exports the gh-aw workflow file, and `toState(model)` turns a model back into
data.

### Crafting table

Clicking an agent factory (or pressing `Enter` on it in the building list, or
the toolbar's **+ Workflow** button) opens its crafting table. Octicon blocks
from the inventory go into a 3×3 grid: one trigger (WHEN), tools (DO),
ingredients such as the prompt (WITH), and safe outputs (THEN). Click or drag
a block into the grid to add it, and click or drag it back to remove it.
Picking another trigger swaps it. The result slot runs the workflow, the
footer copies the gh-aw markdown, and `Escape` closes the table.

The table uses the viewer's theme tokens. Richer ingredients such as RAG join
the `INGREDIENTS` list in `engine/city/editor.js`.

## API

- `CracktroCity.slide({ id, data, title, embed, backdrop, inset, group, notes, reading })`
  returns `{ el, viewer, backdrop, enter, leave, destroy }`. `data` is an object, or a
  function that is read again on every `enter`. `embed: true` returns a `div`
  to place inside your own slide. Without it, `slide` returns a full `section`.
- `backdrop: true` runs the city full window, behind the slide's own content,
  like the graph's `screen` layer. While the slide is active, the viewer moves
  to a fixed `.ccity-screen` layer (`data-city` is the slide id) just before the
  deck's stage and above its animated background. The stage and slide let
  pointer events through to the city, so the header and captions float over it
  and stay readable. In that layer only the camera toolbar shows, at the top
  right; the title, vital signs, legend, ticker and full-screen button are
  hidden, and `F` still opens the full HUD in full screen. Leaving the slide
  puts the viewer back, so overviews, print and thumbnails keep the in-slide
  copy. Outside a deck stage it does nothing, and `slide.backdrop` reports
  whether the city is in the layer. The starter's `#feature-city` slide uses it.
- `inset: { top, bottom }`, or a function of the canvas's client rect that
  returns it, is the screen bands (CSS px) that your slide content covers.
  `fit()` frames the city between them; full screen ignores them.
- `CracktroCity.view(container, data, options)` returns a viewer with:
  - `update(data)`: animates births and state changes.
  - `select(ref)`, `focus(ref)`, `fit()`, `rotate(steps)`, `zoom(factor)`,
    where `ref` is an id or a GitHub reference.
  - `open()`: opens the selection on GitHub; returns `false` without a link.
  - `pause()`, `fullscreen(on)`, `pick(x, y)`.
  - `locate(id)`: canvas-internal pixels. Scale by
    `rect.width / canvas.clientWidth` for client coordinates.
  - `camera()`, `stats()`, `snapshot()`, `cancel()`, `resume()`, `destroy()`.
  - `editWorkflow(ref)`, `closeEditor()` and `editing()` (the open agent id or
    `null`).

  Its options are `label`, `motion: false`, `active`, `paused`, `assets`,
  `renderer: "none"`, `select`, `focus`, `screen`, `inset`, `onSelect`, `links`,
  `editor: false` (no crafting table), `onWorkflow(agent, spec)`, `game` and
  `map`. Pass a map either inside `game` or as `map`, not both.
  `viewer.world` is the running game world.
- `CracktroCity.slide` accepts `game` and `map` as well and passes them to the
  viewer.
- Pure helpers run in Node: `normalize`, `layout`, `route`, `summarize`,
  `defineMap`, `defineGame`, `createWorld`, `parseRef`, `resolveRef`,
  `defineWorkflow`, `toMarkdown` and `toState`.
  `CracktroCity.scripts` lists the
  built-in script names.

Keyboard, once the map has focus:

| Key | Action |
| --- | --- |
| `+` / `-` | Zoom |
| `0` | Fit |
| `R` | Rotate |
| `[` / `]` | Step through buildings |
| `O` | Open the selection on GitHub |
| `P` | Pause |
| `F` | Full screen (the ⛶ toolbar button) |
| `Enter` | Focus the selection; on an agent factory, open its crafting table |
| `Escape` | Close the crafting table, else leave full screen |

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
- `npc(id)`, `resolve(ref)`, `random()`, `step()`, `advance(dt)`,
  `update(data)`, `on`, `emit` and `snapshot()`.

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
  pins: { 1: "#42", 2: ["#7", "#9"] },     // optional blocks reserved for specific items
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

A pin character reserves its block for up to four GitHub references or ids,
so a real issue or pull request always stands on the same spot. The first
resolved item sets the block's kind. Items of another kind, or ones already
pinned, use the normal layout. No other building may use a pinned block, and a
pin whose item is missing leaves its block empty. Pin characters cannot reuse
legend tiles.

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
- Movement: `place(ref | { x, z })`, `walkTo(ref)`, `stop()` and
  `speed(value)`.
- Speech: `say(text, seconds)`.
- Events: `emit(type, detail)`.
- Queries: `get(ref)`, `find(filter | fn)`, `lot(ref)` and `npcs()`.
  A `ref` is an id or a GitHub reference such as `"#12"`.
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
| `model.js`, `refs.js` | Data validation, summary and GitHub references |
| `map.js` | Map grids, legend, pins and terrain |
| `layout.js` | Lots, blocks, roads and routing |
| `world.js`, `scripts.js` | Game loop, events, systems and NPC scripts |
| `workflow.js` | Agentic workflow specs, gh-aw export and the workflow simulation |
| `render/` | Theme tokens, mesh builders, shaders and sign atlas, and building prefabs |
| `view.js`, `editor.js`, `slide.js`, `index.js` | Viewer (WebGL, HUD and input), crafting-table workflow editor, slide wrapper and public API |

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
  fallback, and the GitHub link and `O` key.
