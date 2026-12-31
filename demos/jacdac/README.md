# A Distributed System in 64 Bytes

From the repository root, run `node skills/cracktro/workspace.mjs preview demos/jacdac`.
The virtual bench needs no hardware or network after loading the deck. On
**Digital twins**, set the virtual thermometers to different values and read
again after swapping to show that the same client works with either one. To try the
physical path, connect a supported Jacdac USB bridge from the **Digital twins**
slide in a WebUSB-capable browser on HTTPS or localhost. This connects only after
the browser's device picker grants permission. Use **Disconnect USB** to return
to the virtual bus; a browser reload resets the whole bench.

On the opener, **Flip the module** exposes the button's processor beside
its RAM grid. See [board provenance and conversion](refresh/boards.md).
On **Virtual electronics**, read once, warm the air, and read again to replace
the frozen sample. **Swap boards** changes the catalog illustration, not the
virtual bus. In **Wire budget**, pause reports to isolate the recurring cost
of discovery. Resume restores the most recent nonzero report rate.

On **Advertisements & binding**, choose **Show message routes** and **Connect
all four**. Read, swap, then read again: the temperature report changes source.
Press the button and switch the lamp to compare an incoming event with an
outgoing write. Gold marks the last matching virtual packet, not an automatic
link from a sensor to an actuator. Unbound paths disappear. The map uses the
same bench as the handoff and omits USB endpoints.

The **Open lab** shows an illustrative handoff if no thermometer is connected.
The first live connection replaces both example IDs. Connect both
thermometers, unplug the bound one and compare the device IDs. The disconnected
socket retains its last address for comparison. **Open full bench** exposes the
same running devices, writes, events and packet tools; **Show role switch**
returns to the experiment without resetting them.

The bench shares a single JDOM bus between slides. Built-in `jacdac-ts` servers
provide button, light bulb, and thermometer behavior; JDOM decodes packets,
manages devices and binds application roles. The trace shows up to 120 logical
packets with each serialized as a standalone frame. While a packet button has
focus, incoming traffic does not change the choices under the keyboard. Select
a packet to keep inspecting it after focus moves or new packets arrive. A
temperature read waits for a new report from the bound service and does not
display cached data as a fresh response. The counters count frames and bytes
seen by JDOM, including host background advertisements. The trace does not show
electrical wire timing. The PADAUK view illustrates firmware state transitions;
the separate Cracktro worker estimates offered wire load from
[published data and assumptions](refresh/wire-budget.md).

## Maintenance

The local `public/third-party/jacdac.mjs` comes from `jacdac-ts@1.33.7` (MIT),
including its official catalog assets (see the adjacent specification license).
For a version update, run `npm pack jacdac-ts@1.33.7` in a scratch directory,
extract the archive, and run:

```sh
npx --yes esbuild@0.27.0 package/dist/jacdac.mjs --minify --legal-comments=inline --supported:template-literal=false --outfile=jacdac.mjs
```

Replace the vendored module and copy both upstream license files (trailing
spaces removed from the specification license). The npm
package integrity is `sha512-AnP3BQImC7RdqtBRp8fpd9wmwYeZM7Evl7A/Qfr8aylU7XNCyTUmoGvAS6vchg+ED83K7U/HCZKMp9uhwPQCxg==`.
Refresh each diagram after editing its source. For the routing graph keep
the channel names in sync with `public/deck/discover.js`; match the bound
device ID, service index and packet kind before highlighting an edge.

```sh
node skills/cracktro/diagram/cli.mjs compile demos/jacdac/services.diagram.json --strict --out demos/jacdac/public/services.scene.json
node skills/cracktro/diagram/cli.mjs compile demos/jacdac/routes.diagram.json --strict --out demos/jacdac/public/routes.scene.json
node --test demos/jacdac/bench.test.mjs
node --test demos/jacdac/interaction.browser.test.mjs
```
