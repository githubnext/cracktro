### Control and context {#control}

#### Summary

Band header (Control and context): Steering changes the conversation; Pi still uses the launching process's permissions.

#### Keywords

session history, steering, process permissions

#### Captions

- You can steer, queue or stop a run, and the active session branch supplies the next model context.
- Those controls do not isolate file or process access; Pi inherits the permissions of its host process.

#### Bibliography

- ref: pi-source
  role: implementation
  claim: Pi exposes steering controls.
  locator: lines 9-40
  note: packages/coding-agent/docs/usage.md in the pinned source snapshot.
  display: footer
- ref: pi-source
  role: implementation
  claim: Pi runs with the launching process's permissions.
  locator: lines 88-96
  note: README.md in the pinned source snapshot.
  display: footer

#### Evidence

verified: 3fe4971658c616aee3d0871aee8b1abb39a0646b 2026-12-29
bibliography: 2c1c737aee81
docs: demos/pi/references/pi.json

#### Rank

total: 36.4
scores: thesis 0, arc 1, focus 2, encoding 1, evidence 2, voice 2, memorability 0
fingerprint: 43182d4206d9
review: 8d30055f-5aa6-4624-9548-ab35961c3508
rubric: 3
ranked: 2026-12-29
why: The giant topic label and three nearly empty agenda cards promise steering, but the first example counts calls. Only the narration connects steering to process permissions.
fix: Use a branching path with a fixed boundary: draw login and signup diverging inside one host permission fence. Title: Steering Pi changes the conversation, not its permissions.
