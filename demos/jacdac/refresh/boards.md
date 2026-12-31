# Jacdac board models

The opener uses two **historical**, pre-EC30 designs from the
[Jacdac DDK](https://github.com/jacdac/jacdac-ddk/tree/beb02fb2ae1896c27720bb116d2c19c4faeaf682/electronics/deprecated_form_factor/altium_deprecated/module-reference-designs).
They are not current manufacturing recommendations or models of the catalog
products shown in the service-swap exercise.

- `JacdacMicroBitShieldLP 29-0.6` is the adapter, not the BBC micro:bit.
- `JacdacButton 10-1.4` includes a `BOM (complete design)` workbook identifying
  U2 as PMS150C-U6. Its `Pick Place` CSV locates U2 at (2.3951, 10.2) mm on
  the bottom layer. U1 is a regulator. The [PADAUK requirements](https://github.com/jacdac/jacdac-padauk/blob/5d336ae0a0857a81262551efb8a1bb807de70008/README.md#requirements)
  give the PMS150C 64 bytes of RAM. The [button firmware](https://github.com/jacdac/jacdac-padauk/blob/5d336ae0a0857a81262551efb8a1bb807de70008/jm-button-10-1.3/main.asm)
  targets that chip on an earlier revision; the animation is not a firmware test.

The [DDK legal notices](https://github.com/jacdac/jacdac-ddk/blob/beb02fb2ae1896c27720bb116d2c19c4faeaf682/README.md#legal-notices)
assign hardware designs to [CERN-OHL-P-2.0](../public/third-party/LICENSE-HARDWARE),
not the code or documentation licenses. Keep that license and the dated
modification notice in `boards.json` with the meshes. Jacdac DDK contributors
provided the originals. The converted boards are centered, tessellated,
rounded to 0.001 mm, grouped by display color and shown at different scales.
Gold marks U2; it does not describe the package finish.

To reproduce, download each directory's `Export3D/<directory name>.step`
into the same scratch directory, retaining the file names. From the repo root:

```sh
npm install --prefix "$SCRATCH" --ignore-scripts --no-save occt-import-js@0.0.23
node demos/jacdac/refresh/boards.mjs "$SCRATCH"
```

The converter checks the pinned SHA-256 digests. For a new revision, check
the license, BOM and placements again, update the bounds and change notice,
then verify both faces and the chip pointer in Chromium. No CAD importer
ships in the browser.
