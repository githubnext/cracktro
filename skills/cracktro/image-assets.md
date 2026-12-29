---
keywords: image assets, local files, validation, provenance, historical images, thumbnails, image licensing, fullscreen dialog, image carousel
---

# Local image assets

Follow [image direction](images.md) and the [safety checks](content-rules.md#image-safety)
before sourcing. Prefer approved local files. If source, permission or content
is uncertain, draw natively. Never substitute generated art for evidence.

## Record the final file

Keep `images.json` at the deck root. Its only key is `assets`, an array with one
record per approved file. Reuse the same ID across slides and crops. Keep rejected
variants and raw tool logs out of the deck. Treat **the whole manifest as public**:
no secrets, private materials, personal details, full prompts, signed URLs or
unreviewed tool metadata. Use a short, publishable brief and stable reference IDs.

```json
{
  "assets": [{
    "id": "night-depot",
    "path": "assets/images/night-depot.webp",
    "sha256": "<lowercase SHA-256 of the final local file>",
    "source": "generated",
    "origin": "Original illustration commissioned for the depot sequence",
    "rights": "Provider terms permit editing and redistribution in this deck",
    "generator": "<tool name>",
    "model": "<model version>",
    "brief": "Wide ink depot, empty belt, two gates on the right, quiet left third",
    "references": [],
    "requested": { "width": 1536, "height": 1024 },
    "width": 1536,
    "height": 864,
    "transformations": ["Crop to 16:9", "Encode as WebP"],
    "safety": "approved",
    "quality": "approved",
    "slides": ["night-shift", "bottleneck"],
    "alt": "An empty conveyor passes through two gates at a night depot."
  }]
}
```

Replace placeholders with verified values; never copy an example approval. `origin`
identifies the original source; `rights` states the permission or license and any
obligations. Include required credit where the audience can see it. Record references
and transformations in order as arrays of strings, `[]` when none. Clear the rights
of every input, including references. Use lowercase hyphenated IDs and list every
consuming slide ID without `#`. Write meaningful alt text for the image's purpose.

| `source` | Record | Runtime disclosure |
|---|---|---|
| `authentic` | Authorized original; ordinary crop, resize or re-encoding retains this source. Omit `generator`, `model`, `brief` and `requested` when inapplicable. | No AI label |
| `generated` | Tool, model, sanitized brief, references and requested pixel dimensions. | **Made by AI** |
| `ai-edited` | Same as generated, plus identify the original in `references` and describe the edits in `transformations`, including generative fill or extension. | **Made by AI** |

`safety` confirms both input and output review. `quality` independently confirms
the selected file meets its brief at the intended size. Neither substitutes for
[reviewing the rendered slide](image-quality.md). A changed file needs fresh
review, a new hash, actual dimensions and updated transformations.

## Historical images

For a painting, map or artifact photograph, give the `authentic` asset the
same ID as its [bibliography entry](bibliography.md#historical-image-credits).
List every consuming slide in `slides` and add a `display: historical`
attribution to each. No manual `image()` call is needed. Verify reproduction
rights for the scan itself, not just the depicted object. Record the source
edition, exact file and rights record, including territorial limits. Distinguish
later reconstructions and comparisons from eyewitness evidence.

The thumbnail button opens an uncropped, full-screen dialog with the image's
alt text, credit, rights note, source and bibliography links. Tab stays in the
dialog; Escape or Close returns focus to the opener. Multiple historical
attributions on a slide add previous/next controls; each image retains its
own credit, note and links. Escape is handled before
the browser's default action when the browser delivers the key to the dialog;
some browsers reserve Escape for exiting fullscreen. Keep the separate source
link visible. Reposition `.cr-historical` in slide CSS to clear controls and
text at every reveal, and translate the alt text and notes in localized decks.

## Validate and load

Deck-relative PNG, JPEG or WebP only. No links, remote paths, queries or
traversal. Limits: **4 MiB per file, 24 MiB per deck, 4096 px per edge**.
Size for largest displayed crop. Record encoded `width` and `height`
separately from request. From consuming repo:

```sh
node <skill>/build/cli.mjs --images
```

Offline checks: manifest, approvals, local files, bytes, SHA-256, format,
header dimensions. No pixel decoding, legal verification or exhaustive secret
detection. Review files and metadata manually. Manifest optional for legacy
decks; mandatory with `--images`.

Keep the `images.js` tag before slide scripts. Preview and staging generate it
from `images.json`; do not commit or hand-edit it.
For a legacy deck that still has `images.js`, `--images` refreshes that file;
run `migrate-data.mjs --dir <deck> --write` to remove the matching projection.
`window.CracktroImages`: `id`, `path`, `source`, `width`, `height`, `alt` only.
Append `window.CracktroDeck.image("night-depot", { width: 960, height: 540 })`
node. Keep automatic disclosure visible; never bake into pixels.
Stage after every manifest change and ship the local assets with the deck.

For one coherent AI scene only, pass static `layers` in paint order. Each has
its own registered asset, alt and crop; `x` and `y` are stage pixels relative
to the base. The engine owns one **Made by AI** label for the whole scene.
Place authentic photos, live readouts, controls and evidence separately.

```js
const scene = window.CracktroDeck.image("depot", {
  width: 900, height: 600,
  layers: [{ id: "parcel", x: 510, y: 215, width: 60, height: 60, fit: "contain" }]
});
```
