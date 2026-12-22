# Child sessions: delivering inputs and the shared-checkout fallback

## Isolated child handoff

Children may be sandboxed to their own worktree: absolute coordinator paths and sibling worktrees are
unreadable there, and ignored `.cracktro-work/` inputs, installed skills and caches do not arrive through a
merge. Never ask a child to read or copy from the coordinator worktree, weaken isolation, or retry a denied
cross-worktree read.

Before launching each child:

1. **Kickoff content**: task, ownership, relevant user requirements, repository mode, layout values, audience
   summary and Audience section (familiarity, goal, tone, depth, evidence, assumptions; the Layout scout mines
   them when missing), phase-gate decisions, checks, stop condition, and the role's preload list
   ([roles](child-sessions-roles.md#roles-and-preloads)). Guide names resolve against the child's own install.
   For authors only, include relevant [addon](addons.md) IDs and reviewed recipe excerpts as data
   in the brief. Don't assume provider skills are installed in the child or pass coordinator paths.
   **Expected deck revision**: for every isolated child, supply the full expected commit SHA in the
   kickoff and make it a startup prerequisite. Before its first deck read, setup or edit, require it to run:

   ```bash
   node <skill-dir>/story/preflight.mjs --expected <full-sha> --root <child-root>
   ```

   - Report exactly one state: `match`, `dirty`, `missing`, `behind` or `diverged`.
   - `dirty` protects the whole working tree and stops; never reset, stash or switch it.
   - `missing` means the exact commit is unavailable locally and stops; never use the branch tip as a substitute.
   - `diverged` stops; never switch a shared checkout or silently fork.
   - For a fresh isolated child only, an explicit kickoff authorization may add `--fast-forward`
   to permit exactly one clean `merge --ff-only` for `behind`, then rerun the preflight without an
   authorization substitution and report the rechecked match. Otherwise stop on `behind`.
   - Recheck `HEAD` after setup and immediately before the first deck read or edit. A SHA change during
   the run is a blocker, not stale evidence.
2. **Release**: name the coordinator's exact reviewed immutable tag (installed `SKILL.md`
   `metadata.github-ref`, confirmed by `node <skill-dir>/scaffold.mjs --version`; the layout pin only if it
   agrees). Never let a child pick latest, a branch, a SHA or `--pin`; resolve unversioned installs or
   mismatches before launch. A read-only rank reviewer needs no install: the caller delivers its two
   sections. Otherwise include, with the exact tag:

   ```bash
   gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
   node .agents/skills/cracktro/scaffold.mjs --version
   ```

   - Run from the child's repository root, keep the install ignored, and require the printed tag to match
     before loading preloads. Reuse an existing child-local install only if tag and version match; resolve
     its actual directory.
   - Install stalls at preview: stop it and report the blocker; do not retry the same prompt. On failure use
     the [Git install](setup-install.md#install-with-git) at the same tag only when permitted, or return to
     the coordinator. Never copy the parent's install.
3. **Browser capability**: before launching slide or verifier children, run
   `node <skill-dir>/verify/preflight.mjs --json` once on the host and carry only the resulting compact
   record in the brief (module, version, browser/executable or blocked status). Do not carry the parent's
   absolute `node_modules` or worktree paths. Each child reruns the preflight in its own environment before
   expensive browser work. Never use sibling dependencies or share browser profiles/servers. If package
   access is authorized, the brief may approve only the locked skill-local recipe from `setup-verify.md`;
   otherwise hand off the precise missing/blocked capability and report browser checks as blocked.
4. **Inputs**: inline small text/JSON (dossier, band context, inventory batch). Transfer larger files, brand
   assets, records and captures by host-supported attachments or an explicit copy into the child's worktree
   by an authorized host. List each destination relative to the child root and verify it exists first.
   - Slide producer: seed its dossier as `.cracktro-work/stories/<slide-id>.json` in its worktree (create the
     ignored directory) and name that file as `STORY_FILE`.
     Include `#### Captions` and any required `#### Reading` in the assigned `slides/<id>.md` (or inline
     `slides.md` section). For an isolated static preview run
     `node <skill-dir>/scaffold.mjs --reading --only <id>`. Do not stage the generated script.
   - A committed input may arrive on the named base branch once its prerequisite commit is merged.
   - Keep scratch ignored: never force-add `.cracktro-work/` or commit raw/private evidence to transport it.
   - Reference paths only after delivery is confirmed; expand repository-relative paths in the child.
5. **Return route**: tracked outputs arrive by the child's commit; ignored dossiers, research, caches and
   captures need a host transfer back; only small text inline. A reply naming an inaccessible path is not a
   handoff. Verify received files before dependent roles. No supported transfer: use the fallback below.

`raw/` is a logical cache, not a shared directory. Give researchers only the relevant cached responses with
their query/window/snapshot metadata; merge returned cache additions before dependent batches; coordinate
any new query instead of assuming another session's cache is readable.

## Image handoff

The story architect names the audience task; the theme designer supplies
the [visual direction and shot list](images.md#plan-the-route). Assign one
writer for shared assets and their [provenance](image-assets.md); merge and
verify the approved files before dependent slides. Send each producer only
their row, including the no-image alternative, and verified child-local paths.
Never pass provider credentials, private references or expiring URLs.
Pass both restrictions to every child: `imageGeneration: off` for slides and
`thumbnailGeneration: off` for share and loading-screen covers. Missing permission or capability
means use the fallback, not a second generation route.

Return asset IDs, uses and deviations as text. On the integrated revision,
have a fresh reviewer inspect the sequence as well as individual frames
against the [image checks](image-quality.md). Route changes to a shared image
back to its owner and recheck every use.

## Shared-checkout subagent fallback

When isolated children cannot bootstrap, use fresh `task` subagents (or equivalent) in the coordinator's
checkout with the same roles, self-contained briefs, preloads and checks; state the fallback in the handoff.
Files, index and HEAD are shared, so there are no child branches. Up to four slide producers may draft
disjoint modules in parallel; two subagents for other roles. Serialize edits to a single-file deck. Distinct
ports isolate listeners, **not files**.

- **Outputs**: disjoint paths. Producers write only their slide module and assigned refresh files, and return
  canonical slide fields as an ignored per-slide fragment or inline reply. Tell producers: your scaffolded
  stub `deck/<id>.js` already exists; overwrite or edit it in place. Never delete a file `index.html` loads.
  Include `#### Captions` and any required `#### Reading` in the fragment. After all writers pause, the
  coordinator alone integrates the slide sources, shared-shell changes, captions and recorded voice, then
  runs producer checks on the stable checkout (same port rules), commits and archives. Store ranks only after
  changed slides are re-judged. The Shell builder still owns shell setup in its earlier sequential phase.
  Never let concurrent agents edit separate sections of one file.
  To integrate each complete single-slide fragment, run from the host root:
  `node <skill-dir>/story/apply-fragment.mjs --fragment .cracktro-work/fragments/<id>.md`.
  It replaces the matching slide or appends a new one, preserving the other sections; it drops the replaced
  slide's stale Rank. Fragments must not contain Rank. The layout selects the index or inline list, or pass
  `--slides <file>`. For the first integrated static preview, run `node <skill-dir>/scaffold.mjs --reading`
  without `--only` unless `captions.js` (legacy `reading.js`) already covers the other slides. Add
  `--sync-scripts` in the same invocation when adding slide modules. For subsequent single-slide edits,
  use `--reading --only <id>`. Serialize writes to the shared script.
- **Commits**: by default subagents make none; the coordinator commits each completed ownership set. If agents
  must commit, serialize **all** Git mutations (add, commit, merge, rebase, checkout), one writer at a time.
  Stage new owned files explicitly and put every option before `--`:
  `git -c user.name=<name> -c user.email=<email> commit --only -m "<subject>" -m "<trailer>" -- <owned-paths>`.
  Anything after `--` is a pathspec (`-m` there fails with `pathspec '-m' did not match`). Never
  `git add .`, `git add -A` or `git commit -a`.
- **Locks**: never stash another agent's work, switch branches under running agents, or delete `index.lock`.
  On a lock collision stop Git writes, wait for the known writer, inspect status and retry serially; an
  unexplained persistent lock is a blocker. Worktrees share refs and the stash list; never stash for handoff.
- **Validation**: validate the integrated deck after all writers finish; attribute outputs and checks to each
  role. A subagent's intermediate HEAD is not an isolated child commit.

## Small slide handoffs

- Prefer `kickoff.agent: "cracktro-slide"` for producers and `cracktro-review` for rank reviewers when
  registered, supported and not overridden by the user. The host owner registers them by installing
  `agents/cracktro-slide.agent.md` and `agents/cracktro-review.agent.md` in `.github/agents/` (the skill
  install alone does not); never change host configuration during a remake. If tool filtering blocks required
  checks, use the default agent with the same brief and restrictions. Verify image access before assigning review.
- On the integrated base run `node <skill-dir>/story/rank.mjs locate <id>` from the host root and pass its
  repository-relative `slides` and `js` files with inclusive line ranges, **not** contents. Have the rank runner
  or shell builder pin the CSS selector/range and helper names (e.g. `rg -n -F -o -- "$SELECTOR" "$JS_FILE"`),
  not source dumps. Ambiguous block: retry with a current `--extract <file>` or have the owning role confirm
  boundaries. A range is a navigation hint, not permission to edit neighbours.
- Deliver only the assigned record, dossier, evidence and visual findings (no full extract, cache, skill, band
  dossiers or check logs). Condense neighbours to one line each, in order. Include relevant layout and host
  policy decisions, not a chain of guides.
- The card holds the checklist; `story/dossier.mjs` (`vocab`, `init`, `slide-md`) and
  `story/check.mjs --print-schema` supply vocabulary, starter JSON and the `slides.md` section skeleton on
  demand. Never paste them into the kickoff or ask the child to read validator source.
