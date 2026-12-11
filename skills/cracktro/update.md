# Update an existing Cracktro

Use this playbook when asked to update, upgrade or refresh an existing deck.
Work from the consuming repository root. Read its `.github/cracktro.md` first
for `release`, `deck`, `slides`, preview, build, publishing and optional
integrations. Inspect the worktree and preserve existing changes. If the
layout is missing, follow [setup](setup.md) rather than guessing paths or
scaffolding a replacement talk.

## 1. Review the release and the product separately

- Record the layout's current release pin. Check the actual installed version
  with `node <skill-dir>/scaffold.mjs --version` (if installed) and the deck
  runtime stamp with `grep cracktro-release <deck>/runtime.js`. Report any
  mismatch; use the layout pin as the baseline for release review, not the
  local installation or the latest release. When started from the deck's
  `README.md` update steps, the installed skill is already the latest
  release: review it as the target before changing the pin.
- Find the latest stable release from the canonical repository:

  ```sh
  gh api repos/githubnext/cracktro/releases/latest \
    --jq '{tag_name, immutable, html_url}'
  gh release view <target-tag> -R githubnext/cracktro
  ```

  Replace `<target-tag>` with the returned tag. If an enterprise SAML token
  cannot read the public repository, use the [public releases page](https://github.com/githubnext/cracktro/releases)
  without the restricted account to verify the target and read the notes.
  Check that the release is immutable, then review the notes for **all** releases
  between the current pin (exclusive) and the target (inclusive), not just the
  latest. Check the target release's [release notes](release-notes.md) for migration steps, and use
  linked changelogs or PRs for missing details. Look for new visualizations,
  slide patterns, runtime or build changes, and breaking changes. If the pin
  is already current, skip the version bump. If no suitable release can be
  verified or the baseline is unclear, report the gap; do not guess a pin,
  downgrade, or install from a branch or SHA.
- Review the **product covered by the talk**, not just Cracktro's releases.
  Start from the deck's last documented update or evidence baseline. Check the
  product's release notes, changelog, docs or merged changes since then for
  shipped features, changed behavior and retired capabilities. Match verified
  changes against the slide list and the talk's audience and purpose. If
  sources are unavailable, distinguish that from finding no changes.

## 2. Apply the reviewed release

If upgrading, update the layout's `release` and documented install command,
and any matching CI/build/publishing pins together. Install the exact same
tag, replacing `<target-tag>` below. If the enterprise SAML token cannot
read the repository, use the [Git-based install](setup.md#install-with-git)
with that same tag in place of `gh skill install`.

```sh
gh skill install githubnext/cracktro "skills/cracktro@<target-tag>" --agent universal --force </dev/null
node <skill-dir>/scaffold.mjs --version
node <skill-dir>/scaffold.mjs
```

Use the actual installed `<skill-dir>`. Do not use `--pin`, overwrite local
skill or runtime customizations silently, or commit the installed skill.
Confirm the scaffolded runtime stamp matches the installed tag. Scaffold
refreshes engine files but preserves authored slides, shared deck code, HTML
and existing captions. Apply any required authored-file migrations explicitly;
use the new release's guides or starter as a reference, not as a replacement
for the talk. If the pin is unchanged, reinstall the pinned release or rerun
scaffold only as needed to reconcile missing or stale tooling and engine files.

When upgrading a deck that composed SVG markup strings, migrate its authored
slides along with the runtime. The `aw` drawing helpers now return DOM nodes:
pass them to `aw.svg(options, ...nodes)` or `s("svg", attrs, ...nodes)`, rather
than interpolating or joining them. Build custom SVG children with `s()` and
pass labels as plain text. Otherwise old slides can render object names or
literal markup instead of artwork.

## 3. Decide what to change in the talk

- **New visualization or slide pattern:** adopt it only where it makes an
  existing takeaway clearer, respects the layout's visualization preference
  and fits the evidence. Read [visual language](visual-language.md) and
  [slide patterns](slide-patterns.md); do not restyle the deck just to use a
  new option.
- **Meaningful product change:** update the affected slide first. Add, remove
  or reorder slides only when the change adds a distinct takeaway, makes a
  claim obsolete, or changes the story's sequence. Preserve stable IDs and
  frozen slides unless the user explicitly names a frozen slide to change.
  Keep the canonical slide list, deferred script tags, notes, captions and
  evidence in sync per [slide maintenance](SKILL.md#agent-navigation-and-maintenance).
- **No meaningful story or structure change:** leave the slide sequence and
  design alone. Refresh measured data using the existing per-slide plans in
  [data refresh](data-refresh.md), including dates, notes and evidence affected
  by changed values. Do this for due measurements on a structural update too.
  If a source cannot be verified, retain the last verified snapshot with its
  date and report the gap; never present it as fresh.

## 4. Run Story Rank and fix weak slides

Run [Story Rank](story-rank.md) on the updated preview, even for a data-only
refresh. If the preview serves stale metadata, regenerate it as described
below before extracting slides. Use the rubric and rendered captures to
confirm low scores; flags alone are not scores. Fix eligible slides with a
confirmed rubric score of 0 or 1, starting with the worst and following the
guide's selection limits per pass. Leave frozen slides alone, and do not
remake a slide just because it ranked last if its scores are sound.

Follow Story Rank's remake procedure (briefs and preloads per `child-sessions.md`): one child session per selected slide,
targeting the weakest criterion while preserving the slide ID and verified
evidence. Inline the complete brief, name the same reviewed skill release for a child-local install,
and deliver its role inputs without coordinator-worktree reads. When isolation prevents the handoff,
use `child-sessions.md`'s shared-checkout fallback and serialized Git writes.
The ranking session alone regenerates captions and stores ranks, after
merging each child (`story-rank.md` §Parallel sessions). Re-rank the remade
slides from a fresh full-motion extract and store scores with `rank.mjs store`;
report before and after totals and any remaining weak slides. If the preview
or ranking prerequisites are unavailable, report the blocker rather than
guessing scores or remaking slides without evidence.

## 5. Regenerate and verify

- Run the configured host build to regenerate its captions, slide index and
  JSON-LD. For the static deck, regenerate source reading/caption metadata with
  `node <skill-dir>/scaffold.mjs --reading`; a normal scaffold rerun does not
  overwrite existing captions. When recorded voice is configured, regenerate
  affected clips and check synchronization per [voice](voice.md).
- Use the layout's preview command and the [preview loop](SKILL.md#preview-loop).
  Check launch and navigation after an engine refresh, step through changed
  slides, verify evidence links and look for clipping or console errors. Run the
  configured checks, or the [static smoke check](verify/smoke.md) if no host suite
  is wired and its browser prerequisites are available.
- Review the diff for the intended pins, engine files, authored changes and
  tracked generated outputs. Report the old and new release (or that it stayed
  pinned), what changed in the talk versus what was only refreshed, and anything
  that could not be verified. Do not publish unless requested.
