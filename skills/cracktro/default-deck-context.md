# Default deck phase 1: research the context and brand

C4 researcher: [C4 summary](#c4-summary) only. Context researcher: rest of guide.
[default-deck.md](default-deck.md) phase 1 §Rules apply. Goal: know
what the repository builds, for whom and how it works, before counting anything. Writes
`.cracktro-work/context.md`, `brand.json` and `.cracktro-work/brand/`.

## Repository facts

```bash
. <skill-dir>/refresh/repo.sh
gh repo view "$REPO" --json name,description,repositoryTopics,primaryLanguage,languages,homepageUrl,visibility,createdAt,stargazerCount,licenseInfo
gh api "repos/$REPO/releases?per_page=5" --jq '.[] | {tag_name, published_at}'
gh api "repos/$REPO/labels?per_page=100" --jq '.[].name'
```

- Read only what the brief needs: `README.md` (first screen), `CONTRIBUTING.md`, `AGENTS.md`,
  `.github/copilot-instructions.md`, the docs landing page.
- Qualify the repository first ([repo analysis](repo-analysis.md) §2: fork, mirror, external tracker,
  external merges, generated files, bots + agents). Maturity, Team shape and Pain points use its §1 lenses
  and §3 commands: aggregates with window and snapshot, context only, never credited to a workflow.
- Count merged PRs, opened and closed issues, and bot- vs human-authored shares (counts only, never names).

## Window

- Default: the last 30 days; keep the snapshot date.
- Archived (`isArchived`) or empty default window: use the 30 days ending at the last push, label every such
  figure `historical` with its dates and frame the deck as a retrospective; never present those figures as
  current.

## context.md (at most 15 lines)

- Product: one sentence; Product users; Domain; Maturity (age, release cadence); Team shape (counts).
- Deck audience: carry forward the layout's readers, goal, familiarity, prerequisites and expected depth with
  their sources; mark assumptions, never guess a different audience.
- Features: 3 to 5 headline, user-facing capabilities, each with its source (README section, docs page,
  release note) and how to show it in action; they become the product band.
- Pain points the automation answers (labels, issue titles, CONTRIBUTING).
- Tone: three words consistent with the audience (e.g. calm, precise, playful).
- Visual motifs: three concrete domain images (e.g. circuit traces, tide charts, ledger lines); never logos
  or third-party marks.
- Sound mood: tempo, mode, texture (e.g. 92 bpm, dorian, soft pads with plucks).
- Thesis: one sentence the talk proves ("Agents keep <product> <promise> while the team <does what>").
- Brand: the landing page and `brand.json` findings (primary, ramps, fonts); the visual identity (logos,
  graphical style, branding-guidelines link and usage rules).
- History and team evidence, when it can support the thesis (router §Rules).

## C4 summary

Find `ARCHITECTURE.md` first (root, `docs/`, subproject). Summarize and cite it. Check handoffs
against source. Missing, stale or incomplete? Fill gaps from manifests, config and code.

Trace one audience-relevant user goal to outcome (`A → B: action or data`).

- **System context:** user, goal, system, external systems.
- **Containers:** apps, processes, stores and their jobs. Not folders.
- **Components:** who handles the key decision inside one container?
- **Code:** entry point or symbol if useful.

Reply briefly. Cite paths. Flag guesses and gaps. End with one story question. No slides.

## Brand sniff

Landing page: `homepageUrl`, else the product site the README or docs link first (for an org of many
repositories, the product's own site, e.g. `https://dotnet.microsoft.com/en-us/`). No public landing page
evident: ask the user; never guess one.

```bash
node <skill-dir>/refresh/brand.mjs "<landing-url>" > brand.json
```

It reads the page and up to four same-origin stylesheets and reports `primary`, colour `ramps`
(`--<family>-primary|shade-N|tint-N` tokens), the most frequent chromatic `colors`, `fonts`, and a `skin`
seed: `base` and `pal` from the primary's darkest shades, `accents` and `uiAccent` from the lightest readable
ramp tint (or primary). Unreadable ramps are dropped and `uiAccent` falls back to a contrasting neutral; each
accent keeps 4.5:1 on the base. Keep `brand.json` with the deck data; rerun when the site changes.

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

- Social preview: only when `usesCustomOpenGraphImage` is `true` (the maintainers' own card, the strongest
  signal); `false` means GitHub generated it: skip.
- README images: logo and hero images (first screen, both `<picture>` light/dark variants, banners); resolve
  relative paths against the default branch; skip CI and shields badges.
- Graphical style: record it in a few words (flat, isometric, pixel art, hand-drawn, 3D, photographic, line
  icons), its shapes, line weight, illustration palette and any recurring character or motif. It steers the
  skin, pattern, concept metaphors and product-band illustrations; match the style, never trace or redraw the
  artwork.
- Branding guidelines: brand, logo, press, media-kit, style-guide and trademark files in the tree (when
  `truncated` is `true`, check `docs/`, `.github/` and `assets/` directly), then brand, press or trademark
  pages in the README, docs and landing page. Record the link and rules (approved colours and fonts, logo
  clear space, minimum size, do-nots, permitted uses). Guidelines override `brand.json` when they differ.
- Logos: a product logo appears on a slide only when found guidelines permit that use and the repository is
  the host's own (not a deck about another repository). Use the approved file unmodified, within its clear
  space and minimum size, and cite the guidelines link in the notes. Otherwise logos are style input only.
