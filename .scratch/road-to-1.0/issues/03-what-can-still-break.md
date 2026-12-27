# 03: What can still break

Type: research
Status: resolved
Blocked by: none

## Question

Which real defects are left in the instance and the client: wrong behaviour, a state nothing gets out
of, a leak over an evening of hours, a hole in who may do what, or a way past the free plan's limits?

Only defects with a concrete way to happen, each reproduced by a failing test on the fakes where the
harness can. Also rule on the four `needs-triage` tickets in `.scratch/agent-environment/issues/`.

Findings: `docs/research/what-can-still-break.md`.

## Answer

[What can still break](../../../docs/research/what-can-still-break.md): five defects, four proven by
failing tests, whose code is in that file.

- **Before 1.0:** an answer lost as the network drops leaves the tab stuck until a reload, or a share
  live with nothing sent (M); "Add a device" links outlive forgetting the device, "Let back in" and the
  setup secret (S); a sending connection stuck after a failed close (S, with the first).
- **After:** a retry that spins the alarm (S); a stranger's request body read whole (S, read in the code).
- **`agent-environment` tickets:** 01 after, 02 not, 03 after, 04 after.
