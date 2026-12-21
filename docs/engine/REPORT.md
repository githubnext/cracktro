# Engine replacement status

**Stopped at Phase 0.** The [reconnaissance](recon.md) and [60-frame
baseline](../../artifacts/baseline/baseline.json) cover the configured
tutorial intro, its three manual reveals and the transition to Features.
The references use approximate capture times, not a deterministic seek.

The opening is a DOM slide with callbacks, not a standalone animation loop.
The shared loop also draws two canvases, dispatches other authors' slide
code and maintains captions, presenter state and settlement. Removing it
for the title would break the remaining slides. Keeping it alongside an
intro-only worker would violate the requested replacement contract.
The supplied timeline also cannot infer when a presenter advances a step.

Before Phase 1, define whether the existing deck lifecycle and DOM callback
API may remain as host services. If not, specify the replacement contract
and migration corpus for the whole deck, including interaction traces and
canvas parity requirements. See the [open questions](recon.md#open-questions).

No production code or dependency manifests changed. Phases 1-9 were not
started; there is no worker, migration, parity result or performance claim.
