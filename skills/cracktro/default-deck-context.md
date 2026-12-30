---
keywords: default deck, phase 1, repository research, context.md, C4, brand
---

# Default deck phase 1: research the context and brand

C4 researcher: [C4 summary](#c4-summary) only. Context researcher: rest of guide.
Apply [phase 1](default-deck.md) §Rules. Identify product, users and mechanism before counting.
Write `.cracktro-work/context.md`, `brand.json` and `.cracktro-work/brand/`.

## Repository facts

```bash
. <skill-dir>/refresh/repo.sh
gh repo view "$REPO" --json name,description,repositoryTopics,primaryLanguage,languages,homepageUrl,visibility,createdAt,stargazerCount,licenseInfo
gh api "repos/$REPO/releases?per_page=5" --jq '.[] | {tag_name, published_at}'
gh api "repos/$REPO/labels?per_page=100" --jq '.[].name'
```

- As needed: `README.md` first screen, `CONTRIBUTING.md`, `AGENTS.md`,
  `.github/copilot-instructions.md`, docs landing page.
- Qualify first ([repo analysis](repo-analysis.md) §2: fork, mirror, external tracker/merges,
  generated files, bots, agents). Maturity/team/pain → §1 lenses, §3 commands. Windowed,
  dated aggregates only; never attribute to workflows.
- Count merged PRs, opened/closed issues, bot/human shares. No names.

## Window

- Last 30 days; record snapshot date. Archived (`isArchived`) or empty window: end at last push,
  date and label every figure `historical`, present as retrospective only.

## context.md (at most 15 lines)

- Product: one sentence; Product users; Domain; Maturity (age, release cadence); Team shape (counts).
- Audience: layout readers, goal, familiarity, prerequisites, depth, sources. Mark assumptions.
- Product band: 3–5 user-facing features, each with source (README, docs, release note) and demo idea.
- Pain points the automation answers (labels, issue titles, CONTRIBUTING).
- Tone: three words consistent with the audience (e.g. calm, precise, playful).
- Visual motifs: three concrete domain images (e.g. circuit traces, tide charts, ledger lines); never logos
  or third-party marks.
- Sound mood: tempo, mode, texture (e.g. 92 bpm, dorian, soft pads with plucks).
- Thesis: one sentence the talk proves ("Agents keep <product> <promise> while the team <does what>").
- Brand: landing page, `brand.json` (primary, ramps, fonts), logos, style, guidelines URL and rules.
- History/team evidence only for thesis support (router §Rules).

## C4 summary

Start with [architecture discovery](architecture.md): `node <skill-dir>/architecture/cli.mjs scan <repo>`.
Compare declared models and `README.md` promises to source. If partial or absent,
reconstruct one journey from entry point to outcome. Product first; separate repo-only automation.

- **Context:** system boundary, users, external systems.
- **Containers:** apps, stores, responsibilities. Artifacts are data.
- **Components:** trace one journey delivering that promise (`A → B: action or data`).
- **Code:** decisive symbol if useful.

Brief reply only. Cite file:line per hop, flag inferred links, conflicts and gaps,
and give one tradeoff. End with one question readers care about.

## Brand sniff

Use `homepageUrl`, else first product site linked by README or docs (not organization site).
No clear public page: report the gap, skip the sniff and use repository
identity sources below. Never guess a URL or wait for one.

```bash
node <skill-dir>/refresh/brand.mjs "<landing-url>" > brand.json
```

Page + ≤4 same-origin stylesheets → `primary`, `ramps` (`--<family>-primary|shade-N|tint-N`),
frequent chromatic `colors`, `fonts`, `skin` seed. `base`/`pal` ← darkest primary shades;
`accents`/`uiAccent` ← lightest readable tint or primary. Drop unreadable ramps;
fallback `uiAccent` neutral. Require 4.5:1 on base. Keep `brand.json` with deck data; rerun on site changes.

## Visual identity

Download into `.cracktro-work/brand/` (scratch; never commit) and view each image:

```bash
mkdir -p .cracktro-work/brand
gh repo view "$REPO" --json openGraphImageUrl,usesCustomOpenGraphImage
curl -sL "<openGraphImageUrl>" -o .cracktro-work/brand/social-preview.png
gh api "repos/$REPO/readme" -H "Accept: application/vnd.github.raw" > .cracktro-work/brand/README.md
grep -oE '<img[^>]+src="[^"]+"|!\[[^]]*\]\([^)]+\)|<source[^>]+srcset="[^"]+"' .cracktro-work/brand/README.md
gh api "repos/$REPO/git/trees/HEAD?recursive=1" --jq '.tree[].path' \
  | grep -iE '(^|/)(brand|branding|logos?|press|media-?kit|style-?guide|trademarks?)([./_-]|$)'
```

- Social preview: `usesCustomOpenGraphImage` `true` → strongest signal; `false` → skip.
- README: first-screen logo, hero, both `<picture>` variants, banners. Resolve relative paths
  against default branch. Skip CI/shields badges.
- Record style, shapes, line weight, palette and recurring characters or motifs. Apply to skin,
  pattern, metaphors and product illustrations. Never trace or redraw artwork.
- Guidelines override `brand.json`. Check tree for brand, logo, press, media-kit, style-guide,
  trademark files (`truncated` `true` → inspect `docs/`, `.github/`, `assets/` directly), then
  README/docs/site links. Record URL, colours, fonts, clear space, minimum size, permissions and bans.
- Logos: host's own repo + explicit guideline permission only. Use approved unmodified file;
  respect clear space/size, cite guidelines in notes. Otherwise style input only.
