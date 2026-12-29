---
keywords: contributor activity, year in review, activity retrospective, multi-repo activity, public contributions, anonymized report, infographic
---

# Contributor activity retrospective

Tell a visual story about one consenting contributor's work across GitHub
repositories. Describe activity; don't score performance.

1. **Scope.** Before results, [record](adx/query-intent.md#first-read) host,
   contributor, repo scope, audience, publishing repo, and `[start, end)`.
   Defaults: observable public activity across repos on the host, last 12
   months in UTC, one visual recap. Narrow to requested repos or orgs.
   Ask for the contributor's time zone if local dates matter; never infer it.
2. **Check visibility before fetching.** For Pages, check both the repo
   that owns the site and [who can access the site](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site);
   a private repo can serve a public site. Use public-scoped discovery or
   verified repo scopes.
   Include private activity only from the publishing repo itself, and only
   if the repo is verified private and the output is restricted to an
   authorized audience. Missing or unverified access: public sources only.
3. **Count.** Use [read-only metadata collection](github-usage-collect.md).
   Count authored PRs and issues by creation time; submitted reviews by
   submission time, including self-reviews and reviews on older PRs. Separate
   submissions from distinct PRs reviewed. Don't deduplicate by item number
   across repos or use PR update time as review time. For merge time, define
   the cohort and cutoff. Report gaps; no estimates or contribution graph fallback.
4. **Interpret.** Up to five findings; strongest first, with counts and
   denominators. Strongest = largest well-supported contrast: prefer related
   activities moving apart (authoring up, reviewing down) or a concentration
   shift over one metric's change. Compare absolute and relative change.
   A two-period comparison needs at least 15 in each period; below that, keep
   the series as grey context. Exception: a series with three or more
   periods, complete coverage in every period, and privacy cleared for each
   bucket is an exact census, so a small bucket (e.g. 12 of 86) may be shown
   and described literally ("rose each quarter from 12 to 31"). Describe only
   what the counts show: no inferential, causal or performance claims.
   If a two-period hero candidate has a series under 15, drop it from the
   title and use the next-strongest contrast. No moving-apart pair? Prefer a
   concentration (one series' share in its top repos or kinds of work) when
   half-year changes are small; lead with a single-series change only if it
   clears the threshold and is clearly larger than the rest.
   Two buckets are a before/after, not a trend; with more, check every bucket
   and flag partial periods. Authored and reviewed PRs can overlap
   (self-reviews), so never add, subtract, divide or share them as one total;
   compare each series to itself.
   No standout pattern? Say so. No peer rankings, causal guesses, schedules,
   streaks, review response times, or claims about effort or impact.
   See [claim checks](statistical-validity.md#classify-before-selecting-checks).
5. **Share aggregates.** Follow [content rules](content-rules.md). Public
   repo, public site, or unverified destination: public-data aggregates
   only, anonymized by default. A verified private repo with restricted
   access can retain the consenting contributor's name where host policy
   allows. Anonymize on request there too. For anonymized output, strip
   identifying labels, links, event IDs and exact dates; broaden buckets or
   suppress counts that reveal identity by subtraction or public lookup.
   Apply this to charts, data, notes, and exports. Keep raw inputs outside
   the deck and repo in approved storage; no private data or identifying
   details in generator prompts.
6. **Tell it visually.** Default: one standalone infographic, top to bottom.
   Match vocabulary and detail to the recorded audience: the contributor
   gets "you" (use their name only in the kicker, where allowed); a team or
   public reader gets third person and more context.
   - **Kicker:** scope in a few words ("12 months of public GitHub activity").
   - **Title:** the strongest finding as a sentence with its key counts and
     the exact counted metric ("Authored PRs rose from 32 to 48 while distinct
     PRs reviewed fell from 26 to 18"). Two periods: compare them ("in H2 vs
     H1"), don't call it a trend. If the best eligible change is small and
     nothing else stands out, state the counts and say so ("Authored PRs: 40
     in H1 and 35 in H2; no clear shift"); don't dress it up as a finding.
   - **Hero chart:** the largest element, matched to the title's finding:
     before/after across two periods → slope or dumbbell on one zero-based
     scale; three or more periods → one accented line, rest grey;
     concentration → zero-based sorted bars or one stacked bar, top category
     accented (broaden labels if one category could identify someone).
     Otherwise [pick by task](data-stories.md#2-encode-for-the-task).
     Annotate the key change on the chart (or the counts, if there's no clear
     shift) and repeat the title's numbers there.
   - **Zero to two callouts**, each a different angle: a supporting contrast,
     or a concentration (share of one series in its top repos or kinds of
     work). Omit them when no other eligible finding exists; never pad with
     sub-threshold comparisons or a wall of totals.
   - **Takeaway:** one sentence on what changed and where the scope ends,
     never why or how good. Contributor: end with an open question to reflect
     on ("Does that balance match what you intended?"), not advice or a
     verdict. Team or public reader: say how the visible work was distributed
     (e.g. authoring-heavy vs review-balanced) and what the metadata can't
     show, instead of repeating the title.
   - **Footer:** scope, window, time basis, gaps, and exclusions (including
     commits without a PR).

   Engagement comes from a clear contrast and specific numbers, not praise,
   rankings or hype. **Sparse data** (every comparison below 15 and no safe
   concentration): title with plain annual counts per metric and say no
   pattern is supported ("4 authored PRs and 2 issues in 12 months; too few
   for a pattern"). Hero: separate directly labelled unit rows per metric,
   with no periods, deltas, connectors, ratios or combined total. No callouts.
   If the small counts could identify the contributor, suppress the visual and
   say why. **Missing data:** a series with an unavailable bucket gets no
   delta, connector, ratio or zero; label that bucket "unavailable" on the
   chart, keep the series out of the title's finding, and name the gap in
   the kicker, not only the footer. Render marks and labels from cleared
   aggregates in code; inspect
   the render against the data. Check that someone who sees only the title and
   hero chart gets the main point.
   For a Cracktro deck, follow [story evidence](story-evidence.md) and deck
   construction gates. Skip visuals only for an explicit findings-only request
   or explain why no defensible visual can be made.
