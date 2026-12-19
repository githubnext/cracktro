# LinkedIn editorial helper

`editorial.mjs` backs the consuming repository's LinkedIn Editorial Agent workflow
(`.github/workflows/linkedin-editorial-agent.md`). Each run proposes at most one LinkedIn post and Cracktro PDF
carousel grounded in the deck, and files an issue for a maintainer to review and publish by hand.

- Never publish; the workflow and helper need no LinkedIn credentials.
- Node built-ins only (`node:sqlite` for the ledger projection). Reads `slides.md` via `build/slides.js` and the deck URL from `.github/cracktro.md`.
- Writes nothing itself: ledger writes go through the workflow's `ledger_append` safe output.
- Tests: `node --test <skill-dir>/linkedin/editorial.test.mjs`.

## Commands

Each prints JSON. `LEDGER` is the `tools.ledger` projection (`/tmp/gh-aw/ledgers/linkedin-publications/ledger.db`) or, locally, a JSONL file of entries; missing = empty.

| Command | Purpose |
|---|---|
| `inventory` | Content slides (no band headers, title or finale): id, section, heading, summary, keywords |
| `list --ledger L` | Current ledger entries |
| `select --ledger L [--seed S] [--max 12] [--min 4] [--deck-list F]` | Seeded anchor weighted towards concepts the ledger hasn't covered, plus related slides from anywhere, in deck order. With `--deck-list`, each example slide brings its pattern slide, or is dropped if both would exceed `--max`. Reports `novelty`, `sufficient`, and a warning when the set is one consecutive run |
| `link --slides a,b --title T [--deck-list F]` | Deterministic deep link for exactly those slides |
| `check --ledger L --proposal F [--deck-list F]` | Validate a proposal and report conceptual duplicates; exit 1 on a duplicate |
| `propose --ledger L --proposal F [--date D] [--deck-list F]` | `check` plus the new entry and the `ledger_append` insert |
| `status --ledger L --id ID --status S [--issue N]` | `ledger_append` update to `proposed`, `published` or `declined` |

Proposal: `{ "title", "concept", "summary", "keywords": [], "related": [], "slides": [] }`; slide IDs are `slides.md` Ids.

## Selection

- TF-IDF vectors over each slide's heading, Summary and Keywords. Novelty = 1 − highest cosine to any ledger concept (published, proposed or declined).
- Anchor drawn with weight novelty³ from a seeded RNG (a run ID or date reproduces the draw). Slides with cosine ≥ 0.12 to the anchor join from any band.
- Result keeps deck order but isn't one consecutive run; the agent curates it into a self-contained story of about 6–12 slides.

## Ledger and deduplication

- `tools.ledger` table `linkedin-publications`, keyed by `id`, on branch `ledgers/linkedin-publications`, written only by the trusted `push_ledger_changes` job.
- Fields: `id` (`li-<date>-<concept-slug>`), `date`, `title`, `concept`, `summary`, `keywords`, `related`, `slides`, `link`, `issue` (number or null), `status` (`proposed` → `published` or `declined`).
- Each run matches issues carrying `<!-- linkedin-proposal: <id> -->` (in an inline code span) to entries and binds issue numbers on the next run (issue creation is deferred). Closed as completed = published; not planned = declined. These issues are the fallback record if the ledger is lost.
- Duplicates are judged by concept, not slide. A proposal repeats an entry when Jaccard similarity of concept terms (concept, summary, keywords, related; stemmed, stop-words removed) ≥ 0.4, or normalized keyword phrases overlap ≥ 0.5.
- Shared slides are reported but never decide. Declined concepts still count as covered.

## Deep link and PDF carousel

- `link` returns `<deck url>?slide=<first>&view=<base64url {"t": title, "s": [ids]}>`, the runtime's custom-view format (`queryToHash`, `resolveView` in `runtime.js`), shown as "This view". IDs are validated against `slides.md` and sorted into deck order. With `--deck-list` (JSON from `CracktroDeck.deck().list()`), an example slide whose parent is missing is rejected (the runtime would drop it).
- Export: open the link, switch to light mode (slide map **Light mode**, or `colorScheme: "light"` in Playwright), press **S**, choose **PDF**, keep **This view**, **Download PDF**. `engine/pdf.js` writes one image page per slide's final step (default stage 1920x1080). The workflow tries this in Playwright and uploads the PDF as a run artifact; on failure the issue lists these manual steps. Carousel design and verification: [pdf.md](../pdf.md).
- Known gaps: no 4:5 (1080x1350) page layout (pages follow the deck stage, 16:9 by default); no per-slide captions, so slides must read without narration and the post carries the explanation; no URL parameter opens the share dialog's PDF tab.

## Editorial and responsible-AI policy

Per LinkedIn's [Professional Community Policies](https://www.linkedin.com/legal/professional-community-policies) and [AI best practices](https://www.linkedin.com/help/linkedin/answer/a1481496):

- **Human in the loop:** the agent drafts; a maintainer reviews, edits, publishes and stays responsible. Never post, schedule or request LinkedIn access.
- **Grounded:** every claim comes from a slide's Summary, speaker notes or cited sources. Never fabricate experiences, opinions, results, numbers or quotes. Disclose synthetic data or omit the figure.
- **No misleading attribution:** write as the project's educational material, never a first-person anecdote the reviewer didn't live.
- **Disclosure:** the issue checklist asks the reviewer whether to disclose AI assistance (recommended when heavy AI reliance isn't obvious; synthetic media must be labelled). Slide images are original deck renders.
- **No spam or bait:** at most one proposal per run, two runs a week, conceptual dedup. No "comment YES", artificial urgency or engagement pods ([engagement bait](https://www.linkedin.com/help/linkedin/answer/a1335776/) and [misleading content](https://www.linkedin.com/help/linkedin/answer/a1340752/) lose reach).
- **No detection evasion:** never rewrite to dodge AI-content detection; [Content Credentials](https://www.linkedin.com/help/linkedin/answer/a6282984) cover only images and video, so disclosure is the reviewer's call.
- **Post style:** technically substantive hook; one concept with concrete detail and natural keywords; 0–3 hashtags; minimal formatting; stands alone without links; links go in the first comment.

## Evidence-based publishing guidance

Sources checked in 2026 are observational benchmarks of other accounts (skewed to company pages and tool users, varying engagement definitions, format confounded with topic): treat them as hypotheses, not ranking facts.

| Source | Date | Finding | Limits |
|---|---|---|---|
| [Socialinsider benchmarks](https://www.socialinsider.io/social-media-benchmarks/linkedin) | Mar 16, 2026; quarterly | Documents (PDF carousels) top engagement by impressions in 2025 (~7.0% vs 5.2% average); tie multi-image by Q3 2026; link posts lowest | ~2.45M company-page posts (1K–1M followers); "2026" labels are 2025 data; no timing data |
| [Metricool 2026 study](https://metricool.com/linkedin-trends-study/) ([summary](https://metricool.com/linkedin-trends/)) | Apr 14 and 16, 2026 | Carousels reach most (~1,451 impressions/post); multi-image highest engagement rate; links cut personal-profile impressions ~27%; ~half of impressions within 48 h | 673,658 posts, 63,108 accounts; gated report; 9–12 window has no time zone |
| [Buffer, best time](https://buffer.com/resources/best-time-to-post-on-linkedin/) | Sep 9, 2026 | Weekday afternoons (~3–8 p.m. local) best, Wednesday strongest; Mon/Tue weakest | ~4.8M posts; "engagement" undefined |
| [Buffer, how often](https://buffer.com/resources/how-often-to-post-on-linkedin/) | Aug 28, 2025 | 2–5 posts/week, diminishing beyond; carousels much higher median engagement; links in comments | 2M+ posts, 94K accounts, within-account fixed effects; still observational |
| [LinkedIn Help, share a document](https://www.linkedin.com/help/linkedin/answer/a523062/) | Undated | PDF/PPT/DOC up to 100 MB and 300 pages; title required; viewers can download | Product docs |
| [LinkedIn creator resources](https://members.linkedin.com/create-resources) | Undated | Authentic, specific, share expertise, genuine questions | No length or hashtag rules |
| [Community Policies](https://www.linkedin.com/legal/professional-community-policies), [AI best practices](https://www.linkedin.com/help/linkedin/answer/a1481496) | AI page updated 2026 | No misleading content; disclose synthetic media; no spam; members stay responsible | Policy, not measurement |

Applied rules:

- Prepare a document carousel, not a link post; keep links out of the body.
- Propose twice a week (inside 2–5).
- Suggest a Tuesday–Thursday afternoon in the audience's time zone; the workflow runs Tuesday and Wednesday at 9 a.m. Pacific so the proposal precedes the slot.
- Sources conflict on timing (Metricool mornings vs Buffer afternoons) and format rank (reach vs engagement): pick one slot, keep it a few weeks, compare.
