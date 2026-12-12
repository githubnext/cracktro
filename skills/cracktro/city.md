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
  people: [{ id, avatar: "mona" | "ducky", label, visits: [entityId, …] }],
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
  `renderer: "none"`, `select`, `focus`, `screen` and `onSelect`.
- Pure helpers run in Node: `normalize`, `layout`, `route`, `summarize`.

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

## Examples and tests

- `city/examples/`: a simulated repository (`#repo-city`) and a six-step pull
  request reviewed by Mona, Ducky and the Copilot code reviewer
  (`#pr-review`). Serve it with
  `node serve.mjs --dir city/examples --serve . --port 4329` from
  `skills/cracktro`.
- `node --test city/city.test.mjs` runs the data layer in Node.
- `node --test city/city.browser.test.mjs` needs Chrome or Chromium (see
  `perf.md`). It covers render, pick, rotate, theme, update and the no-WebGL
  fallback.
