---
keywords: handoff, child sessions, worktree, shared checkout, subagents, image transfer, apply-fragment.mjs
---

# Child sessions: delivering inputs and the shared-checkout fallback

## Isolated child handoff

Isolation: deliver ignored `.cracktro-work/` inputs, skills and caches separately.
Never request coordinator-worktree reads/copies, weaker isolation or denied-read retries.

1. **Kickoff**: task, ownership, user requirements, repo mode, layout, audience summary and Audience
   section (familiarity, goal, tone, depth, evidence, assumptions; missing → Layout scout),
   gate decisions, checks, stop condition, [role preloads](child-sessions-roles.md#roles-and-preloads)
   from child install. Authors only: inline [addon](addons.md) IDs and reviewed recipes as data.
   No coordinator paths; don't assume provider skills.
   **Expected deck revision**: include full commit SHA. Require preflight before setup, deck reads or edits:

   ```bash
   node <skill-dir>/story/preflight.mjs --expected <full-sha> --root <child-root>
   ```

   - Report exactly one state: `match`, `dirty`, `missing`, `behind` or `diverged`.
   - Stop on `dirty`, `missing` or `diverged`: never reset, stash or switch, substitute a branch
     tip or silently fork.
   - Stop on `behind` unless kickoff explicitly authorizes `--fast-forward` for a fresh isolated child only.
     Allow one clean `merge --ff-only`, rerun preflight without the flag and report the rechecked match.
   - Recheck `HEAD` after setup and immediately before first deck read or edit. Block on SHA changes.
2. **Release**: pin coordinator's reviewed immutable tag (`SKILL.md` `metadata.github-ref`;
   confirm via `node <skill-dir>/scaffold.mjs --version`). Trust layout pin only if matching.
   Missing version or mismatch → resolve before launch. Never latest, branch, SHA or `--pin`.
   Read-only rank reviewer → send both sections, skip install. Otherwise supply exact tag:

   ```bash
   gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
   node .agents/skills/cracktro/scaffold.mjs --version
   ```

   - Install ignored from child repo root. Resolve actual directory. Require matching tag and
     printed version before reuse or preloads.
   - Preview stall → stop, report, no prompt retry. Failure → permitted same-tag
     [Git install](setup-install.md#install-with-git) or coordinator. Never copy parent install.
3. **Browser capability**: before slide/verifier dispatch run `node <skill-dir>/verify/preflight.mjs --json`
   once on host. Brief only module, version, browser/executable or blocker. Do not carry the parent's
   absolute `node_modules` or worktree paths. Each child reruns locally before browser work.
   Never use sibling dependencies or share profiles/servers. Authorized package access → approve
   only locked skill-local recipe (`setup-verify.md`); otherwise name missing capability, block checks.
4. **Inputs**: inline small text/JSON (dossier, band context, inventory batch). Large files, brand
   assets, records, captures → host attachments or authorized host copy into child worktree.
   Verify and list child-relative destinations.
   - Producer: create ignored directory; seed `STORY_FILE` at `.cracktro-work/stories/<slide-id>.json`.
     Include `#### Captions` and any required `#### Reading` in the assigned `slides/<id>.md` (or inline
     `slides.md` section). For an isolated static preview run
     `node <skill-dir>/scaffold.mjs --reading --only <id>`. Do not stage the generated script.
   - Tracked inputs → merge prerequisites into named base. Never force-add `.cracktro-work/`
     or commit raw/private evidence. Confirm delivery before referencing paths; expand in child.
5. **Return**: tracked → child commit; ignored dossiers/research/caches/captures → host transfer;
   small text → inline. Verify receipt before dependents. No transfer → fallback below.

`raw/`: deliver relevant responses plus query/window/snapshot, never shared paths.
Coordinate new queries; merge returned cache additions before dependent batches.

## Image handoff

- Architect → audience task. Theme designer → [direction and shots](images.md#plan-the-route).
  One writer for shared assets and [provenance](image-assets.md). Merge and verify before dependents.
- Producer → own row, no-image alternative, verified local paths only.
  Never pass provider credentials, private references or expiring URLs.
- Relay both restrictions to all children: `imageGeneration: off` (slides),
  `thumbnailGeneration: off` (share/loading covers). No permission or capability → fallback,
  never alternate generation route.
- Return IDs, uses, deviations as text. Fresh reviewer [checks](image-quality.md) integrated
  sequence and frames. Shared changes → owner; recheck every use.

## Shared-checkout subagent fallback

Bootstrap fails → fresh `task` subagents or equivalent in coordinator checkout. Same roles,
self-contained briefs, preloads and checks. Disclose fallback. Shared files/index/HEAD, no child
branches. Parallel: ≤4 disjoint slide modules or ≤2 other roles. Serialize single-file edits.
Ports isolate listeners, **not files**.

- **Private fixtures**: choose a host-approved session folder before dispatch.
  Coordinator access to OS temp doesn't imply producer write access. If no
  writable location is permitted, report the blocker; don't bypass restrictions.
- **Outputs**: producers write only assigned module and refresh files. Return canonical fields
  inline or as ignored per-slide fragment. Tell producers: scaffolded
  stub `deck/<id>.js` already exists; overwrite or edit it in place. Never delete a file `index.html` loads.
  Include `#### Captions` and required `#### Reading`, never Rank. Shell builder sets up first.
  Before handoff validate each private fragment independently (no layout or sibling reads):
  `node <skill-dir>/story/apply-fragment.mjs --fragment .cracktro-work/fragments/<id>.md --check-id <id>`.
  Do not run deck-wide checks or `finish.mjs` while siblings edit. This check
  does not render the slide or replace assembled validation or receipts.
  Use resumable background producers when synchronous handles are one-shot;
  keep them for layout corrections after assembly.
  Never edit one file concurrently. Pause all writers → coordinator alone integrates slides,
  shell changes, captions and recorded voice; runs producer checks on stable checkout (same ports
  policy), commits and archives. Rejudge changes before storing ranks.
  Per complete fragment, from host root:
  `node <skill-dir>/story/apply-fragment.mjs --fragment .cracktro-work/fragments/<id>.md`.
  Replaces match (drops stale Rank) or appends; preserves other sections. Layout selects index
  or inline list; override `--slides <file>`. First static preview: `node <skill-dir>/scaffold.mjs --reading`.
  No `--only` unless `captions.js` (legacy `reading.js`) covers other slides. New modules →
  add `--sync-scripts` same invocation. Later single edits → `--reading --only <id>`. Serialize writes.
  After evidence changes run `node <skill-dir>/refresh/evidence.mjs check` once
  before parallel finish checks: one invalid panel blocks every slide.
- **Commits**: coordinator per completed ownership set. `finish.mjs` candidates
  are not exhaustive: include the owned `refresh/<slug>.md` beside the slides
  for measured data; the heading slug can differ from the slide ID.
  Subagent commits required → serialize
  **all** Git mutations. Stage new owned files explicitly; options before `--`:
  `git -c user.name=<name> -c user.email=<email> commit --only -m "<subject>" -m "<trailer>" -- <owned-paths>`.
  Paths only after `--`. Never `git add .`, `git add -A` or `git commit -a`.
- **Locks**: never stash others' work or stash for handoff, switch branches under running agents
  or delete `index.lock`. Collision → pause Git writes, wait for known writer, inspect status,
  retry serially. Unexplained persistent lock → block.
- **Validation**: writers finished → validate integrated deck; attribute outputs/checks per role.
  Intermediate HEAD ≠ isolated child commit.

## Small slide handoffs

- Registered, supported, no user override → prefer `kickoff.agent: "cracktro-slide"` (producer)
  or `cracktro-review` (Rank). Host owner installs `agents/cracktro-slide.agent.md` and
  `agents/cracktro-review.agent.md` in `.github/agents/` separately. Never reconfigure during remake.
  Filter blocks checks → default agent, same brief/restrictions. Verify image access before review.
- Integrated base, host root: `node <skill-dir>/story/rank.mjs locate <id>`. Send repo-relative
  `slides` and `js` paths and inclusive ranges, **not** source. Rank runner or shell builder pins
  CSS selector/range and helper names (`rg -n -F -o -- "$SELECTOR" "$JS_FILE"`).
  Ambiguous → current `--extract <file>` or owner confirmation. Never edit neighbours.
- Send only assigned record, dossier, evidence, visual findings, ordered neighbours (one line each),
  relevant layout and host decisions. No extracts, caches, skill dumps, band dossiers or logs.
- Checklist → card. Vocabulary, starter JSON and `slides.md` skeleton → `story/dossier.mjs`
  (`vocab`, `init`, `slide-md`), `story/check.mjs --print-schema` on demand.
  Never paste into kickoff or request validator source reads.
