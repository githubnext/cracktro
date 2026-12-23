---
keywords: image quality, rendered review, calibration, grading, integrated revision
---

# Image quality: review the rendered slide

Review each registered image on every slide using it, including titles,
dividers and simulation backgrounds. Grade independently of Story Rank;
neither grade offsets the other. Don't score absent images or require an
image review record for legacy decks without registered imagery.

## Check the integrated revision

1. Verify files against [provenance and rights](image-assets.md).
   Run `node <skill-dir>/verify/ci.mjs --serve` for manifest, hashes,
   metadata and browser projection. Provider success or `quality: approved`
   ≠ slide acceptance.
2. Run `node <skill-dir>/verify/slide.mjs <slide-id> --out .cracktro-work/shots --diagnose`.
   Check slide JSON `overflow.<theme>.images` per settled position:
   remote/unregistered sources, raw image/background bypasses, wrong IDs or
   decoded dimensions, missing alt, missing/clipped/undersized/covered
   **Made by AI** labels. Overflow opt-outs never waive disclosure.
3. Missing renders or independent reviewer → **blocked**. Supply reviewer
   exact light/dark renders, full-motion reveals, reduced/held states,
   band sequence, audience, intent, art direction and provenance.
   Inspect thumbnail → projection → full resolution. Exercise controls,
   re-entry and Back. Compare export. Reload offline. Verify art, captions
   and disclosures in reading view, print/PDF, shipped thumbnails and videos.
   Hit testing samples text, not pixels. Manually inspect masks, filters,
   canvas composites, letterforms, artifacts and transient collisions.
   Require slide-specific alt and intact argument without image.

## Calibrate before grading

Score each dimension **0–3**. **0** contradicts the point or fails outright;
**1** is the weak example or another substantial defect; **2** clearly works
but has a minor limitation; **3** is exemplary, as on the right. Name the
observable evidence, not the production effort or the prompt.

| Key / dimension | Weak (0–1) | Strong (3) |
|---|---|---|
| `relevance` · semantic relevance | Generic warehouse on a capacity slide | A queue visibly backs up at the only exit |
| `originality` · conceptual originality | Stock glowing gears | One parcel squeezed through an absurdly narrow gate makes the constraint memorable |
| `composition` | The exit falls outside the crop | Converging lines lead to the exit; deliberate space holds the title |
| `craft` · visual craft | Fused belts, garbled markings, blurry edges | Coherent perspective, precise silhouettes and clean edges at projection size |
| `hierarchy` · visual hierarchy | Every box competes with the headline | The jam reads first, then the live count |
| `narrative` · narrative contribution | Removing the scene changes nothing | The next reveal explains why extra sorters did not help |
| `consistency` · band direction | Unmotivated cut from ink to glossy 3D | Same depot, palette and geometry across changing viewpoints |
| `integration` · text and interaction | Controls cover the exit or vanish against clutter | Clear live labels and reachable controls stay aligned in every state |
| `integrity` · technical and factual integrity | Invented metrics or a fabricated screenshot presented as proof | Plausible mechanism, illustration distinct from authentic evidence, live data independently sourced |
| `accessibility` | Color-only distinction, vague alt, faint disclosure | Shape and text reinforce color; meaningful alt, readable disclosure and equivalent reduced view |

**Provisional pass:** equal weights, `100 × sum / 30 ≥ 80`, every score ≥2,
and **zero blockers**. Four 3s and six 2s just pass; nine 3s and one 1 fail.
Never average across assets, slides or reviewers to hide a defect.

Record any applicable blockers verbatim:

- `generic-ai-aesthetic`, `irrelevant-decoration`, `style-inconsistency`
- `corporate-safety-failure`, `unapproved-brand`, `missing-provenance`
- `missing-ai-disclosure`, `misleading-imagery`, `malformed-subject`
- `bad-crop`, `unreadable-overlay`

For example, a flawless invented product screenshot offered as real evidence
fails `misleading-imagery` even if visibly disclosed. Reject or replace unsafe
or misleading work. Otherwise name the failing step and smallest correction;
recrop, simplify the overlay, regenerate only when authorized, or switch to a
native diagram or typography. Rebuild and independently recheck all affected
uses. Resolve reviewer disagreement against the renders before approval.

## Record an independent decision

For each asset, keep this shape privately in the slide score's `imageReviews`
array (example values, not an approval):

```json
{
  "id": "depot",
  "producer": "artist-1",
  "reviewer": "band-editor-2",
  "rendered": ["light/002-queue-step-01.png", "dark/002-queue-step-01.png"],
  "scores": {
    "relevance": 3, "originality": 2, "composition": 3, "craft": 2,
    "hierarchy": 3, "narrative": 3, "consistency": 2, "integration": 2,
    "integrity": 2, "accessibility": 2
  },
  "blockers": [],
  "why": "The narrowing belt points at the queue on both themes; the counter and disclosure stay clear."
}
```

Run `node <skill-dir>/story/rank.mjs image --review review.json` on one
object (`-` for stdin). The JSON result reports `total`, `pass`, `errors`;
non-passing reviews exit 1. The tool validates the review, not the identity of
the judge or the contents of the cited files. The coordinator verifies both.
Use current `signals` records for [Story Rank](story-rank-procedure.md).
`rank` and `store` reject missing, duplicate or failing fresh image reviews;
`score --store --records records.json` applies the same gate. Keep the review
evidence in private scratch, not in the published deck.
