---
keywords: content rules, editorial, wording, image safety, copywriting
---

# Cracktro content rules

Public text/data/people/images/links → check `.github/cracktro.md` first.
Host people mode, integrations and publishing policy override. Exceptions in
[github/gh-aw `docs/src/cracktro/content-rules.md`](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/content-rules.md)
are not defaults.

## Reusable rules

- Published deck = public, including notes, captions, bundled source. Never expose private repo data,
  credentials or identifying details without authorization. Uncertain visibility/permission → synthetic data.
- Work IQ is HBI: [only cleared, non-sensitive aggregates](workiq.md), even in private decks.
  Never write PII, private data or raw Work IQ results to any file, even temporarily.
- Never invent measurements. Require reproducible source, population, window, snapshot, refresh plan (`data-refresh.md`).
- Synthetic data visualized → `SYNTHETIC` + notes disclosure. Conceptual diagrams/scenarios/metaphors →
  no `SYNTHETIC`, `ILLUSTRATIVE` or disclosure.
- `people: mascots` (default): `mona` maintainer, `ducky` community contributor; either developer.
  RepoTown: `waypoint`, `tusk`, `pip`, `patch`, `beacon`, `howl`. Missing `mascot` → rotate all eight by index.
  Never substitute real names/handles/avatars. Real logins via `aw.who`/`aw.crew` require consent +
  explicit host `people: github` in layout.
- Supplied official mascots only; no generated/redrawn imitations.
  [Mascot guidelines](https://brand.github.com/graphic-elements/mascots): use sparingly, never as logos.
  Serious topics (security, enterprise, money) → role icons.
- Bundle locally. Remote avatars, live widgets, source links require explicit host policy, license check,
  network/privacy review. Never inherit gh-aw allowlists.
- Check [image safety](#image-safety) before sourcing or generation and again before use.
  Record [image provenance](image-assets.md) separately from visual quality.
- Public excerpts → `refresh/evidence.md`. Full SHA in pinned code links only, not copy.
- Cite heading + `#<id>`, never position. Lists/counts/summaries only in `<slides>`.
- Validate configured integrations only. Never assume `talk.spec.ts` or allowlist. Separate unavailable checks from passes.
- Measured-data exceptions → host policy, never installed skill.
- Bordered/tinted/rounded text over charts/patterns → opaque `--surface`. No whole-box `opacity`.
  SVG labels crossing marks → opaque surface or `--surface` stroke halo. Check dimmed contrast in both themes.

## Image safety

By default, reject sexualized or graphic imagery, discriminatory portrayals or
stereotypes, hate or partisan messaging, unauthorized likenesses, brands or mascots,
fabricated endorsements, misleading documentary depictions, fake screenshots presented
as evidence, and confidential material. Review purchased, supplied, generated and
edited assets equally. Licenses, disclosures and provider filters don't establish safety.

1. **Before acquisition/generation:** check audience, purpose, brief, source, references, masks,
   people policy, permissions. Confirm rights to reproduce, edit, send to chosen tool and publish.
   Never send secrets, private files or identifying details to generators. Unclear → stop;
   use native graphics/type. Never switch providers to bypass refusal.
2. **After acquisition/generation:** inspect pixels full-size and in context: every crop, reveal,
   reflection, small sign, background face, watermark, implied affiliation. Strip sensitive location,
   device and identity metadata before bundling. Preserve attribution. Reject unsafe outputs;
   never conceal with crops/captions.
3. **Before publishing:** verify origin/context against original. Document events/product states only
   with authentic, faithfully framed material. Generated/AI-edited images → visible **Made by AI**.
   Ordinary authentic crops → no AI label. Recheck safety after changes. Require separate
   [image quality review](image-quality.md); neither approval implies the other.
