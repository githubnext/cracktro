---
keywords: image generation, host adapter, preflight, capabilities, createImageSession
---

# Optional image generation

Generate only during **authoring**. Keep build, preview, playback,
verification and export independent of providers and network access.

## Preflight

[Choose the medium](images.md#choose-the-medium) before tool discovery.
Draw vector-style artwork directly in SVG. Generate only realistic renderings.

1. Read the consuming repository's `.github/cracktro.md` and the user's
   instructions **before tool discovery**. For slide artwork use `imageGeneration`
   (default `auto`); for [social thumbnails](setup-layout.md#favicon-and-social-card)
   use `thumbnailGeneration` (default `on`) instead. `off` for that use or a user
   opt-out ends the workflow, including deferred searches, MCP, templates,
   variations, reference conditioning, background removal and AI edits. Pass
   the restriction to children. Do not change it, suggest another service or
   install tools to get around it. Existing permitted local images can still
   be shown with their original provenance and disclosure.
2. Neither `auto` nor `on` is consent. Check publishing policy, provider terms,
   permission to generate, send each input and spend credits. If uncertain,
   keep the native composition. Inspect existing approved assets first:
   reuse, reposition or crop before commissioning another image.
3. Require a [written art brief](images.md#direct-the-shot) before calling any
   generator. Include purpose, subject, moment, medium, viewpoint, lighting,
   palette, focus, exclusions, live layers, safe areas, recurring details,
   allowed changes, target display size, intended uses, acceptance criteria
   and the native fallback. Keep the provider-facing version short, public
   and free of internal context. **Review the brief and every reference
   for [safety and rights](content-rules.md#image-safety) before sending.**
   Never upload confidential files, unreviewed captures or private prompts.
4. Agree a deck-wide spend cap, per-shot candidate count, time and byte
   limits before starting. One coordinator owns the ledger across sessions
   and children. Count rejected outputs, edits, variations and failed calls;
   never retry or switch providers automatically. Stop on refusal.

## Discover and match capabilities

Search by operation across host tools (including deferred) and configured,
authorized **MCP** servers. Check actual schema, size/output limits,
privacy terms and cost. Name/description ≠ authorization.
[asset-generator](asset-generator.md) → approved GitHub templates only.
Never install servers, fetch keys, modify MCP config or send prompts to
guessed endpoints.

| Need | What to verify before sending |
|---|---|
| Text-to-image | Subject, composition and exclusions fit a single static plate. Keep text, data, labels and controls native. |
| Reference conditioning or variation | Provider accepts the authorized input type and count. Lock a subject sheet: e.g. same blue parcel, seam, light direction and camera side. Change only distance on the return shot. Compare side by side; a repeated seed alone does not establish continuity. |
| Edit, inpainting, outpainting | Preserve the original. Specify protected features and editable region; verify mask polarity, alignment, edge bleed and output canvas. Inpaint only inside the mask; outpaint to gain quiet space, not to invent evidence beyond a documentary frame. |
| Transparent cutout | Require alpha-capable output; inspect edges on both light and dark. Reject painted checkerboards, opaque mattes and halos. |
| Quality, compression and variants | Check the provider's actual enums, units, count and billing. Start with one candidate. Request alternatives only for a named unresolved question; select one, never ship the contact sheet. |

Size for largest rectangle across steps, exports and zoom. 720×480 using
middle half-width → **at least 1440×480** before export scaling. Round up.
Pick closest supported aspect covering both dimensions. Preview crop; never
stretch. No fit → relayout. Verify decoded size, aspect, format, alpha and
bytes. Never upscale to pass minimum. Before regenerating try lossless
optimization, measured compression or smaller placement.

## Host adapter

Use the host's approved tools directly following the steps above, or import
`createImageSession` from `images/generate.mjs` in trusted authoring code.
No SDK or configuration is required by Cracktro. For example, with the host's
`discover` and independent `review` callbacks:

```js
const generate = createImageSession({ root, discover, review, budget: 2, timeout: 60_000 });
const result = await generate({
  id: "depot", slides: ["opening", "return"], display: { width: 960, height: 540 },
  brief: "Orient the route. Wide ink depot at dusk, amber lamp left, two gates right. Quiet left third for live copy. No words, logos or people.",
  alt: "Two gates connected by an empty conveyor", approved: true
});
```

`root` is the consuming repository. `approved: true` attests to completed
preflight, **not** output approval. Never derive it from deck or client data.
Set `imageGeneration: "off"` on a request for a user veto. The session
re-reads the layout. `display` is the stage frame. `minimum: {width,height}`
sets a separate source-pixel floor, defaulting to the frame. Set `aspect`
to a width/height ratio (e.g. `16/9`) to require that shape; optional `width`
and `height` target a larger raster. Inspect the negotiated size; a candidate
whose pixels disagree is rejected. Files are named by SHA-256; for a duplicate
use the returned existing ID rather than registering a second copy. `operation` is
`generate` (default), `variation`, `edit`, `inpaint`, `outpaint` or `brand`.
`references` contains verified local manifest IDs, original first and mask
second for inpainting. Describe edits in `transformations`. Optional
`transparent`, `format` (`png`, `jpeg`, `webp`), `quality` (`low`, `medium`,
`high`), `compression` (0–100) and `candidates` (default 1) must be supported.

- `discover(options, signal)` receives technical options only. Return nothing
  if unavailable, or `{ generator, model, capabilities, run }`. Declare
  `capabilities.operations`, `sizes` (array of `{width,height}`; omit for
  arbitrary dimensions), `maxWidth`, `maxHeight`, `maxReferences`,
  `maxCandidates`, `transparent`, `formats`, `qualities` and `compression`
  as supported. `run(job, signal)` receives negotiated dimensions, numeric
  `aspect`, sanitized `brief` and `references` as byte buffers. Return one
  `{ bytes, mimeType }` per requested candidate in an array.
- For a connected MCP client use `discover: mcpProvider(client, { tool, model,
  capabilities, inputs })`. It pages `listTools` after the gate, finds the
  approved tool, and calls `inputs(inputSchema, job)` to map only reviewed
  fields to the live schema. Return nothing on mismatch. `callTool` must
  return inline MCP image blocks. Never follow result URLs, execute content
  or accept arbitrary paths. Providers with different contracts need their
  own reviewed host adapter.
- `review({bytes, width, height, format, brief, requested})` must decode and
  inspect the actual candidate, repeat the safety check and independently
  check [quality](image-quality.md), including crop, continuity, artefacts and
  unauthorized content. Return nothing to reject, or `{ safety: "approved",
  quality: "approved", origin, rights }` for the selected candidate. Neither
  header validation nor a provider's safety flag substitutes for review.
- Defaults: `budget: 3` candidates per session, `timeout: 90000` ms per
  discovery or generation, `byteLimit: 4194304` per file, maximum 4096 px
  per edge. Pass only the remaining approved allowance when restarting.
  Serialize requests. No background work or retries.

`created` saves the selected local file and [manifest](image-assets.md).
`reused` returns a verified match by stable ID and adds slide uses without a
provider call. Use a new ID for a new shot. `fallback` means keep the planned
native version and report the reason, not a blank panel or mock result.
Fix invalid existing manifests before continuing. Regenerate local metadata,
show **Made by AI** for generated and AI-edited images, and review the final
slide in context. Keep credentials, raw responses and rejected candidates out
of the deck.
