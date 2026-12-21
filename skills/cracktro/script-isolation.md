# Script isolation

Use host-enforced isolation for commands that execute deck, plugin, dependency, or
repository code you do not trust. Run a reviewed Cracktro release with only the
required inputs mounted read-only, a separate writable output or scratch area,
no inherited credentials or unnecessary sockets, and network off unless the task
requires it. Use a separate OS identity, container, or VM as appropriate, with
time, memory, and process limits. If the required policy is unavailable, report
the command as not run; do not fall back to running untrusted code on the host.

## Choose a profile for every command

| Command needs | Minimum access |
| --- | --- |
| Static checks and read-only parsing | Read just the skill code and declared inputs. Deny writes, network, and child processes. |
| Scaffold, edit, or generate artifacts | Add writes only for the intended deck files, output directory, or scratch space. Separate fetch/install from offline generation where possible. |
| Preview, verify, or run simulator models | Run with no credentials; use a sandboxed browser and an isolated host environment when executing untrusted code. Allow only required loopback listeners or connections and scoped output paths. Live-room and tunnel commands need a separate network policy for their intended listeners and destinations. |
| Integrate with external services | Allow only required destinations at the host or proxy layer. Expose only task-specific credentials; keep authenticated collection separate from offline rendering. |
| Run Git, Chromium, Python, ffmpeg, or other executables | Apply the host policy to the entire process tree. Node's child-process grant is not an executable allowlist and does not confine those tools. This also applies to shell commands, setup/update tools, and package lifecycle scripts. |

Combine rows only when necessary for the command. Do not set broad grants in
`NODE_OPTIONS` or use `--allow-fs-read=*` just to make a command pass. Read grants
also permit reading other files in granted directories, so prefer a clean input
copy to a checkout with private files. Resolve paths before granting them and do
not grant directories containing links to outside inputs.

### Tested profile: read-only deck lint

From the consuming checkout, set `skill` to the absolute installed skill path and
`deck` to the absolute source deck directory containing `slides.md`:

```sh
node --permission \
  --allow-fs-read="$skill/build" \
  --allow-fs-read="$deck" \
  --allow-fs-read="$skill/starter/favicon.svg" \
  "$skill/build/cli.mjs" --lint --deck "$deck"
```

The lint compares a deck favicon with the starter asset, so grant read access to
that single file as well.

For a separate slide manifest or browser spec directory, also grant read access
to that input and pass it with `--slides` or `--tests`. This command reads deck
JavaScript as text; it does not execute slides or specs. It needs no write,
worker, subprocess, or network grants. Use the pinned Node 26 runtime so
`--permission` also denies loopback HTTP. On Node 24, use a host policy for
offline operation.

### Scoped scaffold with an explicit root

Set `skill` to the absolute skill directory and `root` to the separate output
directory. This grants read access to the skill and output root, but writes
only inside the output root. Passing `--root` skips discovery of a layout in
the current working directory; `--dir` names the deck within the explicit root:

```sh
node --permission \
  --allow-fs-read="$skill" \
  --allow-fs-read="$root" \
  --allow-fs-write="$root" \
  "$skill/scaffold.mjs" --root "$root" --dir deck --minimal
```

## What Node can enforce

The [Node Permission Model](https://nodejs.org/api/permissions.html) is a
guardrail against unintended access by **trusted** scripts, not a boundary
against malicious code. In macOS probes using synthetic inputs and an HTTP
server on `127.0.0.1`:

| Operation under `--permission` with no extra grants | Node 24.24.0 | Node 26.15.1 (CI) |
| --- | --- | --- |
| Read a separate fixture or write an output file through `node:fs` | Denied | Denied |
| Fetch from the loopback HTTP server | Allowed | Denied |
| Spawn a subprocess or create a worker thread | Denied | Denied |

On both versions an explicit fixture read grant permitted reading without
permitting writes. An explicit worker grant plus read access to the worker
source let a worker start; it received the parent's flags by default. Audit
mode permitted every operation tested. On Node 26, `--allow-net` restored
the HTTP request; it is an [active-development, broad grant](https://nodejs.org/download/release/v26.15.1/docs/api/cli.html#--allow-net),
not a way to allow only loopback or a specific host.

Cracktro pins Node 26 to make the network guardrail available for offline
Node-only commands. Keep it enabled by omitting `--allow-net` from those
profiles. Preview and live-room commands need network access; use host policy
to constrain them to loopback or other necessary destinations. Node 26 does not
isolate browser slides, constrain external tools, or sandbox untrusted code.
Worker flags and already-open resources also need care: explicit worker
`execArgv` replaces inherited flags, and dropping a permission does not revoke
open handles. Do not make permission mode global; validate each command and its
inputs separately before adopting a profile.
