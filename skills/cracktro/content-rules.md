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
  be a developer. Never substitute a real name, handle or avatar. `people: github` is a host
  opt-in requiring consent (real logins via `aw.who`/`aw.crew`); record it in the layout.
- Use only the supplied official mascot assets, never generated or redrawn imitations. Per the
  [mascot guidelines](https://brand.github.com/graphic-elements/mascots): sparingly, never as
  logos, and role icons for serious topics (security, enterprise, money).
- Bundle assets locally. Remote avatars, live widgets or source links need an explicit host
  policy, licensing check and network/privacy review; never inherit gh-aw's allowlists.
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
