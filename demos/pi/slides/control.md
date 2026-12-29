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
