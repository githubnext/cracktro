### Every release is tested before it is tagged {#release-workflow}

#### Summary

This repository's release workflow starts from a manual dispatch with a version bump; a read-only test job gates a separate release job, the only one allowed to write, which tags the next version, builds a reproducible runtime bundle, attests its provenance and publishes a GitHub release that installs pin to.

#### Keywords

.github/workflows/release.yml, GitHub Actions, CI/CD, release workflow, workflow_dispatch, bump, patch, minor, major, concurrency, permissions, contents: read, contents: write, id-token, attestations, needs, tests job, release job, test.sh fast, bump-version.mjs, runtime-bundle.mjs, SOURCE_DATE_EPOCH, reproducible build, actions/attest, build provenance, gh release create, generate-notes, SHA256SUMS, cracktro-runtime, pinned actions, commit SHA, release tag

#### Captions

- So how does a new Cracktro version actually ship? Is somebody tagging by hand?
- One button. A maintainer picks patch, minor or major, and the release workflow takes it from there.
- And if the tests are red?
- Then nothing is tagged. The test job runs with a read-only token, and only after it passes does the release job get write rights.
- What does that second job produce?
- The next version tag, a reproducible runtime bundle with its checksums and a signed provenance record, all on a GitHub release you can pin.

#### Reading

[{"type": "text", "text": ".github/workflows/release.yml runs only from workflow_dispatch: a maintainer chooses a bump of patch, minor or major. Its concurrency group, release, queues releases instead of cancelling one in progress. The tests job runs the fast test suite with a read-only token (contents: read). The release job needs tests, so a failing suite stops the run before anything is tagged. Only this job is granted contents, id-token, attestations and artifact-metadata write. It computes the next vMAJOR.MINOR.PATCH tag with bump-version.mjs, builds cracktro-runtime-<tag>.tar.gz and SHA256SUMS reproducibly with SOURCE_DATE_EPOCH set from the last commit, attests the bundle's build provenance with actions/attest, and publishes a GitHub release with generated notes. Every action is pinned to a commit SHA. Consumers pin installs to the tag and verify the asset before using it."}, {"type": "code", "text": "gh workflow run release.yml -f bump=minor\n\ngh release download \"$TAG\" --repo githubnext/cracktro --pattern 'cracktro-runtime-*' --pattern SHA256SUMS\nsha256sum -c SHA256SUMS\ngh attestation verify \"cracktro-runtime-$TAG.tar.gz\" --repo githubnext/cracktro"}]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: flow-diagram, code-listing, custom:linked-highlight
composition: juxtaposed
animation: progressive-reveal
devices: highlight, annotation
continuity: The spatial preview distills the dispatch, test gate and tag into a static path; the grid retains the detailed workflow and builds.
