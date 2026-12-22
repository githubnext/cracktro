# Cracktro content rules

Load before adding public text, data, people, images or links. The host's people mode,
integrations and publishing policy in `.github/cracktro.md` take precedence. Historical gh-aw
exceptions live in
[github/gh-aw `docs/src/cracktro/content-rules.md`](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/content-rules.md)
and are not defaults for a new deck.

## Reusable rules

- A published deck, including notes, captions and bundled source, is public. Never expose
  private repository data, credentials or identifying details without authorization; use
  synthetic data when visibility or permission is uncertain.
- Work IQ is HBI: [only cleared, non-sensitive aggregates](workiq.md), even in private decks.
  Never write PII, private data or raw Work IQ results to any file, even temporarily.
- Never invent measurements. A measured claim needs a reproducible source, population, window,
  snapshot and refresh plan (`data-refresh.md`).
- Label a visualization `SYNTHETIC` only when derived from synthetic data. Conceptual diagrams,
  scenarios and metaphors get no `SYNTHETIC` or `ILLUSTRATIVE` label; notes disclose synthetic
  data, not conceptual content.
- `people: mascots` (default): `mona` is a maintainer, `ducky` a community contributor; either can
  be a developer. The RepoTown residents `waypoint`, `tusk`, `pip`, `patch`, `beacon` and `howl` add
  variety: people without a `mascot` rotate through all eight by index. Never substitute a real name, handle or avatar. `people: github` is a host
  opt-in requiring consent (real logins via `aw.who`/`aw.crew`); record it in the layout.
- Use only the supplied official mascot assets, never generated or redrawn imitations. Per the
  [mascot guidelines](https://brand.github.com/graphic-elements/mascots): sparingly, never as
  logos, and role icons for serious topics (security, enterprise, money).
- Bundle assets locally. Remote avatars, live widgets or source links need an explicit host
  policy, licensing check and network/privacy review; never inherit gh-aw's allowlists.
- Check [image safety](#image-safety) before sourcing or generation and again before use.
  Record [image provenance](image-assets.md) separately from visual quality.
- Attach public source excerpts with `refresh/evidence.md`. Pinned code links may carry a full
  SHA; slide copy should not.
- Refer to slides by heading and `#<id>`, never position. Keep lists, counts and summaries only
  in `<slides>`.
- Validate only the integrations the layout provides; no `talk.spec.ts` or allowlist is
  universal. Report unavailable checks separately from passes.
- Record a deck's measured-data exceptions in the host's policy, not the installed skill.
- Keep text readable over patterns and charts: use an opaque `--surface` behind
  bordered, tinted or rounded text containers; never dim the whole text box with
  `opacity`; give SVG labels crossing marks an opaque surface or a `--surface`
  stroke halo. Check dimmed text contrast in both themes.

## Image safety

The default is to reject sexualized or graphic imagery, discriminatory portrayals or
stereotypes, hate or partisan messaging, unauthorized likenesses, brands or mascots,
fabricated endorsements, misleading documentary depictions, fake screenshots presented
as evidence, and confidential material. Apply the same rules to purchased, supplied,
generated and edited assets. A license, a disclosure or a provider's filter alone does
not establish safety.

1. **Before acquisition or generation:** check the audience, purpose, brief, source,
   references, masks, people policy and permissions. Confirm rights to reproduce, edit,
   send to the selected tool and publish as applicable. Do not send secrets, private
   files or identifying details to a generator. If unclear, stop and use native
   graphics or type; do not try another provider to bypass a refusal.
2. **After acquisition or generation:** inspect the actual pixels at full size and in
   context, including each crop, reveal, reflection, small sign, background face,
   watermark and implied affiliation. Check metadata and remove sensitive location,
   device and identity details before bundling. Preserve necessary attribution.
   Reject unsafe outputs; do not hide a problem with a crop or a caption.
3. **Before publishing:** verify origin and context against the original. Only authentic,
   faithfully framed material can document an event or product state. Keep **Made by AI**
   visible for generated and AI-edited images; ordinary crops of authentic material
   require no AI label. Repeat safety review after changes. Separately run the
   [image quality review](image-quality.md); neither approval implies the other.
