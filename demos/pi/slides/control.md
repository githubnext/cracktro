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

total: 57.6
scores: thesis 1, arc 3, focus 2, encoding 1, evidence 2, voice 3, memorability 0
fingerprint: 4433e2469eb6
rubric: 3
ranked: 2026-12-29
why: The topic heading and interchangeable agenda cards obscure steering versus isolation. The active-branch claim lacks a locator.
fix: Boundary diagram: draw the branching run inside a fixed host perimeter. Title: Steering changes the conversation, not Pi's permissions.
