# Local image assets

Follow [image direction](images.md) and the [safety checks](content-rules.md#image-safety)
before sourcing an image. Reuse an approved local file when possible. If the source,
permission or content is uncertain, use a native alternative. A generated illustration
cannot replace evidence.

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

## Validate and load

Use deck-relative PNG, JPEG or WebP files, no links, remote paths, query strings
or traversal. Budget **4 MiB per file, 24 MiB per deck, 4096 px per edge**. Size
for the largest displayed crop; avoid shipping unused resolution. Record actual
encoded `width` and `height` separately from the request. From the consuming repo:

```sh
node <skill>/build/cli.mjs --images
```

This offline step checks the manifest, approval fields, local files, byte limits,
SHA-256, format and header dimensions. It does not decode the pixels, verify legal
claims or detect every secret. Review both files and metadata manually. A missing
manifest is fine for legacy decks; `--images` explicitly requires one.

Load the generated `images.js` as an external script before the slide scripts.
It assigns `window.CracktroImages` with only `id`, `path`, `source`, `width`,
`height` and `alt` per asset. Never edit it by hand. In slide source append the
node returned by `window.CracktroDeck.image("night-depot", { width: 960, height: 540 })`.
Keep the automatic disclosure visible; do not paint a label into the pixels.
Regenerate after every manifest change and ship the local assets with the deck.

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
